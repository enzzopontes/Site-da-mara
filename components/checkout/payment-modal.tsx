"use client"

import React, { useState, useEffect } from "react"
import { ChevronLeft, QrCode, Banknote, CreditCard } from "lucide-react"
import { CardBrandBadge } from "@/components/payment/card-brand-badge"
import {
  ResponsiveModal,
  ResponsiveModalContent,
  ResponsiveModalTitle,
} from "@/components/ui/responsive-modal"

export type PaymentMethod =
  | "pix"
  | "cartao_credito"
  | "cartao_debito"
  | "cartao_entrega"
  | "cartao_credito_entrega"
  | "cartao_debito_entrega"
  | "dinheiro"

export interface PaymentModalProps {
  isOpen: boolean
  currentMethod: PaymentMethod
  selectedCard: any | null
  savedCards: any[]
  onClose: () => void
  onSelectPayment: (method: PaymentMethod, card?: any) => void
  onAddNewCard: () => void
}

function CustomRadio({ selected }: { selected: boolean }) {
  return (
    <div
      className={`w-[22px] h-[22px] rounded-full flex items-center justify-center transition-all shrink-0 ${
        selected ? "bg-white border-2 border-b-red" : "bg-transparent border-2 border-[#C9BBA9]"
      }`}
    >
      {selected && <div className="w-3 h-3 rounded-full bg-b-red" />}
    </div>
  )
}

export function PaymentModal({
  isOpen,
  currentMethod,
  selectedCard,
  savedCards = [],
  onClose,
  onSelectPayment,
  onAddNewCard,
}: PaymentModalProps) {
  const [tab, setTab] = useState<"app" | "entrega">("app")

  useEffect(() => {
    if (
      currentMethod === "dinheiro" ||
      currentMethod === "cartao_entrega" ||
      currentMethod === "cartao_credito_entrega" ||
      currentMethod === "cartao_debito_entrega"
    ) {
      setTab("entrega")
    } else {
      setTab("app")
    }
  }, [currentMethod, isOpen])

  if (!isOpen) return null

  const handleSelect = (method: PaymentMethod, card?: any) => {
    onSelectPayment(method, card)
    onClose()
  }

  const isCardSelected = (card: any, method: "cartao_credito" | "cartao_debito") => {
    return currentMethod === method && selectedCard?.id === card?.id
  }

  const creditCards = savedCards.filter(
    (c) =>
      c.card_type === "cartao_credito" ||
      c.card_type === "cartão de crédito" ||
      c.card_type === "credit_card" ||
      !c.card_type
  )

  const debitCards = savedCards.filter(
    (c) =>
      c.card_type === "cartao_debito" ||
      c.card_type === "cartão de débito" ||
      c.card_type === "debit_card"
  )

  return (
    <ResponsiveModal open={isOpen} onOpenChange={(open) => { if (!open) onClose() }}>
      <ResponsiveModalContent
        showCloseButton={false}
        showHandle={true}
        className="p-0 border-none sm:border sm:border-[#E4E4E7] flex flex-col sm:max-w-lg sm:rounded-3xl rounded-t-[28px] max-h-[90vh] px-4 pt-3 pb-6 bg-b-cream max-lg:px-5 font-b-body"
      >
        {/* Header: back button + logo centered */}
        <div className="flex items-center justify-between mb-3">
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 flex items-center justify-start rounded-full transition-colors max-lg:w-11 max-lg:h-11 max-lg:justify-center bg-white shadow-b-card text-b-ink hover:bg-white"
            aria-label="Voltar"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>

          <img
            src="/assets/batatatopestendida.png"
            alt="Batata Top"
            className="w-[160px] h-[38px] object-contain mx-auto"
          />

          <div className="w-9 max-lg:w-11" />
        </div>

        {/* Tabs: Pagar pelo app | Pagar na entrega */}
        <div className="flex border-[#E4E4E7] mb-3 border-b-0 max-lg:p-1 max-lg:gap-1 rounded-full bg-b-cream-dark">
          <button
            type="button"
            onClick={() => setTab("app")}
            className={`flex-1 py-3 text-center text-[14px] relative transition-colors max-lg:py-0 max-lg:min-h-11 rounded-full font-extrabold ${
              tab === "app" ? "bg-b-red text-white shadow-b-card" : "text-b-ink-secondary"
            }`}
          >
            Pagar pelo app
            {tab === "app" && (
              <span className="absolute -bottom-[1px] left-0 right-0 h-[2.5px] bg-[#E3A008] max-lg:hidden" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setTab("entrega")}
            className={`flex-1 py-3 text-center text-[14px] relative transition-colors max-lg:py-0 max-lg:min-h-11 rounded-full font-extrabold ${
              tab === "entrega" ? "bg-b-red text-white shadow-b-card" : "text-b-ink-secondary"
            }`}
          >
            Pagar na entrega
            {tab === "entrega" && (
              <span className="absolute -bottom-[1px] left-0 right-0 h-[2.5px] bg-[#E3A008] max-lg:hidden" />
            )}
          </button>
        </div>

        {/* Body content */}
        <div className="overflow-y-auto flex-1 py-2">
          {tab === "app" ? (
            <div className="space-y-3">
              {/* Cartões de crédito salvos */}
              {creditCards.map((card) => {
                const selected = isCardSelected(card, "cartao_credito")
                const cardName =
                  card.cardholder_name || card.name || card.holder_name || "Cartão"

                return (
                  <button
                    key={card.id || `credit-${card.last_four}`}
                    type="button"
                    onClick={() => handleSelect("cartao_credito", card)}
                    className={`w-full flex items-center justify-between p-3 bg-white rounded-[14px] transition-all text-left max-lg:min-h-16 max-lg:px-4 shadow-b-card ${
                      selected ? "border-b-red border-2" : "border hover:border-gray-300 border-transparent"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <CardBrandBadge brand={card.payment_method_id || card.brand} size="md" />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[15px] font-extrabold text-b-ink">
                          Crédito • {cardName}
                        </div>
                        <div className="flex items-center gap-2 mt-[3px]">
                          <span className="text-[12px] font-semibold text-b-ink-secondary">
                            •••• {card.last_four}
                          </span>
                          <span className="px-1.5 py-0.5 text-[11px] bg-[#FFE7A1] text-b-ink rounded-full max-lg:px-2 font-extrabold">
                            Parcele seu pedido
                          </span>
                        </div>
                      </div>
                    </div>
                    <CustomRadio selected={selected} />
                  </button>
                )
              })}

              {/* Cartões de débito salvos */}
              {debitCards.map((card) => {
                const selected = isCardSelected(card, "cartao_debito")
                const cardName =
                  card.cardholder_name || card.name || card.holder_name || "Cartão"

                return (
                  <button
                    key={card.id || `debit-${card.last_four}`}
                    type="button"
                    onClick={() => handleSelect("cartao_debito", card)}
                    className={`w-full flex items-center justify-between p-3 bg-white rounded-[14px] transition-all text-left max-lg:min-h-16 max-lg:px-4 shadow-b-card ${
                      selected ? "border-b-red border-2" : "border hover:border-gray-300 border-transparent"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <CardBrandBadge brand={card.payment_method_id || card.brand} size="md" />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[15px] font-extrabold text-b-ink">
                          Débito • {cardName}
                        </div>
                        <span className="text-[12px] font-semibold text-b-ink-secondary">
                          •••• {card.last_four}
                        </span>
                      </div>
                    </div>
                    <CustomRadio selected={selected} />
                  </button>
                )
              })}

              {/* Opção Pix */}
              <button
                type="button"
                onClick={() => handleSelect("pix")}
                className={`w-full flex items-center justify-between p-3 bg-white rounded-[14px] transition-all text-left max-lg:min-h-16 max-lg:px-4 shadow-b-card ${
                  currentMethod === "pix"
                    ? "border-b-red border-2"
                    : "border hover:border-gray-300 border-transparent"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="w-10 h-[26px] rounded-[4px] flex items-center justify-center shrink-0 bg-b-cream">
                    <QrCode className="w-5 h-5 text-[#00B494]" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[15px] font-extrabold text-b-ink">Pix</div>
                    <div className="text-[12px] mt-0.5 font-semibold text-b-green">Aprovação automática</div>
                  </div>
                </div>
                <CustomRadio selected={currentMethod === "pix"} />
              </button>

              {/* Adicionar novo cartão */}
              <button
                type="button"
                onClick={() => {
                  onClose()
                  onAddNewCard()
                }}
                className="w-full py-3 px-4 mt-2 text-center text-[14px] hover:opacity-80 transition-opacity max-lg:min-h-12 rounded-full bg-white text-b-red font-extrabold shadow-b-card"
              >
                Adicionar novo cartão
              </button>
            </div>
          ) : (
            <div>
              {/* Seção Dinheiro */}
              <div className="mt-3 mb-2 font-b-display font-black text-lg leading-[23px] text-b-ink">Dinheiro</div>
              <button
                type="button"
                onClick={() => handleSelect("dinheiro")}
                aria-label="Pagar em dinheiro na entrega"
                className="w-full flex items-center justify-between bg-white border-[#E4E4E7] rounded-[14px] py-3.5 px-4 mb-1 transition-all text-left max-lg:min-h-14 border-0 shadow-b-card"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-8 flex items-center justify-center">
                    <Banknote className="w-6 h-6 text-b-green" />
                  </div>
                  <span className="text-[15px] font-extrabold text-b-ink">Dinheiro</span>
                </div>
                <CustomRadio selected={currentMethod === "dinheiro"} />
              </button>

              {/* Seção Crédito */}
              <div className="mt-3 mb-2 font-b-display font-black text-lg leading-[23px] text-b-ink">Crédito</div>
              <button
                type="button"
                onClick={() => handleSelect("cartao_credito_entrega")}
                aria-label="Pagar com cartão de crédito na entrega"
                className="w-full flex items-center justify-between bg-white border-[#E4E4E7] rounded-[14px] py-3.5 px-4 mb-1 transition-all text-left max-lg:min-h-14 border-0 shadow-b-card"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-8 flex items-center justify-center">
                    <CreditCard className="w-[22px] h-[22px] text-b-red" />
                  </div>
                  <span className="text-[15px] font-extrabold text-b-ink">
                    Cartão de Crédito
                  </span>
                </div>
                <CustomRadio
                  selected={
                    currentMethod === "cartao_credito_entrega" ||
                    currentMethod === "cartao_entrega"
                  }
                />
              </button>

              {/* Seção Débito */}
              <div className="mt-3 mb-2 font-b-display font-black text-lg leading-[23px] text-b-ink">Débito</div>
              <button
                type="button"
                onClick={() => handleSelect("cartao_debito_entrega")}
                aria-label="Pagar com cartão de débito na entrega"
                className="w-full flex items-center justify-between bg-white border-[#E4E4E7] rounded-[14px] py-3.5 px-4 mb-1 transition-all text-left max-lg:min-h-14 border-0 shadow-b-card"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-8 flex items-center justify-center">
                    <CreditCard className="w-[22px] h-[22px] text-b-red" />
                  </div>
                  <span className="text-[15px] font-extrabold text-b-ink">
                    Cartão de Débito
                  </span>
                </div>
                <CustomRadio selected={currentMethod === "cartao_debito_entrega"} />
              </button>
            </div>
          )}
        </div>
      </ResponsiveModalContent>
    </ResponsiveModal>
  )
}

export default PaymentModal
