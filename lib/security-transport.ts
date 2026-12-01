import crypto from 'crypto'

/**
 * Módulo de Segurança de Transporte, Borda e Headers (Fase 3)
 */

export interface SecurityHeader {
  key: string
  value: string
}

export interface ContentSecurityPolicyOptions {
  nonce?: string
  isDev?: boolean
}

export function buildContentSecurityPolicy({
  nonce = '',
  isDev = process.env.NODE_ENV !== 'production',
}: ContentSecurityPolicyOptions = {}): string {
  const safeNonce =
    typeof nonce === 'string' && /^[A-Za-z0-9+/=_-]{8,128}$/.test(nonce.trim())
      ? nonce.trim()
      : ''

  const scriptSrc = isDev
    ? "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://sdk.mercadopago.com https://connect.facebook.net https://maps.googleapis.com https://maps.gstatic.com https://va.vercel-scripts.com"
    : safeNonce
      ? `script-src 'self' 'nonce-${safeNonce}' 'strict-dynamic' https://sdk.mercadopago.com https://connect.facebook.net https://maps.googleapis.com https://maps.gstatic.com`
      : "script-src 'self' https://sdk.mercadopago.com https://connect.facebook.net https://maps.googleapis.com https://maps.gstatic.com"

  const directives = [
    "default-src 'self'",
    scriptSrc,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "img-src 'self' data: blob: https://*.supabase.co https://*.mercadopago.com https://*.mercadolivre.com https://*.mlstatic.com https://*.googleapis.com https://*.gstatic.com https://*.googleusercontent.com https://tile.openstreetmap.org https://*.tile.openstreetmap.org https://*.facebook.com https://*.fbcdn.net https://images.unsplash.com https://raw.githubusercontent.com https://www.transparenttextures.com",
    "font-src 'self' data: https://fonts.gstatic.com",
    // Alarme sonoro do admin (/sounds/new_order.mp3). Sem fallback remoto.
    // Gateway CAPI do Meta (https://*.on.aws/events, https://*.cloud.run/events) e
    // data.handyapi.com ficam BLOQUEADOS de propósito: Purchase vai pela CAPI própria (server-side).
    "media-src 'self' data:",
    "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://api.mercadopago.com https://www.facebook.com https://connect.facebook.net https://*.facebook.com https://maps.googleapis.com https://maps.gstatic.com https://viacep.com.br https://nominatim.openstreetmap.org https://vitals.vercel-insights.com",
    "frame-src 'self' https://sdk.mercadopago.com https://www.facebook.com",
    "worker-src 'self' blob:",
    "frame-ancestors 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self' https://www.facebook.com",
  ]

  if (!isDev) {
    directives.push('upgrade-insecure-requests')
  }

  return `${directives.join('; ')};`
}

export function getStaticSecurityHeadersList(): SecurityHeader[] {
  return [
    {
      key: 'Strict-Transport-Security',
      value: 'max-age=63072000; includeSubDomains; preload',
    },
    {
      key: 'X-Frame-Options',
      value: 'DENY',
    },
    {
      key: 'X-Content-Type-Options',
      value: 'nosniff',
    },
    {
      key: 'Referrer-Policy',
      value: 'strict-origin-when-cross-origin',
    },
    {
      key: 'Permissions-Policy',
      value: 'camera=(), microphone=(), geolocation=(self)',
    },
  ]
}

export function getSecurityHeadersList(
  options: ContentSecurityPolicyOptions = {}
): SecurityHeader[] {
  return [
    ...getStaticSecurityHeadersList(),
    {
      key: 'Content-Security-Policy',
      value: buildContentSecurityPolicy({ isDev: false, ...options }),
    },
  ]
}

export function evaluateOriginForCors(
  origin: string | null | undefined,
  allowedOrigins: string[]
): { isAllowed: boolean; origin?: string | null } {
  if (!origin || typeof origin !== 'string') {
    return { isAllowed: false }
  }

  const cleanOrigin = origin.trim().toLowerCase()

  // Proibir wildcards permissivos
  if (cleanOrigin === '*' || cleanOrigin === 'null') {
    return { isAllowed: false }
  }

  const isMatched = allowedOrigins.some((allowed) => {
    return cleanOrigin === allowed.toLowerCase().trim()
  })

  return {
    isAllowed: isMatched,
    origin: isMatched ? origin : null,
  }
}

export interface WebhookValidationParams {
  secret: string
  signatureHeader: string
  requestId?: string
  dataId: string
  toleranceSeconds?: number
}

export function validateWebhookSignature({
  secret,
  signatureHeader,
  requestId = '',
  dataId,
  toleranceSeconds = 600,
}: WebhookValidationParams): { isValid: boolean; error?: string } {
  if (!secret || !signatureHeader || !dataId) {
    return { isValid: false, error: 'Parâmetros de assinatura ausentes' }
  }

  // Extrair ts e v1
  const parts: Record<string, string> = {}
  for (const part of signatureHeader.split(',')) {
    const [k, v] = part.split('=')
    if (k && v) parts[k.trim()] = v.trim()
  }

  const ts = parts['ts']
  const v1 = parts['v1']

  if (!ts || !v1) {
    return { isValid: false, error: 'Formato de assinatura inválido' }
  }

  // Validação de tolerância a replay attack
  const rawTs = Number(ts)
  const tsSeconds = rawTs > 1e11 ? Math.floor(rawTs / 1000) : rawTs
  const nowSeconds = Math.floor(Date.now() / 1000)

  if (!Number.isFinite(tsSeconds) || Math.abs(nowSeconds - tsSeconds) > toleranceSeconds) {
    return { isValid: false, error: 'Timestamp fora da janela de tolerância (replay attack)' }
  }

  // Cálculo HMAC com comparação em tempo constante
  const manifest = `id:${dataId};request-id:${requestId};ts:${ts};`
  const computedHmac = crypto.createHmac('sha256', secret).update(manifest).digest('hex')

  const computedBuf = Buffer.from(computedHmac, 'utf8')
  const providedBuf = Buffer.from(v1, 'utf8')

  if (computedBuf.length !== providedBuf.length || !crypto.timingSafeEqual(computedBuf, providedBuf)) {
    return { isValid: false, error: 'Assinatura HMAC inválida' }
  }

  return { isValid: true }
}
