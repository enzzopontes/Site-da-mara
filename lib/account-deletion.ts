/**
 * Helpers puros da exclusão/anonimização LGPD (sem dependências de Next/Supabase para serem testáveis).
 */

/** Idade máxima (minutos) do login (sessão recente) para confirmar a exclusão sem senha. */
export const REAUTH_MAX_AGE_MINUTES = 10

export const REAUTH_REQUIRED_CODE = "reauth_required"
export const REAUTH_REQUIRED_MESSAGE =
  "Por segurança, entre novamente com o código do e-mail e exclua a conta em seguida."

export const ANON_CUSTOMER_NAME = "Cliente Anonimizado"

/** Campos de `orders` anonimizados preservando valores/itens (contabilidade). */
export const ANONYMIZED_ORDER_FIELDS = {
  customer_name: ANON_CUSTOMER_NAME,
  customer_phone: "",
  customer_address: "Endereço removido (LGPD)",
  customer_neighborhood: "",
  customer_complement: null,
} as const

/** Campos de `feedbacks` anonimizados (customer_name é NOT NULL; telefone/comentário viram nulos). */
export const ANONYMIZED_FEEDBACK_FIELDS = {
  customer_name: ANON_CUSTOMER_NAME,
  customer_phone: null,
  comment: null,
} as const

/** Remove `meta_ctx` (IP, user-agent, fbp, fbc) do metadata do pedido. */
export function stripMetaCtx(metadata: unknown): Record<string, unknown> {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) return {}
  const { meta_ctx: _removed, ...rest } = metadata as Record<string, unknown>
  return rest
}

/** Lê `iat` (segundos) de um JWT sem validar assinatura (a validação já foi feita pelo Supabase). */
export function getJwtIssuedAtSeconds(token: string | null | undefined): number | null {
  if (!token) return null
  const parts = token.split(".")
  if (parts.length !== 3) return null
  try {
    const payload = JSON.parse(
      Buffer.from(parts[1].replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8")
    )
    return typeof payload?.iat === "number" && Number.isFinite(payload.iat) ? payload.iat : null
  } catch {
    return null
  }
}

/**
 * Informativo apenas, NÃO usar para decidir reautenticação: login por código (OTP) também
 * inclui o provider `email` sem que a conta tenha senha.
 */
export function hasPasswordLogin(user: {
  app_metadata?: { provider?: unknown; providers?: unknown } | null
  identities?: Array<{ provider?: string }> | null
}): boolean {
  const providers = user.app_metadata?.providers
  if (Array.isArray(providers)) return providers.includes("email")
  if (Array.isArray(user.identities) && user.identities.length > 0) {
    return user.identities.some((i) => i.provider === "email")
  }
  return user.app_metadata?.provider === "email"
}

/** Sessão recente: JWT emitido e último login dentro de `maxMinutes`. */
export function isRecentSession(
  accessToken: string | null | undefined,
  lastSignInAt: string | null | undefined,
  nowMs: number = Date.now(),
  maxMinutes: number = REAUTH_MAX_AGE_MINUTES
): boolean {
  const iat = getJwtIssuedAtSeconds(accessToken)
  if (iat === null) return false
  const maxMs = maxMinutes * 60 * 1000
  if (nowMs - iat * 1000 > maxMs || iat * 1000 - nowMs > 60 * 1000) return false
  // last_sign_in_at obrigatório: o refresh de token renova o iat, então só o iat não prova login recente.
  if (!lastSignInAt) return false
  const last = Date.parse(lastSignInAt)
  if (!Number.isFinite(last) || nowMs - last > maxMs) return false
  return true
}
