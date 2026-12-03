// Formatadores compartilhados pelas telas mobile de pedidos, cardápio e caixa.

export const formatBRL = (value: number | null | undefined) =>
  `R$ ${Number(value || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

export function getWhatsAppUrl(phone: string, customerName: string, orderNumber?: number): string | null {
  const cleanPhone = (phone || "").replace(/\D/g, "")
  const normalized = cleanPhone.replace(/^0+/, "")
  if (normalized.length < 10) return null
  const fullPhone = normalized.length >= 12 && normalized.startsWith("55") ? normalized : `55${normalized}`
  const message = encodeURIComponent(
    `Olá ${customerName}! Tudo bem? Falamos da Batata Top Gourmet sobre o seu Pedido #${orderNumber || ""}.`,
  )
  const url = `https://wa.me/${fullPhone}?text=${message}`
  return url.startsWith("https://wa.me/") ? url : null
}
