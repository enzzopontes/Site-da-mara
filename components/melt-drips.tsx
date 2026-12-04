"use client"

import { memo, useEffect, useMemo, useRef, useState, type CSSProperties } from "react"
import { buildDripPath, buildDrips, getDripsHeight, type DripVariant } from "@/lib/b-home"

// Largura usada no SSR (antes de medir): celular médio. Evita "piscar" sem queijo.
const SSR_WIDTH = 390

interface MeltDripsProps {
  band?: number
  variant?: DripVariant
  color?: string
  className?: string
  style?: CSSProperties
}

/**
 * Faixa de queijo derretido do redesign B (port de Batatop-app/components/home/MeltDrips.js).
 * Gotas com tamanho fixo em px: telas largas ganham mais gotas, nunca gotas maiores.
 * A altura é reservada desde o SSR, então medir a largura não causa layout shift.
 */
function MeltDripsBase({
  band = 12,
  variant = "hero",
  color = "var(--b-yellow)",
  className = "",
  style,
}: MeltDripsProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState<number | null>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const update = () => {
      const w = Math.round(el.getBoundingClientRect().width)
      if (w > 0) setWidth((prev) => (prev === w ? prev : w))
    }
    update()
    if (typeof ResizeObserver === "undefined") return
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const effectiveWidth = width ?? SSR_WIDTH
  const { path, height } = useMemo(() => {
    const drips = buildDrips(effectiveWidth, variant)
    return {
      path: buildDripPath(effectiveWidth, band, drips),
      height: getDripsHeight(band, drips),
    }
  }, [effectiveWidth, band, variant])

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={`pointer-events-none w-full overflow-hidden ${className}`.trim()}
      style={{ height, ...style }}
    >
      <svg
        width="100%"
        height={height}
        viewBox={`0 0 ${Math.round(effectiveWidth)} ${height}`}
        // Antes de medir, estica só na horizontal; depois a viewBox bate 1:1 com a largura.
        preserveAspectRatio="none"
        focusable="false"
      >
        <path d={path} fill={color} />
      </svg>
    </div>
  )
}

export const MeltDrips = memo(MeltDripsBase)
