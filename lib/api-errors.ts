import { NextResponse } from "next/server"

export const PAYMENT_UNAVAILABLE_MESSAGE =
  "O serviço de pagamento está temporariamente indisponível. Tente novamente ou escolha outra forma de pagamento."

/**
 * Resposta de erro interno de pagamento sem vazar detalhes (mensagens do gateway, nomes de env var).
 * O detalhe real deve ser logado no servidor via console.error antes de chamar.
 */
export function paymentErrorResponse(
  code: string,
  status: number,
  message: string = PAYMENT_UNAVAILABLE_MESSAGE
) {
  return NextResponse.json({ success: false, code, error: message }, { status })
}
