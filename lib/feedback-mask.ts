/** "Maria Souza Lima" -> "Maria S."; nome único permanece; vazio -> "Cliente". */
export function maskCustomerName(raw: unknown): string {
  const parts = String(raw ?? "").trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return "Cliente"
  if (parts.length === 1) return parts[0]
  const initial = Array.from(parts[parts.length - 1])[0]?.toUpperCase() ?? ""
  return initial ? `${parts[0]} ${initial}.` : parts[0]
}

export function sanitizePublicReviews<T extends { customer_name?: unknown }>(list: T[]): T[] {
  return list.map((fb) => ({ ...fb, customer_name: maskCustomerName(fb?.customer_name) }))
}
