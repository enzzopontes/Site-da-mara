"use client"

import { Bike, Loader2 } from "lucide-react"
import { CheckoutStep } from "./cart-header"
import { ResponsiveBranch } from "@/components/responsive-branch"

interface CartFooterProps {
  step: CheckoutStep
  total: number
  itemCount: number
  deliveryType?: "delivery" | "pickup"
  deliveryFee?: number
  isSubmitting?: boolean
  onContinue: () => void
  /** Redesign B desktop (>= 1024px): valores do card "Resumo" da coluna direita. */
  subtotal?: number
  discountAmount?: number
}

const brl = (v: number) => `R$ ${v.toFixed(2).replace(".", ",")}`

export function CartFooter({
  step,
  total,
  itemCount,
  deliveryType = "delivery",
  deliveryFee = 0,
  isSubmitting = false,
  onContinue,
  subtotal,
  discountAmount = 0,
}: CartFooterProps) {
  const formattedTotal = `R$ ${total.toFixed(2).replace(".", ",")}`
  const deliveryStatusText =
    deliveryType === "pickup"
      ? "retirada na casa"
      : deliveryFee === 0
      ? "entrega grátis"
      : "com entrega"

  const getButtonText = () => {
    switch (step) {
      case "itens":
        return "Continuar para Entrega"
      case "entrega":
        return "Ir para Pagamento"
      case "pagamento":
        return "Finalizar Pedido"
    }
  }

  const buttonContent = isSubmitting ? (
    <>
      <Loader2 className="w-5 h-5 animate-spin" />
      <span>Processando...</span>
    </>
  ) : (
    <span>{getButtonText()}</span>
  )
  const itemsLabel = `${itemCount} ${itemCount === 1 ? "item" : "itens"}`
  const isFreeDelivery = deliveryType === "delivery" && deliveryFee === 0

  // Só o ramo do breakpoint atual fica montado após a hidratação (sem "Etapa x de 3" duplicado no DOM).
  return (
    <ResponsiveBranch
      mobile={
    <footer className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white border-[#ECE7E0] pb-safe border-t-0 rounded-t-b-pill shadow-[0_-6px_18px_rgb(36_18_10/0.14)] font-b-body">
      <div className="max-w-xl mx-auto px-4 py-3 flex items-center justify-between gap-4 max-lg:px-5 max-lg:pt-3.5 max-lg:pb-4 max-lg:gap-3">
        {/* Informações de Total à esquerda */}
        <div className="flex flex-col min-w-0">
          <span className="truncate text-xs font-semibold text-b-ink-secondary">
            {step === "itens"
              ? deliveryType === "pickup"
                ? "Total dos itens"
                : "Total estimado"
              : `Total • ${deliveryStatusText}`}
          </span>
          <div className="flex items-baseline gap-1.5">
            <span className="lg:text-xl font-black text-lg tracking-normal text-b-ink">
              {formattedTotal}
            </span>
            <span className="font-bold text-sm text-b-ink-secondary">
              / {itemCount} {itemCount === 1 ? "item" : "itens"}
            </span>
          </div>
        </div>

        {/* Botão de Ação à direita */}
        <button
          onClick={onContinue}
          disabled={isSubmitting || itemCount === 0}
          className="flex-1 max-w-[240px] h-14 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none text-white lg:text-base transition-all flex items-center justify-center gap-2 cursor-pointer max-lg:max-w-[260px] max-lg:h-[52px] rounded-[26px] bg-b-red hover:bg-b-red-dark text-[15px] font-extrabold shadow-b-card max-lg:active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-b-red focus-visible:ring-offset-2 leading-[calc(1.25/0.875)]"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Processando...</span>
            </>
          ) : (
            <span>{getButtonText()}</span>
          )}
        </button>
      </div>
    </footer>
      }
      desktop={
    /* Redesign B desktop (>= 1024px): card de resumo fixo na coluna direita, mesma ação do rodapé */
    <aside
      aria-label="Resumo do pedido"
      className="hidden lg:block lg:sticky lg:top-[176px] self-start font-b-body"
    >
      <div className="rounded-[32px] bg-white p-6 shadow-[0_6px_14px_rgb(36_18_10/0.08)]">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-b-display text-2xl leading-[30px] text-b-ink">
            {step === "itens" ? "Resumo de valores" : step === "entrega" ? "Entrega" : "Pagamento"}
          </h2>
          <span className="shrink-0 text-[13px] font-semibold text-b-ink-secondary">
            {step === "itens" ? itemsLabel : step === "entrega" ? "Etapa 2 de 3" : "Etapa 3 de 3"}
          </span>
        </div>

        <dl className="mt-4 space-y-3 text-sm leading-[19px]">
          {typeof subtotal === "number" && (
            <div className="flex justify-between gap-3">
              <dt className="font-semibold text-b-ink-secondary">Total dos itens</dt>
              <dd className="font-black text-b-ink tabular-nums">{brl(subtotal)}</dd>
            </div>
          )}
          {discountAmount > 0 && (
            <div className="flex justify-between gap-3">
              <dt className="font-semibold text-b-green">Desconto</dt>
              <dd className="font-black text-b-green tabular-nums">- {brl(discountAmount)}</dd>
            </div>
          )}
          <div className="flex justify-between gap-3">
            <dt className="font-semibold text-b-ink-secondary">Taxa de entrega</dt>
            <dd className={`font-black tabular-nums ${deliveryType === "pickup" || deliveryFee === 0 ? "text-b-green" : "text-b-ink"}`}>
              {deliveryType === "pickup" ? "Grátis (Retirada)" : deliveryFee === 0 ? "Grátis" : brl(deliveryFee)}
            </dd>
          </div>
        </dl>

        <div className="mt-4 flex items-baseline justify-between gap-3 border-t border-(--b-border) pt-4">
          <span className="text-base font-black text-b-ink">Total</span>
          <span className="text-[22px] leading-7 font-black text-b-ink tabular-nums">{formattedTotal}</span>
        </div>

        {isFreeDelivery && (
          <p className="mt-4 flex items-center gap-2 rounded-[12px] bg-[#E3F3E8] px-3.5 py-2.5 text-[13px] font-extrabold text-b-green">
            <Bike className="h-4 w-4" aria-hidden="true" />
            Entrega grátis
          </p>
        )}

        <button
          onClick={onContinue}
          disabled={isSubmitting || itemCount === 0}
          className="mt-4 flex h-14 w-full items-center justify-center gap-2 rounded-full bg-b-red text-base font-black text-white shadow-b-card transition-all hover:bg-b-red-dark active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-b-red focus-visible:ring-offset-2"
        >
          {buttonContent}
        </button>
      </div>
      <p className="mt-3 text-center text-xs font-semibold text-b-ink-secondary">
        {step === "itens" ? "Total estimado" : `Total • ${deliveryStatusText}`} · {formattedTotal} · {itemsLabel}
      </p>
    </aside>
      }
    />
  )
}
