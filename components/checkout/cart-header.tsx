"use client"

import { useState } from "react"
import { ChevronLeft, Trash2 } from "lucide-react"
import { ClearCartDialog } from "@/components/checkout/clear-cart-dialog"
import { MeltDrips } from "@/components/melt-drips"

export type CheckoutStep = "itens" | "entrega" | "pagamento"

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
      <header className="sticky top-0 z-30 bg-white border-b border-[#ECE7E0] shadow-xs max-lg:bg-b-red max-lg:border-b-0 max-lg:shadow-none max-lg:font-b-body">
        {/* Barra de Progresso Horizontal Amarela */}
        <div className="w-full bg-[#F3F0EB] h-1.5 overflow-hidden max-lg:bg-white/20 max-lg:h-1">
          <div
            className="bg-[#E3A008] max-lg:bg-b-yellow h-full transition-all duration-300 ease-out"
            style={{ width: progressPercent }}
          />
        </div>

        {/* Barra de Ações Superior */}
        <div className="max-w-xl mx-auto px-4 h-14 flex items-center justify-between max-lg:px-5 max-lg:h-16 max-lg:gap-3">
          <button
            onClick={onBack}
            className="w-10 h-10 rounded-full bg-[#F7F5F0] hover:bg-[#ECE7E0] text-[#1F1B16] flex items-center justify-center transition-colors active:scale-95 max-lg:shrink-0 max-lg:w-11 max-lg:h-11 max-lg:bg-white/16 max-lg:hover:bg-white/25 max-lg:text-white max-lg:focus-visible:outline-none max-lg:focus-visible:ring-2 max-lg:focus-visible:ring-white/70"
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
            <h1 className="text-sm font-bold text-[#1F1B16] tracking-tight text-center max-lg:truncate max-lg:text-left max-lg:text-[12.5px] max-lg:leading-4 max-lg:font-extrabold max-lg:tracking-normal max-lg:text-white/90">
              {getStepTitle()}
            </h1>
          </div>

          {step === "itens" && canClear ? (
            <button
              onClick={() => setShowClearConfirm(true)}
              className="text-xs lg:text-sm font-bold text-[#C1440E] hover:text-[#9c3609] px-2 py-1.5 rounded-lg hover:bg-orange-50 transition-colors max-lg:shrink-0 max-lg:min-h-11 max-lg:inline-flex max-lg:items-center max-lg:gap-1.5 max-lg:px-1.5 max-lg:text-sm max-lg:font-extrabold max-lg:text-white max-lg:hover:text-white max-lg:hover:bg-white/10 max-lg:rounded-full"
            >
              <Trash2 className="lg:hidden w-[18px] h-[18px]" aria-hidden="true" />
              Limpar
            </button>
          ) : (
            <div className="w-10 h-10 max-lg:w-11 max-lg:shrink-0" />
          )}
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
