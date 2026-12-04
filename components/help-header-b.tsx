"use client"

import type { ReactNode } from "react"
import Link from "next/link"
import { ChevronLeft } from "lucide-react"
import { MeltDrips } from "@/components/melt-drips"

interface HelpHeaderBProps {
  title: string
  eyebrow?: string
  onBack?: () => void
  /** Alternativa ao onBack: voltar por link (ex: páginas legais voltam para "/"). */
  backHref?: string
  backLabel?: string
  right?: ReactNode
  /** Nível do título; use "p" quando a página já tem o próprio h1. */
  as?: "h1" | "p"
  className?: string
}

// Botão circular translúcido (44px) usado no voltar e nas ações do topo.
const BACK_BTN_CLASS =
  "b-press flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/16 text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"

/**
 * Topo vermelho do redesign B (< 1024px) para Ajuda e páginas institucionais.
 * Port de Batatop-app/components/help/HelpHeaderB.js: botão voltar circular,
 * título em Fraunces, linha de apoio amarela em caixa alta e queijo escorrendo
 * sobre o creme. O desktop (lg+) não renderiza este bloco.
 */
export function HelpHeaderB({
  title,
  eyebrow,
  onBack,
  backHref,
  backLabel = "Voltar",
  right,
  as: TitleTag = "h1",
  className = "",
}: HelpHeaderBProps) {
  return (
    <div className={`lg:hidden relative z-10 ${className}`.trim()}>
      <div
        className="flex items-center gap-3 bg-b-red px-5 pb-3.5"
        style={{ paddingTop: "calc(env(safe-area-inset-top, 0px) + 10px)" }}
      >
        {backHref ? (
          <Link href={backHref} aria-label={backLabel} className={BACK_BTN_CLASS}>
            <ChevronLeft className="h-[22px] w-[22px] stroke-[2.5]" aria-hidden="true" />
          </Link>
        ) : onBack ? (
          <button type="button" onClick={onBack} aria-label={backLabel} className={BACK_BTN_CLASS}>
            <ChevronLeft className="h-[22px] w-[22px] stroke-[2.5]" aria-hidden="true" />
          </button>
        ) : null}

        <div className="min-w-0 flex-1">
          <TitleTag className="truncate font-b-display text-2xl leading-[30px] tracking-[-0.3px] text-white">
            {title}
          </TitleTag>
          {eyebrow ? (
            <p className="mt-px truncate font-b-body text-xs leading-4 font-black uppercase tracking-[0.4px] text-b-yellow">
              {eyebrow}
            </p>
          ) : null}
        </div>

        {right || null}
      </div>
      <div className="bg-b-cream">
        <MeltDrips band={8} variant="hero" />
      </div>
    </div>
  )
}

/** Botão circular translúcido para o lado direito do topo (ex: suporte). */
export function HelpHeaderIconButton({
  children,
  href,
  onClick,
  label,
}: {
  children: ReactNode
  href?: string
  onClick?: () => void
  label: string
}) {
  const cls = BACK_BTN_CLASS
  if (href) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className={cls}>
        {children}
      </a>
    )
  }
  return (
    <button type="button" onClick={onClick} aria-label={label} className={cls}>
      {children}
    </button>
  )
}
