import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { authenticateRequestUser } from '@/lib/supabase/route-auth';
import { assertSameOriginForCookieAuth } from '@/lib/security-csrf';
import { paymentErrorResponse } from '@/lib/api-errors';

function getSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRole = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceRole) return null;
  return createClient(url, serviceRole);
}

// Consulta as opções reais de parcelamento (crédito) no Mercado Pago.
// Para cartão salvo, BIN/bandeira/emissor vêm do cartão do customer no MP (customerId nunca sai do servidor).
export async function POST(req: NextRequest) {
  try {
    if (!assertSameOriginForCookieAuth(req)) {
      return NextResponse.json({ success: false, code: 'forbidden_origin', error: 'Origem não permitida' }, { status: 403 });
    }

    const accessToken = process.env.MERCADO_PAGO_ACCESS_TOKEN;
    if (!accessToken) {
      console.error('[installments] Configuração ausente: token do Mercado Pago');
      return paymentErrorResponse('payment_config_error', 500);
    }

    const supabase = getSupabaseAdmin();
    if (!supabase) {
      console.error('[installments] Configuração ausente: Supabase service role');
      return paymentErrorResponse('payment_config_error', 500);
    }

    const user = await authenticateRequestUser(req, supabase);
    if (!user) {
      return NextResponse.json({ success: false, error: 'Token inválido, ausente ou expirado' }, { status: 401 });
    }

    const { amount, savedCardId, bin } = await req.json();

    const numericAmount = Number(Number(amount).toFixed(2));
    if (!numericAmount || numericAmount <= 0) {
      return NextResponse.json({ success: false, error: 'Valor inválido' }, { status: 400 });
    }

    const params = new URLSearchParams({ amount: numericAmount.toFixed(2) });

    if (savedCardId) {
      const { data: savedCard, error: cardErr } = await supabase
        .from('payment_cards')
        .select('id, mp_customer_id, mp_card_id')
        .eq('id', savedCardId)
        .eq('user_id', user.id)
        .maybeSingle();

      if (cardErr || !savedCard?.mp_customer_id || !savedCard?.mp_card_id) {
        return NextResponse.json({ success: false, error: 'Cartão salvo não encontrado ou não pertence ao usuário' }, { status: 404 });
      }

      const mpCardRes = await fetch(
        `https://api.mercadopago.com/v1/customers/${savedCard.mp_customer_id}/cards/${savedCard.mp_card_id}`,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
          signal: AbortSignal.timeout(10000),
        }
      );
      const mpCard = await mpCardRes.json().catch(() => ({}));
      if (!mpCardRes.ok || !mpCard.first_six_digits) {
        return NextResponse.json({ success: false, error: 'Não foi possível consultar o cartão no Mercado Pago' }, { status: 502 });
      }

      params.set('bin', String(mpCard.first_six_digits));
      if (mpCard.payment_method?.id) params.set('payment_method_id', String(mpCard.payment_method.id));
      if (mpCard.issuer?.id) params.set('issuer.id', String(mpCard.issuer.id));
    } else {
      const cleanBin = String(bin || '').replace(/\D/g, '');
      if (cleanBin.length < 6 || cleanBin.length > 8) {
        return NextResponse.json({ success: false, error: 'BIN do cartão inválido' }, { status: 400 });
      }
      params.set('bin', cleanBin);
    }

    const mpRes = await fetch(`https://api.mercadopago.com/v1/payment_methods/installments?${params.toString()}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      signal: AbortSignal.timeout(10000),
    });
    const data = await mpRes.json().catch(() => null);

    if (!mpRes.ok || !Array.isArray(data)) {
      console.error('[installments] Erro Mercado Pago:', mpRes.status, data?.message);
      return paymentErrorResponse('payment_gateway_error', 502, 'Erro ao consultar parcelamento. Tente novamente.');
    }

    const credit = data.find((m: any) => m.payment_type_id === 'credit_card');
    if (!credit || !Array.isArray(credit.payer_costs) || credit.payer_costs.length === 0) {
      return NextResponse.json({ success: false, error: 'Parcelamento indisponível para este cartão' }, { status: 404 });
    }

    const payerCosts = credit.payer_costs
      .map((c: any) => ({
        installments: Number(c.installments),
        installmentAmount: Number(c.installment_amount),
        totalAmount: Number(c.total_amount),
      }))
      .filter((c: any) => c.installments >= 1 && c.installmentAmount > 0 && c.totalAmount > 0)
      .sort((a: any, b: any) => a.installments - b.installments);

    return NextResponse.json({
      success: true,
      amount: numericAmount,
      paymentMethodId: credit.payment_method_id || null,
      issuerId: credit.issuer?.id ? String(credit.issuer.id) : null,
      payerCosts,
    });
  } catch (err: any) {
    console.error('[installments] Exceção:', err?.message);
    return paymentErrorResponse('payment_gateway_error', 500, 'Erro de conexão com o serviço de pagamento. Tente novamente.');
  }
}
