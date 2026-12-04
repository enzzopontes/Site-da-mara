"use client"

import Image from "next/image"
import { ChevronLeft } from "lucide-react"
import { MeltDrips } from "@/components/melt-drips"

interface AuthBHeaderProps {
  onBack: () => void
  backLabel?: string
  /** Lado da logo em px (app: AuthBKit logoSize). */
  logoSize?: number
  className?: string
}

/**
 * Topo vermelho compacto das telas de autenticação no redesign B (< 1024px).
 * Port de Batatop-app/components/auth/AuthBKit.js (AuthBHeader): botão voltar
 * circular, logo Batata Top centralizada sem fundo e queijo escorrendo sobre o creme.
 * Só apresentação: o desktop (lg+) não renderiza este bloco.
 */
export function AuthBHeader({ onBack, backLabel = "Voltar", logoSize = 96, className = "" }: AuthBHeaderProps) {
  return (
    <div className={`lg:hidden relative z-10 ${className}`.trim()}>
      <div
        className="flex items-center justify-between bg-b-red px-4 pb-2.5"
        style={{ paddingTop: "calc(env(safe-area-inset-top, 0px) + 8px)" }}
      >
        <button
          type="button"
          onClick={onBack}
          aria-label={backLabel}
          className="b-press flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/16 text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
        >
          <ChevronLeft className="h-[22px] w-[22px] stroke-[2.5]" aria-hidden="true" />
        </button>
        <Image
          src="/brand/logo.png"
          alt="Batata Top"
          width={logoSize}
          height={logoSize}
          loading="eager"
          className="object-contain pointer-events-none select-none"
          style={{ width: logoSize, height: logoSize }}
        />
        {/* Espaço espelhado do botão voltar mantém a logo no centro. */}
        <div className="h-11 w-11 shrink-0" aria-hidden="true" />
      </div>
      <div className="bg-b-cream">
        <MeltDrips band={8} variant="hero" />
      </div>
    </div>
  )
}
