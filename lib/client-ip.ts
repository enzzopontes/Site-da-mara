type HeaderReader = { get(name: string): string | null }

/**
 * IP do cliente. Prioriza cabeçalhos definidos pela Vercel (não forjáveis),
 * mesma ordem usada em proxy.ts. Nunca confiar em x-vercel-ip isolado.
 */
export function getClientIp(headers: HeaderReader): string {
  return (
    headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ||
    headers.get("x-real-ip")?.trim() ||
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "127.0.0.1"
  )
}
