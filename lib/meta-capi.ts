import { createHash } from "crypto"
import type { SupabaseClient } from "@supabase/supabase-js"
import { META_PIXEL_ID } from "@/lib/meta-pixel"

/**
 * Meta Conversions API (server-side).
 *
 * Envia o evento Purchase direto do servidor para o Meta, com o mesmo
 * event_id (= id do pedido) usado pelo Pixel no navegador. O Meta deduplica
 * os dois, então a venda conta uma vez só — mas passa a ser registrada
 * mesmo quando o Pixel é bloqueado (iOS, adblock, aba fechada antes do Pix).
 *
 * Respeita o consentimento: opt-in: só envia (e só com dados pessoais) se o cliente aceitou cookies de marketing (marketing_consent === true).
 */

const GRAPH_VERSION = (process.env.META_GRAPH_API_VERSION || "v23.0").trim()

export type MetaRequestContext = {
  fbp?: string | null
  fbc?: string | null
  client_ip_address?: string | null
  client_user_agent?: string | null
  event_source_url?: string | null
  marketing_consent?: boolean
}

function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex")
}

function normalizePhoneBR(raw: unknown): string | null {
  const digits = String(raw || "").replace(/\D/g, "")
  if (!digits) return null
  if (digits.startsWith("55") && digits.length >= 12) return digits
  if (digits.length === 10 || digits.length === 11) return `55${digits}`
  return null
}

function splitName(raw: unknown): { fn?: string; ln?: string } {
  const parts = String(raw || "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .split(/\s+/)
    .filter(Boolean)
  if (!parts.length) return {}
  return { fn: parts[0], ln: parts.length > 1 ? parts[parts.length - 1] : undefined }
}

function getCookie(cookieHeader: string, name: string): string | null {
  const match = cookieHeader.match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`))
  return match ? decodeURIComponent(match[1]) : null
}

/** Extrai fbp/fbc/IP/UA da requisição do navegador. */
export function extractMetaContextFromRequest(
  req: { headers: { get(name: string): string | null } },
  extra?: { fbclid?: string | null; eventSourceUrl?: string | null; marketingConsent?: boolean }
): MetaRequestContext {
  const cookieHeader = req.headers.get("cookie") || ""
  const fbp = getCookie(cookieHeader, "_fbp")
  let fbc = getCookie(cookieHeader, "_fbc")
  if (!fbc && extra?.fbclid && /^[\w-]{10,500}$/.test(extra.fbclid)) {
    fbc = `fb.1.${Date.now()}.${extra.fbclid}`
  }
  const forwarded = req.headers.get("x-forwarded-for") || ""
  const ip = forwarded.split(",")[0]?.trim() || req.headers.get("x-real-ip") || null
  return {
    fbp,
    fbc,
    client_ip_address: ip,
    client_user_agent: req.headers.get("user-agent"),
    event_source_url: extra?.eventSourceUrl || null,
    marketing_consent: extra?.marketingConsent === true,
  }
}

function isOrderPurchasable(order: any): boolean {
  const meta = order?.metadata || {}
  if (order?.status === "cancelled") return false
  const online = meta.payment_online === true || meta.payment_online === "true"
  if (!online) return true // pagamento na entrega (dinheiro/cartão na maquininha)
  return meta.mp_payment_status === "approved" || Boolean(meta.paid_at)
}

export type CapiResult =
  | { sent: true }
  | { sent: false; reason: string }

/**
 * Envia Purchase para o Meta se o pedido estiver pago (ou for pagamento na entrega)
 * e ainda não tiver sido enviado. Idempotente via metadata.capi_purchase_sent_at.
 * Nunca lança erro: falha do Meta não pode quebrar pedido/webhook.
 */
export async function sendPurchaseToMeta(
  supabaseAdmin: SupabaseClient,
  orderId: string
): Promise<CapiResult> {
  try {
    const accessToken = (process.env.META_CAPI_ACCESS_TOKEN || "").trim()
    if (!accessToken || !META_PIXEL_ID) return { sent: false, reason: "not_configured" }

    const { data: order, error } = await supabaseAdmin
      .from("orders")
      .select(
        "id, user_id, status, total_amount, customer_name, customer_phone, created_at, metadata, order_items (product_id, quantity)"
      )
      .eq("id", orderId)
      .maybeSingle()

    if (error || !order) return { sent: false, reason: "order_not_found" }

    const meta = (order.metadata || {}) as Record<string, any>
    if (meta.capi_purchase_sent_at) return { sent: false, reason: "already_sent" }
    if (!isOrderPurchasable(order)) return { sent: false, reason: "not_paid" }

    const ctx = (meta.meta_ctx || {}) as MetaRequestContext
    if (ctx.marketing_consent !== true) return { sent: false, reason: "no_consent" }

    let email: string | null = null
    if (order.user_id) {
      const { data: profile } = await supabaseAdmin
        .from("profiles")
        .select("email")
        .eq("id", order.user_id)
        .maybeSingle()
      email = profile?.email ? String(profile.email).trim().toLowerCase() : null
    }

    const phone = normalizePhoneBR(order.customer_phone)
    const { fn, ln } = splitName(order.customer_name)

    const userData: Record<string, unknown> = {
      ...(email ? { em: [sha256(email)] } : {}),
      ...(phone ? { ph: [sha256(phone)] } : {}),
      ...(fn ? { fn: [sha256(fn)] } : {}),
      ...(ln ? { ln: [sha256(ln)] } : {}),
      ...(order.user_id ? { external_id: [sha256(String(order.user_id))] } : {}),
      ct: [sha256("iacanga")],
      st: [sha256("sp")],
      country: [sha256("br")],
      ...(ctx.fbp ? { fbp: ctx.fbp } : {}),
      ...(ctx.fbc ? { fbc: ctx.fbc } : {}),
      ...(ctx.client_ip_address ? { client_ip_address: ctx.client_ip_address } : {}),
      ...(ctx.client_user_agent ? { client_user_agent: ctx.client_user_agent } : {}),
    }

    const items = Array.isArray(order.order_items) ? order.order_items : []
    const contents = items
      .filter((i: any) => i?.product_id)
      .map((i: any) => ({ id: String(i.product_id), quantity: Number(i.quantity) || 1 }))

    const createdAtSec = Math.floor(new Date(order.created_at || Date.now()).getTime() / 1000)
    const nowSec = Math.floor(Date.now() / 1000)
    // Meta aceita event_time de até 7 dias atrás
    const eventTime = nowSec - createdAtSec > 6 * 86400 ? nowSec : Math.min(createdAtSec, nowSec)

    const payload: Record<string, unknown> = {
      data: [
        {
          event_name: "Purchase",
          event_time: eventTime,
          event_id: String(order.id), // igual ao eventID do Pixel → deduplicação
          action_source: "website",
          event_source_url:
            ctx.event_source_url || `${process.env.NEXT_PUBLIC_SITE_URL || "https://batatatopiacanga.com.br"}/checkout`,
          user_data: userData,
          custom_data: {
            currency: "BRL",
            value: Number(order.total_amount) || 0,
            order_id: String(order.id),
            content_type: "product",
            content_ids: contents.map((c: { id: string }) => c.id),
            contents,
            num_items: contents.reduce((s: number, c: { quantity: number }) => s + c.quantity, 0),
          },
        },
      ],
    }

    const testCode = (process.env.META_CAPI_TEST_EVENT_CODE || "").trim()
    if (testCode) payload.test_event_code = testCode

    const res = await fetch(
      `https://graph.facebook.com/${GRAPH_VERSION}/${META_PIXEL_ID}/events?access_token=${encodeURIComponent(accessToken)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(8000),
      }
    )

    if (!res.ok) {
      const body = await res.text().catch(() => "")
      console.error("[meta-capi] Meta recusou o evento:", res.status, body.slice(0, 300))
      await supabaseAdmin.rpc("merge_order_metadata", {
        order_id: order.id,
        patch: { capi_last_error: `${res.status}`, capi_last_error_at: new Date().toISOString() },
      })
      return { sent: false, reason: `meta_${res.status}` }
    }

    await supabaseAdmin.rpc("merge_order_metadata", {
      order_id: order.id,
      patch: { capi_purchase_sent_at: new Date().toISOString() },
    })
    return { sent: true }
  } catch (err: any) {
    console.error("[meta-capi] Falha não-bloqueante:", err?.message || err)
    return { sent: false, reason: "exception" }
  }
}
