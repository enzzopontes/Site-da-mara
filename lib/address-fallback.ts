import { z } from "zod"

export const DELIVERY_CITY = "Iacanga"
export const DELIVERY_UF = "SP"
export const DEFAULT_CEP = "17180-000"

/** Remove tudo que não é dígito e limita a 8. */
export function cepDigits(value: string): string {
  return (value || "").replace(/\D/g, "").slice(0, 8)
}

/** Máscara 00000-000. */
export function maskCep(value: string): string {
  const d = cepDigits(value)
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d
}

export function isValidCep(value: string): boolean {
  return cepDigits(value).length === 8
}

/**
 * Decide se o mapa deve ser abandonado (formulário manual).
 * Chave vazia, authFailed (gm_authFailure) ou qualquer erro de carregamento => true.
 */
export function shouldUseManualFallback(input: {
  apiKey?: string | null
  error?: unknown
  authFailed?: boolean
}): boolean {
  if (!input.apiKey || !String(input.apiKey).trim()) return true
  if (input.authFailed) return true
  const err = input.error
  if (err === undefined || err === null || err === false) return false
  return true
}

/** Descrição do erro sem a chave (para logs). */
export function describeMapsError(error: unknown): string {
  const raw =
    error instanceof Error ? error.message : typeof error === "string" ? error : "erro desconhecido"
  return raw.replace(/key=[^&\s"']+/gi, "key=***").slice(0, 160)
}

export interface ViaCepResult {
  street: string
  neighborhood: string
  city: string
  state: string
}

/** Normaliza resposta do ViaCEP; null se erro/CEP inexistente. */
export function parseViaCep(data: unknown): ViaCepResult | null {
  if (!data || typeof data !== "object") return null
  const d = data as Record<string, unknown>
  if (d.erro === true || d.erro === "true") return null
  return {
    street: String(d.logradouro ?? "").trim(),
    neighborhood: String(d.bairro ?? "").trim(),
    city: String(d.localidade ?? "").trim(),
    state: String(d.uf ?? "").trim().toUpperCase(),
  }
}

export function normalizeText(value?: string | null): string {
  return (value || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim()
    .toLowerCase()
}

export function isDeliveryCity(city?: string | null, state?: string | null): boolean {
  const c = normalizeText(city)
  const s = normalizeText(state)
  return c === "iacanga" && (s === "sp" || s === "sao paulo")
}

export const manualAddressSchema = z
  .object({
    cep: z.string().refine((v) => !v.trim() || isValidCep(v), "CEP inválido. Use 8 números."),
    street: z.string().trim().min(2, "Informe a rua."),
    number: z.string().trim().max(10, "Número muito longo."),
    semNumero: z.boolean(),
    neighborhood: z.string().trim().min(2, "Informe o bairro (mínimo 2 letras)."),
    complement: z.string().trim().max(80, "Complemento muito longo."),
    semComplemento: z.boolean(),
    reference_point: z.string().trim().max(280, "Máximo de 280 caracteres."),
  })
  .superRefine((v, ctx) => {
    if (!v.semNumero && !v.number) {
      ctx.addIssue({ code: "custom", path: ["number"], message: "Informe o número ou marque sem número." })
    }
    if (!v.semComplemento && !v.complement) {
      ctx.addIssue({
        code: "custom",
        path: ["complement"],
        message: "Informe o complemento ou marque sem complemento.",
      })
    }
  })

export type ManualAddressValues = z.infer<typeof manualAddressSchema>

export interface ManualAddressPayload {
  street: string
  number: string
  complement: string
  neighborhood: string
  city: string
  state: string
  cep: string
  reference_point: string | null
  latitude: number | null
  longitude: number | null
}

function validCoord(n: unknown, min: number, max: number): number | null {
  return typeof n === "number" && Number.isFinite(n) && n >= min && n <= max ? n : null
}

/**
 * Converte os valores do formulário no payload do endereço (mesmo formato do fluxo com mapa).
 * Coordenadas ficam null se ausentes/inválidas (checkout e Waze já aceitam null).
 */
export function buildManualAddressPayload(
  values: ManualAddressValues,
  coords?: { lat?: number | null; lng?: number | null } | null
): ManualAddressPayload {
  const lat = validCoord(coords?.lat, -90, 90)
  const lng = validCoord(coords?.lng, -180, 180)
  const hasBoth = lat !== null && lng !== null
  return {
    street: values.street.trim(),
    number: values.semNumero ? "S/N" : values.number.trim(),
    complement: values.semComplemento ? "" : values.complement.trim(),
    neighborhood: values.neighborhood.trim(),
    city: DELIVERY_CITY,
    state: DELIVERY_UF,
    cep: isValidCep(values.cep) ? maskCep(values.cep) : DEFAULT_CEP,
    reference_point: values.reference_point.trim() || null,
    latitude: hasBoth ? lat : null,
    longitude: hasBoth ? lng : null,
  }
}
