// Helpers puros do redesign "B · Gratinado Derretido" (visual mobile < 1024px).
// Port fiel de Batatop-app/utils/homeLayout.js e utils/floatingBarGeometry.js,
// para o site ficar idêntico ao app sem depender de React.

// ─── Saudação ────────────────────────────────────────────────────────────────
export function getGreeting(date = new Date()): string {
  const h = date.getHours()
  if (h >= 5 && h < 12) return "Bom dia"
  if (h >= 12 && h < 18) return "Boa tarde"
  return "Boa noite"
}

// Pega só o primeiro nome e capitaliza (ex: "joão pedro" -> "João").
export function getFirstName(fullName?: string | null): string | null {
  if (!fullName || typeof fullName !== "string") return null
  const first = fullName.trim().split(/\s+/)[0]
  if (!first) return null
  return first.charAt(0).toUpperCase() + first.slice(1).toLowerCase()
}

// ─── Horário da loja ─────────────────────────────────────────────────────────
// "23:00" -> "23h", "22:30" -> "22h30". Valor inválido -> null.
export function formatHourLabel(raw: unknown): string | null {
  if (typeof raw !== "string") return null
  const match = raw.trim().match(/^(\d{1,2}):(\d{2})/)
  if (!match) return null
  const h = Number(match[1])
  const m = Number(match[2])
  if (!Number.isFinite(h) || !Number.isFinite(m) || h > 23 || m > 59) return null
  return m === 0 ? `${h}h` : `${h}h${String(m).padStart(2, "0")}`
}

/**
 * Dica de horário sob "Aberto"/"Fechado", sempre vinda do `store_status` real.
 * Só aparece quando o estado atual bate com a agenda automática.
 */
export function formatStoreHoursHint(
  status: { autoSchedule?: boolean; openTime?: string; closeTime?: string } | null | undefined,
  isOpen: boolean,
  scheduledOpen?: boolean,
): string | null {
  if (!status || typeof status !== "object") return null
  if (status.autoSchedule === false) return null
  if (typeof scheduledOpen === "boolean" && scheduledOpen !== Boolean(isOpen)) return null
  if (isOpen) {
    const close = formatHourLabel(status.closeTime)
    return close ? `até ${close}` : null
  }
  const open = formatHourLabel(status.openTime)
  return open ? `abre às ${open}` : null
}

// ─── Números da loja ─────────────────────────────────────────────────────────
export function formatRating(value: unknown): string | null {
  const n = Number(value)
  if (!Number.isFinite(n) || n <= 0) return null
  return n.toFixed(1).replace(".", ",")
}

export function formatReviewsCount(count: unknown): string {
  const n = Math.max(0, Math.trunc(Number(count) || 0))
  return `${n} ${n === 1 ? "avaliação" : "avaliações"}`
}

export function formatMoneyBR(value: unknown): string {
  const n = Number(value)
  const safe = Number.isFinite(n) ? n : 0
  return `R$ ${safe.toFixed(2).replace(".", ",")}`
}

// ─── Fileira de categorias (círculos soltos) ─────────────────────────────────
/**
 * Decide se os círculos cabem distribuídos na largura (sem rolagem) ou se
 * viram uma fileira rolável. Tamanhos fixos: tela larga ganha espaço, nunca ícone maior.
 */
export function computeCircleRowLayout(
  width: number,
  count: number,
  { slot = 58, padding = 20, minGap = 6, maxGap = 40 } = {},
): { scrollable: boolean; gap: number; slot: number } {
  const safeCount = Math.max(0, Math.trunc(Number(count) || 0))
  const available = Math.max(0, (Number(width) || 0) - padding * 2)
  if (safeCount <= 1) return { scrollable: false, gap: 0, slot }
  const freeGap = (available - safeCount * slot) / (safeCount - 1)
  if (freeGap >= minGap) {
    return { scrollable: false, gap: Math.floor(Math.min(maxGap, freeGap)), slot }
  }
  return { scrollable: true, gap: 12, slot }
}

// ─── Cartela de fidelidade ───────────────────────────────────────────────────
export function buildLoyaltySegments(ordersCount: number, targetOrders: number): boolean[] {
  const target = Math.max(1, Math.min(30, Math.trunc(Number(targetOrders) || 0) || 10))
  const filled = Math.max(0, Math.min(target, Math.trunc(Number(ordersCount) || 0)))
  return Array.from({ length: target }, (_, i) => i < filled)
}

// ─── Queijo escorrendo (SVG) ─────────────────────────────────────────────────
export type DripVariant = "hero" | "compact"

interface Drip {
  cx: number
  r: number
  len: number
}

const HERO_PATTERN = [
  { r: 11, len: 38 },
  { r: 8, len: 22 },
  { r: 12, len: 44 },
  { r: 9, len: 26 },
  { r: 11, len: 34 },
  { r: 8, len: 18 },
]
const COMPACT_PATTERN = [
  { r: 7, len: 16 },
  { r: 8, len: 22 },
  { r: 7, len: 14 },
]

/** Gotas distribuídas pela largura: quantidade cresce com a tela, tamanho não. */
export function buildDrips(width: number, variant: DripVariant = "hero"): Drip[] {
  const w = Math.max(0, Number(width) || 0)
  const pattern = variant === "compact" ? COMPACT_PATTERN : HERO_PATTERN
  const spacing = variant === "compact" ? 130 : 78
  const count = Math.max(2, Math.round(w / spacing))
  const step = w / count
  return Array.from({ length: count }, (_, i) => {
    const base = pattern[i % pattern.length]
    const jitter = (i % 2 === 0 ? -0.12 : 0.1) * step
    const cx = Math.round(step * (i + 0.5) + jitter)
    return { cx, r: base.r, len: base.len }
  })
}

/** Path SVG: faixa sólida de altura `band` + gotas penduradas. */
export function buildDripPath(width: number, band: number, drips: Drip[]): string {
  const w = Math.max(0, Math.round(Number(width) || 0))
  const h = Math.max(0, Number(band) || 0)
  const list = [...(drips || [])].sort((a, b) => b.cx - a.cx)
  const parts = [`M0 0`, `H${w}`, `V${h}`]
  list.forEach(({ cx, r, len }) => {
    const shoulder = r * 0.7
    const neckY = h + Math.min(len - r, r * 0.9)
    const tipY = h + len - r
    parts.push(
      `L${cx + r + shoulder} ${h}`,
      `C${cx + r} ${h} ${cx + r} ${neckY} ${cx + r} ${Math.max(neckY, tipY)}`,
      `A${r} ${r} 0 0 1 ${cx - r} ${Math.max(neckY, tipY)}`,
      `C${cx - r} ${neckY} ${cx - r} ${h} ${cx - r - shoulder} ${h}`,
    )
  })
  parts.push(`L0 ${h}`, "Z")
  return parts.join(" ")
}

export function getDripsHeight(band: number, drips: Drip[]): number {
  const maxLen = (drips || []).reduce((acc, d) => Math.max(acc, d.len), 0)
  return Math.ceil((Number(band) || 0) + maxLen + 1)
}

// ─── Etiqueta da sacola (CartBar) ────────────────────────────────────────────
export const CART_TAG_ROTATION_DEG = 4

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max)
}

function formatCoord(value: number) {
  return Number(value.toFixed(2))
}

/** "1 item · R$ 38,00" (recebe o total em reais). */
export function formatCartTagText(totalItems: number, totalReais: number): string {
  const numericItems = Math.floor(Number(totalItems))
  if (!Number.isFinite(numericItems) || numericItems <= 0) return ""
  const unit = numericItems === 1 ? "item" : "itens"
  const cents = Math.max(0, Math.round((Number(totalReais) || 0) * 100))
  const reais = String(Math.floor(cents / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ".")
  const centavos = String(cents % 100).padStart(2, "0")
  return `${numericItems} ${unit} · R$ ${reais},${centavos}`
}

/** Path da etiqueta com ponta chanfrada à esquerda e cantos arredondados à direita. */
export function buildCartTagPath(
  width: number,
  height: number,
  { tipWidth = 20, rightRadius = 12, tipRadius = 4 } = {},
): string {
  const w = Number(width)
  const h = Number(height)
  if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) return ""

  const halfH = h / 2
  const tw = clamp(tipWidth, 0, Math.min(w * 0.45, halfH * 1.4))
  const bodyW = w - tw
  const rr = clamp(rightRadius, 0, Math.min(halfH, bodyW * 0.5))
  const tr = Math.max(0, tipRadius)

  const diag = Math.hypot(tw, halfH)
  const ux = diag > 0 ? tw / diag : 0
  const uy = diag > 0 ? halfH / diag : 1

  const tDist = Math.min(tr * 1.5, diag * 0.35)
  const sDist = Math.min(tr * 1.5, diag * 0.3, Math.max(0, (bodyW - rr) * 0.5))

  const seg = [`M ${formatCoord(tw + sDist)} 0`, `L ${formatCoord(w - rr)} 0`]
  if (rr > 0) seg.push(`A ${formatCoord(rr)} ${formatCoord(rr)} 0 0 1 ${formatCoord(w)} ${formatCoord(rr)}`)
  seg.push(`L ${formatCoord(w)} ${formatCoord(h - rr)}`)
  if (rr > 0) seg.push(`A ${formatCoord(rr)} ${formatCoord(rr)} 0 0 1 ${formatCoord(w - rr)} ${formatCoord(h)}`)
  seg.push(`L ${formatCoord(tw + sDist)} ${formatCoord(h)}`)
  if (sDist > 0) {
    seg.push(
      `Q ${formatCoord(tw)} ${formatCoord(h)} ${formatCoord(tw - sDist * ux)} ${formatCoord(h - sDist * uy)}`,
    )
  }
  seg.push(`L ${formatCoord(tDist * ux)} ${formatCoord(halfH + tDist * uy)}`)
  if (tDist > 0) {
    seg.push(`Q 0 ${formatCoord(halfH)} ${formatCoord(tDist * ux)} ${formatCoord(halfH - tDist * uy)}`)
  }
  seg.push(`L ${formatCoord(tw - sDist * ux)} ${formatCoord(sDist * uy)}`)
  if (sDist > 0) seg.push(`Q ${formatCoord(tw)} 0 ${formatCoord(tw + sDist)} 0`)
  seg.push("Z")
  return seg.join(" ")
}
