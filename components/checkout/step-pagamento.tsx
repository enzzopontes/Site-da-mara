"use client"

import { useState } from "react"
import {
  CreditCard,
  Utensils,
  CheckCircle2,
  FileText,
  Bike,
  Home,
  ShieldCheck,
  ChevronRight,
  X,
  Loader2,
} from "lucide-react"
import { CartItem } from "@/lib/cart-context"
import { Address } from "@/lib/addresses-manager"
import { Coupon } from "@/lib/cupons-manager"
import { PaymentCard } from "@/components/checkout/payment-card"
import { PaymentModal } from "@/components/checkout/payment-modal"
import { CardWizardModal } from "@/components/payment/card-wizard-modal"
import { isValidCpf, formatCpf } from "@/lib/mercado-pago-client"

export interface InstallmentOption {
  installments: number
  installmentAmount: number
  totalAmount: number
}

interface StepPagamentoProps {
  formaPagamento:
    | "pix"
    | "cartao_credito"
    | "cartao_debito"
    | "cartao_entrega"
    | "cartao_credito_entrega"
    | "cartao_debito_entrega"
    | "dinheiro"
  setFormaPagamento: (v: any) => void
  selectedSavedCard: any | null
  setSelectedSavedCard: (c: any) => void
  savedCardCvv: string
  setSavedCardCvv: (v: string) => void
  cardCpf: string
  setCardCpf: (v: string) => void
  installments: number
  setInstallments: (n: number) => void
  installmentOptions?: InstallmentOption[]
  loadingInstallments?: boolean
  baseTotal?: number
  savedCards: any[]
  addCard: (params: any) => Promise<any>
  savingCard: boolean
  onAddCardSuccess?: () => Promise<void> | void
  troco: string
  setTroco: (v: string) => void
  precisaTalheres: "sim" | "nao" | ""
  setPrecisaTalheres: (v: "sim" | "nao") => void
  observacoes: string
  setObservacoes: (v: string) => void
  items: CartItem[]
  deliveryType: "delivery" | "pickup"
  activeAddress?: Address | null
  newAddressFormatted?: string
  subtotal: number
  deliveryFee: number
  discountAmount: number
  finalTotal: number
  appliedCoupon: Coupon | null
}

export function StepPagamento({
  formaPagamento,
  setFormaPagamento,
  selectedSavedCard,
  setSelectedSavedCard,
  savedCardCvv,
  setSavedCardCvv,
  cardCpf,
  setCardCpf,
  installments,
  setInstallments,
  installmentOptions,
  loadingInstallments = false,
  baseTotal,
  savedCards = [],
  addCard,
  savingCard,
  onAddCardSuccess,
  troco,
  setTroco,
  precisaTalheres,
  setPrecisaTalheres,
  observacoes,
  setObservacoes,
  items,
  deliveryType,
  activeAddress,
  newAddressFormatted,
  subtotal,
  deliveryFee,
  discountAmount,
  finalTotal,
  appliedCoupon,
}: StepPagamentoProps) {
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false)
  const [isTypeSelectionOpen, setIsTypeSelectionOpen] = useState(false)
  const [wizardCardType, setWizardCardType] = useState<
    "cartão de crédito" | "cartão de débito"
  >("cartão de crédito")
  const [isCardWizardOpen, setIsCardWizardOpen] = useState(false)
  const [isInstallmentsOpen, setIsInstallmentsOpen] = useState(false)

  const handleSelectWizardType = (type: "cartão de crédito" | "cartão de débito") => {
    setWizardCardType(type)
    setIsTypeSelectionOpen(false)
    setIsCardWizardOpen(true)
  }

  const getAddressDisplay = () => {
    if (deliveryType === "pickup") {
      return "Rua Carlos Roberto Crepaldi, 120 - Centro, Portão de ferro preto"
    }
    if (newAddressFormatted) return newAddressFormatted
    if (activeAddress) {
      return `${activeAddress.street}, ${activeAddress.number} - ${activeAddress.neighborhood}`
    }
    return "Endereço em Iacanga - SP"
  }

  const effectiveBaseTotal =
    typeof baseTotal === "number" && baseTotal > 0 ? baseTotal : finalTotal
  const resolvedInstallmentOptions: InstallmentOption[] =
    installmentOptions && installmentOptions.length > 0
      ? installmentOptions
      : [
          {
            installments: 1,
            installmentAmount: effectiveBaseTotal,
            totalAmount: effectiveBaseTotal,
          },
        ]

  return (
    <div className="space-y-6 pb-28 max-lg:space-y-3.5 max-lg:pb-32 lg:space-y-5 lg:pb-0">
      {/* 1. Escolha do Método de Pagamento */}
      <div className="bg-white p-5 border-[#ECE7E0] space-y-4 border-0 rounded-[20px] shadow-b-card max-lg:p-4">
        <PaymentCard
          paymentMethod={formaPagamento}
          selectedSavedCard={selectedSavedCard}
          total={finalTotal}
          installments={installments}
          onOpenPaymentSelector={() => setIsPaymentModalOpen(true)}
          onOpenInstallments={() => setIsInstallmentsOpen(true)}
        />

        {/* Se dinheiro, pergunta sobre o troco */}
        {formaPagamento === "dinheiro" && (
          <div className="p-4 border-amber-200/60 space-y-2 animate-in fade-in bg-[#FFF0C2] border-0 rounded-[14px]">
            <label className="block text-[13px] font-extrabold text-b-ink leading-[calc(1/0.75)]">
              Precisa de troco para quanto? (Deixe em branco se não precisar)
            </label>
            <input
              type="text"
              inputMode="decimal"
              maxLength={10}
              placeholder="Ex: 50,00"
              value={troco}
              onChange={(e) => setTroco(e.target.value.replace(/[^0-9,.]/g, ""))}
              className="w-full h-11 px-3.5 border bg-white font-bold focus:outline-none focus:ring-2 rounded-[14px] border-(--b-border) text-[15px] text-b-ink focus:ring-b-red leading-[calc(1.25/0.875)]"
            />
          </div>
        )}

        {/* Se cartão de crédito ou débito online */}
        {(formaPagamento === "cartao_credito" || formaPagamento === "cartao_debito") && (
          <div className="p-4 border-amber-200/60 space-y-3 animate-in fade-in bg-[#FFF0C2] border-0 rounded-[14px]">
            <div className="flex items-center gap-2 font-black text-[13px] text-b-ink leading-[calc(1/0.75)]">
              <ShieldCheck className="w-4 h-4 text-b-green" />
              <span>Dados de segurança do cartão</span>
            </div>

            {selectedSavedCard ? (
              <div className="space-y-3">
                <div>
                  <label className="block mb-1 text-[13px] font-extrabold text-b-ink leading-[calc(1/0.75)]">
                    CVV do cartão salvo <span className="text-b-red">*</span>
                  </label>
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    placeholder="123"
                    value={savedCardCvv}
                    onChange={(e) => setSavedCardCvv(e.target.value.replace(/\D/g, "").slice(0, 4))}
                    className="w-32 h-11 px-3.5 border bg-white font-bold focus:outline-none focus:ring-2 rounded-[14px] border-(--b-border) text-[15px] text-b-ink focus:ring-b-red leading-[calc(1.25/0.875)]"
                  />
                  <p className="text-[11px] mt-1 font-semibold text-b-ink-secondary">
                    Código de 3 ou 4 dígitos impresso no verso do cartão.
                  </p>
                </div>

                {!isValidCpf(cardCpf) && (
                  <div>
                    <label className="block mb-1 text-[13px] font-extrabold text-b-ink leading-[calc(1/0.75)]">
                      CPF do titular <span className="text-b-red">*</span>
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      placeholder="000.000.000-00"
                      value={cardCpf}
                      onChange={(e) => setCardCpf(formatCpf(e.target.value))}
                      className="w-full h-11 px-3.5 border bg-white font-bold focus:outline-none focus:ring-2 rounded-[14px] border-(--b-border) text-[15px] text-b-ink focus:ring-b-red leading-[calc(1.25/0.875)]"
                    />
                    <p className="text-[11px] mt-1 font-semibold text-b-ink-secondary">
                      Exigido pela operadora para autorização antifraude.
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-[13px] font-semibold text-b-ink-secondary leading-[calc(1/0.75)]">
                  Nenhum cartão selecionado. Escolha um cartão salvo ou cadastre um novo.
                </p>
                <button
                  type="button"
                  onClick={() => setIsPaymentModalOpen(true)}
                  className="px-4 py-2 text-white transition-colors max-lg:min-h-11 max-lg:px-5 rounded-full bg-b-red hover:bg-b-red-dark text-[13px] font-extrabold leading-[calc(1/0.75)]"
                >
                  Selecionar ou cadastrar cartão
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 2. Pergunta Obrigatória: Colher / Talheres Descartáveis */}
      <div className="bg-white p-5 border-[#ECE7E0] space-y-3 border-0 rounded-[20px] shadow-b-card max-lg:p-4">
        <div className="flex items-center gap-2">
          <Utensils className="w-4 h-4 text-b-red" />
          <h3 className="font-black font-b-display normal-case tracking-[-0.2px] text-xl leading-[26px] text-b-ink text-lg leading-[23px]">
            Precisa de colher descartável? <span className="text-b-red">*</span>
          </h3>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => setPrecisaTalheres("sim")}
            className={`h-12 rounded-full text-sm border flex items-center justify-center gap-2 transition-all cursor-pointer font-extrabold ${
              precisaTalheres === "sim"
                ? "ring-1 border-b-red ring-b-red bg-white text-b-ink"
                : "border-(--b-border) bg-b-cream text-b-ink-secondary hover:bg-b-cream-dark"
            }`}
          >
            <span>Sim, enviar</span>
          </button>

          <button
            onClick={() => setPrecisaTalheres("nao")}
            className={`h-12 rounded-full text-sm border flex items-center justify-center gap-2 transition-all cursor-pointer font-extrabold ${
              precisaTalheres === "nao"
                ? "ring-1 border-b-red ring-b-red bg-white text-b-ink"
                : "border-(--b-border) bg-b-cream text-b-ink-secondary hover:bg-b-cream-dark"
            }`}
          >
            <span>Não preciso</span>
          </button>
        </div>
      </div>

      {/* 3. Observações Opcionais */}
      <div className="bg-white p-5 border-[#ECE7E0] space-y-3 border-0 rounded-[20px] shadow-b-card max-lg:p-4">
        <h3 className="font-black flex items-center gap-2 font-b-display normal-case tracking-[-0.2px] text-xl leading-[26px] text-b-ink">
          <FileText className="w-4 h-4 text-b-red" />
          Observações para a cozinha ou entregador
        </h3>
        <textarea
          placeholder="Ex: Tirar cebola, campainha não funciona, deixar na portaria..."
          value={observacoes}
          onChange={(e) => setObservacoes(e.target.value)}
          rows={3}
          className="w-full p-3.5 border focus:outline-none focus:ring-2 resize-none rounded-[14px] border-(--b-border) bg-b-cream text-[15px] text-b-ink placeholder:text-b-ink-muted focus:ring-b-red font-semibold leading-[calc(1.25/0.875)]"
        />
      </div>

      {/* 4. Revisão Final Consolidada */}
      <div className="bg-white p-5 border-[#ECE7E0] space-y-4 border-0 rounded-[20px] shadow-b-card max-lg:p-4">
        <h3 className="font-black flex items-center gap-2 font-b-display normal-case tracking-[-0.2px] text-xl leading-[26px] text-b-ink">
          <CheckCircle2 className="w-4 h-4 text-b-green" />
          Revisão do Pedido
        </h3>

        {/* Resumo de Entrega */}
        <div className="p-3 flex items-center gap-3 bg-b-cream rounded-[14px]">
          <div className="w-9 h-9 border-[#ECE7E0] flex items-center justify-center shrink-0 rounded-full border-0 bg-[#FFE7A1] text-b-red">
            {deliveryType === "delivery" ? <Bike className="w-4 h-4" /> : <Home className="w-4 h-4" />}
          </div>
          <div className="min-w-0 flex-1">
            <span className="text-[11px] uppercase block font-black tracking-[0.4px] text-b-ink-muted">
              {deliveryType === "delivery" ? "Entrega Delivery" : "Retirada na Casa"}
            </span>
            <p className="truncate text-[13px] font-extrabold text-b-ink leading-[calc(1/0.75)]">
              {getAddressDisplay()}
            </p>
          </div>
        </div>

        {/* Resumo de Itens */}
        <div className="space-y-1.5 max-h-40 overflow-y-auto text-[13px] font-semibold text-b-ink-secondary leading-[calc(1/0.75)]">
          {items.map((i) => (
            <div key={i.id} className="flex justify-between items-center gap-2 py-1 border-b last:border-none border-(--b-border)">
              <span className="min-w-0 font-extrabold text-b-ink">
                {i.quantity}x {i.name}
              </span>
              <span className="shrink-0 whitespace-nowrap">
                R$ {((i.price + (i.adicionais || []).reduce((s, a) => s + a.price * a.quantity, 0)) * i.quantity).toFixed(2).replace(".", ",")}
              </span>
            </div>
          ))}
        </div>

        {/* Totais Finais */}
        <div className="pt-2 border-t space-y-1.5 max-lg:pt-3 border-(--b-border) max-lg:space-y-2 text-sm font-semibold">
          <div className="flex justify-between text-b-ink-secondary">
            <span>Subtotal</span>
            <span className="font-extrabold text-b-ink">R$ {subtotal.toFixed(2).replace(".", ",")}</span>
          </div>
          {discountAmount > 0 && (
            <div className="flex justify-between font-bold text-b-green">
              <span>Cupom {appliedCoupon?.code}</span>
              <span>- R$ {discountAmount.toFixed(2).replace(".", ",")}</span>
            </div>
          )}
          <div className="flex justify-between text-b-ink-secondary">
            <span>Taxa de Entrega</span>
            <span className="font-extrabold text-b-ink">
              {deliveryType === "pickup" ? (
                <span className="text-b-green">Grátis</span>
              ) : deliveryFee > 0 ? (
                `R$ ${deliveryFee.toFixed(2).replace(".", ",")}`
              ) : (
                <span className="inline-flex items-center gap-1.5">
                  <span className="line-through text-xs font-normal text-b-ink-muted">R$ {(deliveryFee > 0 ? deliveryFee : 3).toFixed(2).replace(".", ",")}</span>
                  <span className="px-2 py-0.5 border-emerald-200 text-xs text-b-green bg-[#E3F3E8] border-0 rounded-full font-extrabold">
                    Grátis
                  </span>
                </span>
              )}
            </span>
          </div>
          <div className="pt-2 border-t flex justify-between items-baseline text-sm max-lg:mt-1 max-lg:pt-3 border-(--b-border)">
            <span className="font-black font-b-display text-[19px] leading-6 text-b-ink">Total Final</span>
            <span className="font-black text-[19px] leading-6 text-b-ink">
              R$ {finalTotal.toFixed(2).replace(".", ",")}
            </span>
          </div>
        </div>
      </div>

      {/* Modal seletor de pagamento */}
      <PaymentModal
        isOpen={isPaymentModalOpen}
        currentMethod={formaPagamento}
        selectedCard={selectedSavedCard}
        savedCards={savedCards}
        onClose={() => setIsPaymentModalOpen(false)}
        onSelectPayment={(method, card) => {
          setFormaPagamento(method)
          if (card && card.id) {
            setSelectedSavedCard(card)
          }
        }}
        onAddNewCard={() => {
          setIsPaymentModalOpen(false)
          setIsTypeSelectionOpen(true)
        }}
      />

      {/* Modal minimalista para Escolha do Tipo de Cartão (Crédito / Débito) */}
      {isTypeSelectionOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
          <div
            className="fixed inset-0 bg-[rgba(36,18,10,0.5)] transition-opacity"
            onClick={() => setIsTypeSelectionOpen(false)}
          />
          <div className="relative z-10 w-full sm:max-w-md bg-white sm:rounded-2xl p-6 shadow-xl animate-in fade-in slide-in-from-bottom duration-200 rounded-t-[28px] max-lg:px-5 font-b-body">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-b-display font-black text-xl leading-[26px] text-b-ink">
                Escolha uma opção de pagamento
              </h3>
              <button
                type="button"
                onClick={() => setIsTypeSelectionOpen(false)}
                className="p-1 rounded-full cursor-pointer transition-colors max-lg:w-11 max-lg:h-11 max-lg:inline-flex max-lg:items-center max-lg:justify-center bg-b-cream text-b-ink hover:bg-b-cream-dark"
                aria-label="Fechar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-1">
              <button
                type="button"
                onClick={() => handleSelectWizardType("cartão de crédito")}
                className="w-full flex items-center justify-between py-3.5 px-3 transition-colors cursor-pointer text-left max-lg:min-h-14 rounded-[14px] hover:bg-b-cream active:bg-b-cream-dark"
              >
                <div className="flex items-center gap-3">
                  <CreditCard className="w-5 h-5 text-b-red" />
                  <span className="text-[15px] font-extrabold text-b-ink leading-[calc(1.25/0.875)]">
                    Crédito
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-b-ink-muted" />
              </button>

              <div className="border-t my-1 border-(--b-border)" />

              <button
                type="button"
                onClick={() => handleSelectWizardType("cartão de débito")}
                className="w-full flex items-center justify-between py-3.5 px-3 transition-colors cursor-pointer text-left max-lg:min-h-14 rounded-[14px] hover:bg-b-cream active:bg-b-cream-dark"
              >
                <div className="flex items-center gap-3">
                  <CreditCard className="w-5 h-5 text-b-red" />
                  <span className="text-[15px] font-extrabold text-b-ink leading-[calc(1.25/0.875)]">
                    Débito
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-b-ink-muted" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Wizard de novo cartão */}
      <CardWizardModal
        isOpen={isCardWizardOpen}
        cardType={wizardCardType}
        existingCardsCount={savedCards?.length || 0}
        addCard={addCard}
        savingCard={savingCard}
        onClose={() => setIsCardWizardOpen(false)}
        onSaved={async () => {
          setIsCardWizardOpen(false)
          if (onAddCardSuccess) {
            await onAddCardSuccess()
          }
        }}
      />

      {/* Modal seletor de parcelas */}
      {isInstallmentsOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center backdrop-blur-xs p-0 sm:p-4 animate-in fade-in duration-200 bg-[rgba(36,18,10,0.5)] font-b-body">
          <div className="absolute inset-0" onClick={() => setIsInstallmentsOpen(false)} />
          <div className="relative bg-white w-full max-w-sm rounded-t-[28px] sm:rounded-3xl p-5 shadow-2xl z-10 animate-in slide-in-from-bottom duration-300">
            <div className="w-12 h-1 rounded-full mx-auto mb-3 sm:hidden bg-b-border" />
            <div className="flex items-center justify-between pb-3 border-b border-(--b-border)">
              <h4 className="font-black font-b-display text-xl leading-[26px] text-b-ink">Opções de Parcelamento</h4>
              <button
                type="button"
                onClick={() => setIsInstallmentsOpen(false)}
                className="p-1 max-lg:min-h-11 max-lg:px-2 text-sm font-extrabold text-b-red hover:text-b-red-dark"
              >
                Fechar
              </button>
            </div>
            <div className="py-2 space-y-1.5 max-h-64 overflow-y-auto">
              {loadingInstallments ? (
                <div className="py-8 flex flex-col items-center justify-center gap-2 text-xs font-semibold text-[#6B6157]">
                  <Loader2 className="w-5 h-5 animate-spin text-b-red" />
                  <span>Consultando opções de parcelamento...</span>
                </div>
              ) : (
                resolvedInstallmentOptions.map((option) => {
                  const isSelected = installments === option.installments
                  const isWithoutInterest =
                    Math.abs(option.totalAmount - (effectiveBaseTotal || option.totalAmount)) < 0.05
                  const installmentVal = option.installmentAmount.toFixed(2).replace(".", ",")
                  const totalVal = option.totalAmount.toFixed(2).replace(".", ",")
                  return (
                    <button
                      key={option.installments}
                      type="button"
                      onClick={() => {
                        setInstallments(option.installments)
                        setIsInstallmentsOpen(false)
                      }}
                      className={`w-full flex items-center justify-between p-3 border text-left font-bold transition-all cursor-pointer rounded-[14px] text-[13px] leading-[calc(1/0.75)] ${
                        isSelected
                          ? "ring-1 border-b-red ring-b-red bg-[#FFF0C2] text-b-ink"
                          : "border-(--b-border) hover:bg-b-cream text-b-ink-secondary"
                      }`}
                    >
                      <div className="flex flex-col gap-0.5 pr-2">
                        <div className="flex items-center flex-wrap gap-1.5">
                          <span className="text-[#1F1B16]">
                            {option.installments}x de R$ {installmentVal}
                          </span>
                          <span
                            className={
                              isWithoutInterest
                                ? "font-semibold text-b-green"
                                : "font-semibold text-b-red-dark"
                            }
                          >
                            {isWithoutInterest ? "sem acréscimos" : "com acréscimos"}
                          </span>
                        </div>
                        <span className="text-[11px] font-medium text-[#6B6157]">
                          Total R$ {totalVal}
                          {option.installments === 1 ? " à vista" : ""}
                        </span>
                      </div>
                      <span
                        className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                          isSelected ? "border-b-red bg-b-red" : "border-[#C9BBA9]"
                        }`}
                      >
                        {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                      </span>
                    </button>
                  )
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
