/**
 * Área de entrega: somente Iacanga - SP.
 * Sem imports (testável direto pelo node:test e usável no client/server).
 */

export interface LatLng {
  lat: number
  lng: number
}

export interface GeoBounds {
  south: number
  north: number
  west: number
  east: number
}

/** Centro de Iacanga - SP. */
export const IACANGA_CENTER: LatLng = { lat: -21.8928, lng: -49.0226 }

/** Bounding box do município (OSM relation 298390, via Nominatim). */
export const IACANGA_BBOX: GeoBounds = {
  south: -22.049,
  north: -21.751,
  west: -49.151,
  east: -48.8927,
}

/** Margem de ~10% para o usuário poder arrastar um pouco além da divisa. */
export const IACANGA_BBOX_MARGIN = 0.1

export const OUT_OF_AREA_MESSAGE = "Atendemos apenas Iacanga - SP"

/** Zoom: 12 mostra o município inteiro; 15+ ao posicionar o pino. */
export const MAP_MIN_ZOOM = 12
export const MAP_MAX_ZOOM = 19
export const MAP_DEFAULT_ZOOM = 17
export const MAP_MIN_POSITION_ZOOM = 15

function finite(n: unknown): n is number {
  return typeof n === "number" && Number.isFinite(n)
}

export function expandBounds(b: GeoBounds, margin: number): GeoBounds {
  const dLat = (b.north - b.south) * margin
  const dLng = (b.east - b.west) * margin
  return {
    south: b.south - dLat,
    north: b.north + dLat,
    west: b.west - dLng,
    east: b.east + dLng,
  }
}

/** Limites usados em maxBounds do mapa (bbox + margem). */
export const IACANGA_MAP_BOUNDS: GeoBounds = expandBounds(IACANGA_BBOX, IACANGA_BBOX_MARGIN)

export function isInsideBounds(lat: unknown, lng: unknown, bounds: GeoBounds): boolean {
  if (!finite(lat) || !finite(lng)) return false
  return lat >= bounds.south && lat <= bounds.north && lng >= bounds.west && lng <= bounds.east
}

/** Ponto dentro do bbox do município (sem margem). */
export function isInsideDeliveryBbox(lat: unknown, lng: unknown): boolean {
  return isInsideBounds(lat, lng, IACANGA_BBOX)
}

function norm(value?: string | null): string {
  return (value || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim()
    .toLowerCase()
}

/** Cidade/UF devolvidas pelo reverse geocode são Iacanga - SP. */
export function isIacangaSP(city?: string | null, state?: string | null): boolean {
  const s = norm(state)
  return norm(city) === "iacanga" && (s === "sp" || s === "sao paulo")
}

export type PinDecision =
  | { ok: true }
  | { ok: false; reason: "resolving" | "geocode_failed" | "out_of_bbox" | "out_of_city" }

/**
 * Decide se o pino pode ser confirmado.
 * Ordem: fora do bbox bloqueia mesmo sem geocode; depois resolução/erro; depois cidade.
 */
export function decidePinConfirmation(input: {
  lat: number
  lng: number
  city?: string | null
  state?: string | null
  isResolving?: boolean
  geocodeFailed?: boolean
}): PinDecision {
  if (!isInsideDeliveryBbox(input.lat, input.lng)) return { ok: false, reason: "out_of_bbox" }
  if (input.isResolving) return { ok: false, reason: "resolving" }
  if (input.geocodeFailed) return { ok: false, reason: "geocode_failed" }
  if (!isIacangaSP(input.city, input.state)) return { ok: false, reason: "out_of_city" }
  return { ok: true }
}

/** True quando a decisão é "fora da área" (mostrar mensagem de Iacanga). */
export function isOutOfAreaDecision(d: PinDecision): boolean {
  return !d.ok && (d.reason === "out_of_bbox" || d.reason === "out_of_city")
}

/**
 * Tiles: o mapa é considerado quebrado quando há erros suficientes e nenhum tile carregou.
 */
export function shouldAbandonMap(stats: { loaded: number; errors: number }, threshold = 6): boolean {
  return stats.loaded === 0 && stats.errors >= threshold
}
