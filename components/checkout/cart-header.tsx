"use client"

import { useState } from "react"
import { Check, ChevronLeft, Trash2 } from "lucide-react"
import { ClearCartDialog } from "@/components/checkout/clear-cart-dialog"
import { MeltDrips } from "@/components/melt-drips"

export type CheckoutStep = "itens" | "entrega" | "pagamento"

// Redesign B desktop: nomes das etapas (título grande + pílulas)
const STEP_ORDER: CheckoutStep[] = ["itens", "entrega", "pagamento"]
const STEP_LABELS: Record<CheckoutStep, string> = { itens: "Sacola", entrega: "Entrega", pagamento: "Pagamento" }

interface CartHeaderProps {
  step: CheckoutStep
  onBack: () => void
  onClear: () => void
  canClear?: boolean
}

export function CartHeader({ step, onBack, onClear, canClear = true }: CartHeaderProps) {
  const [showClearConfirm, setShowClearConfirm] = useState(false)

  const progressPercent = step === "itens" ? "33.3%" : step === "entrega" ? "66.6%" : "100%"

  const getStepTitle = () => {
    switch (step) {
      case "itens":
        return "Etapa 1 de 3: Sacola"
      case "entrega":
        return "Etapa 2 de 3: Entrega"
      case "pagamento":
        return "Etapa 3 de 3: Pagamento"
    }
  }

  const handleConfirmClear = () => {
    setShowClearConfirm(false)
    onClear()
  }

  return (
    <>
      <header className="sticky top-0 z-30 border-[#ECE7E0] bg-b-red border-b-0 shadow-none font-b-body lg:static lg:z-auto lg:bg-transparent">
        {/* Barra de Progresso Horizontal Amarela */}
        <div className="w-full h-1.5 overflow-hidden bg-white/20 max-lg:h-1 lg:hidden">
          <div
            className="bg-b-yellow h-full transition-all duration-300 ease-out"
            style={{ width: progressPercent }}
          />
        </div>

        {/* Barra de Ações Superior */}
        <div className="max-w-xl mx-auto px-4 h-14 flex items-center justify-between max-lg:px-5 max-lg:h-16 max-lg:gap-3 lg:max-w-[1440px] lg:h-auto lg:justify-start lg:gap-4 lg:px-8 lg:pt-6 lg:pb-8 xl:px-20">
          <button
            onClick={onBack}
            className="w-10 h-10 rounded-full flex items-center justify-center transition-colors active:scale-95 max-lg:shrink-0 max-lg:w-11 max-lg:h-11 bg-white/16 hover:bg-white/25 text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 lg:shrink-0 lg:bg-white lg:text-b-ink lg:shadow-b-card lg:hover:bg-b-cream-dark lg:focus-visible:ring-b-red"
            aria-label="Voltar etapa anterior"
          >
            <ChevronLeft className="w-5 h-5 max-lg:w-[22px] max-lg:h-[22px]" />
          </button>

          {/* Redesign B (< 1024px): título "SACOLA" do app; a etapa segue visível logo abaixo.
              No desktop o wrapper é "contents" e o h1 fica igual ao original. */}
          <div className="max-lg:flex-1 max-lg:min-w-0 lg:contents">
            <p className="lg:hidden truncate font-b-display text-2xl leading-[30px] tracking-[0.4px] text-white">
              SACOLA
            </p>
            <h1 className="text-center max-lg:truncate max-lg:text-left text-[12.5px] leading-4 font-extrabold tracking-normal text-white/90 lg:sr-only">
              {getStepTitle()}
            </h1>
            {/* Redesign B (>= 1024px): título grande da etapa, como no Figma desktop */}
            <p aria-hidden="true" className="hidden lg:block font-b-display text-[52px] leading-[60px] tracking-[-0.5px] text-b-ink">
              {STEP_LABELS[step]}
            </p>
          </div>

          {step === "itens" && canClear ? (
            <button
              onClick={() => setShowClearConfirm(true)}
              className="lg:text-sm px-2 py-1.5 transition-colors max-lg:shrink-0 max-lg:min-h-11 max-lg:inline-flex max-lg:items-center max-lg:gap-1.5 max-lg:px-1.5 text-sm font-extrabold text-white hover:text-white hover:bg-white/10 rounded-full lg:inline-flex lg:items-center lg:gap-1.5 lg:min-h-9 lg:px-3.5 lg:text-[13px] lg:text-b-red lg:bg-white lg:border lg:border-(--b-border) lg:hover:text-b-red-dark lg:hover:bg-white lg:cursor-pointer lg:focus-visible:outline-none lg:focus-visible:ring-2 lg:focus-visible:ring-b-red"
            >
              <Trash2 className="w-[18px] h-[18px] lg:w-3.5 lg:h-3.5" aria-hidden="true" />
              Limpar
            </button>
          ) : (
            <div className="w-10 h-10 max-lg:w-11 max-lg:shrink-0 lg:hidden" />
          )}

          {/* Redesign B (>= 1024px): etapas em pílulas (só indicação visual, sem navegação) */}
          <ol aria-hidden="true" className="hidden lg:flex ml-auto items-center gap-3">
            {STEP_ORDER.map((s, i) => {
              const current = STEP_ORDER.indexOf(step)
              const done = i < current
              const active = i === current
              return (
                <li key={s} className="flex items-center gap-3">
                  {i > 0 && <span className={`h-[3px] w-8 rounded-full ${done || active ? "bg-b-yellow" : "bg-(--b-border)"}`} />}
                  <span
                    className={`inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-[13px] leading-4 font-black ${
                      active
                        ? "bg-b-red text-white shadow-b-card"
                        : done
                        ? "bg-b-yellow text-b-ink"
                        : "bg-white text-b-ink border border-(--b-border)"
                    }`}
                  >
                    {done && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                    {i + 1}. {STEP_LABELS[s]}
                  </span>
                </li>
              )
            })}
          </ol>
        </div>

        {/* Redesign B: queijo escorrendo abaixo da faixa vermelha (sobrepõe o topo do conteúdo) */}
        <MeltDrips band={10} variant="hero" className="lg:hidden absolute left-0 top-full" />
      </header>

      {/* Modal de Confirmação para Limpar Sacola (Radix Alert Dialog estilo iFood) */}
      <ClearCartDialog
        open={showClearConfirm}
        onOpenChange={setShowClearConfirm}
        onConfirm={handleConfirmClear}
      />
    </>
  )
}
