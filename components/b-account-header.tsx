"use client"

import type { ReactNode } from "react"
import Link from "next/link"
import { ChevronLeft } from "lucide-react"
import { MeltDrips } from "@/components/melt-drips"

interface BAccountHeaderProps {
  title: string
  subtitle?: string
  onBack?: () => void
  /** Alternativa a onBack: voltar via link (mantém o mesmo destino de um <Link> existente). */
  backHref?: string
  backLabel?: string
  right?: ReactNode
  className?: string
  /** h1 quando o header desktop (com o h1) fica oculto no mobile; false = parágrafo. */
  asHeading?: boolean
}

/**
 * Topo vermelho do redesign B (< 1024px) para as telas de conta: pedidos, perfil,
 * meus dados, notificações e exclusão de conta. Port de Batatop-app/components/orders/OrderHeaderB.js:
 * faixa vermelha + título Fraunces + queijo escorrendo sobre o creme.
 * Some no desktop (lg:hidden): o layout desktop continua com o header original de cada página.
 */
export function BAccountHeader({
  title,
  subtitle,
  onBack,
  backHref,
  backLabel = "Voltar",
  right,
  className = "",
  asHeading = true,
}: BAccountHeaderProps) {
  const Title = asHeading ? "h1" : "p"
  return (
    <div className={`lg:hidden relative z-10 font-b-body ${className}`.trim()}>
      <div className="bg-b-red">
        <div className="flex min-h-[62px] items-center gap-3 px-5 pt-2 pb-3.5">
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              aria-label={backLabel}
              className="b-press flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/16 text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
            >
              <ChevronLeft className="h-[22px] w-[22px]" aria-hidden="true" />
            </button>
          ) : backHref ? (
            <Link href={backHref} aria-label={backLabel} className="b-press flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/16 text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70">
              <ChevronLeft className="h-[22px] w-[22px]" aria-hidden="true" />
            </Link>
          ) : null}
          <div className="min-w-0 flex-1">
            <Title className="truncate font-b-display text-2xl leading-[30px] tracking-[-0.3px] text-white">{title}</Title>
            {subtitle ? (
              <p className="truncate text-[12.5px] leading-4 font-bold text-white/86 mt-px">{subtitle}</p>
            ) : null}
          </div>
          {right ?? null}
        </div>
      </div>
      <MeltDrips band={8} variant="hero" />
    </div>
  )
}

/** Esqueleto do topo B com as mesmas dimensões do BAccountHeader (sem layout shift). */
export function BAccountHeaderSkeleton({ withBack = true, className = "" }: { withBack?: boolean; className?: string }) {
  return (
    <div aria-hidden="true" className={`lg:hidden relative z-10 ${className}`.trim()}>
      <div className="bg-b-red">
        <div className="flex min-h-[62px] items-center gap-3 px-5 pt-2 pb-3.5">
          {withBack ? <div className="h-10 w-10 shrink-0 rounded-full bg-white/16" /> : null}
          <div className="h-[26px] w-36 rounded-[8px] bg-white/20 animate-pulse motion-reduce:animate-none" />
        </div>
      </div>
      <MeltDrips band={8} variant="hero" />
    </div>
  )
}
