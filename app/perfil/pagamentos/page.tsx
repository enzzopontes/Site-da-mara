"use client"

import React, { useState, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/auth-context"
import { usePaymentCards, type SavedCard } from "@/hooks/use-payment-cards"
import { CardBrandBadge } from "@/components/payment/card-brand-badge"
import { CardWizardModal } from "@/components/payment/card-wizard-modal"
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  X,
  CreditCard,
  Tag,
  Loader2,
} from "lucide-react"
import { appToast } from "@/lib/app-toast"
import { DesktopHeaderB, DesktopFooterB } from "@/components/desktop-b-chrome"

export default function PagamentosPage() {
  const router = useRouter()
  const { user, loading: authLoading } = useAuth()
  const { cards, loadingCards, savingCard, loadCards, addCard, removeCard } =
    usePaymentCards()

  const [typeSelectionOpen, setTypeSelectionOpen] = useState(false)
  const [wizardOpen, setWizardOpen] = useState(false)
  const [selectedType, setSelectedType] = useState<
    "cartão de crédito" | "cartão de débito"
  >("cartão de crédito")
  const [cardToDelete, setCardToDelete] = useState<SavedCard | null>(null)
  const [deletingCard, setDeletingCard] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)

  const handleLoadCards = useCallback(async () => {
    setLoadError(null)
    try {
      await loadCards({ strict: true })
    } catch {
      setLoadError("Verifique sua conexão e tente novamente.")
    }
  }, [loadCards])

  // Autenticação obrigatória: redireciona para login se não autenticado
  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login")
    }
  }, [user, authLoading, router])

  // Carrega cartões salvos do usuário
  useEffect(() => {
    if (user) {
      handleLoadCards()
    }
  }, [user, handleLoadCards])

  const handleSelectType = (type: "cartão de crédito" | "cartão de débito") => {
    setSelectedType(type)
    setTypeSelectionOpen(false)
    setWizardOpen(true)
  }

  const handleConfirmDelete = async () => {
    if (!cardToDelete) return
    setDeletingCard(true)
    try {
      const res = await removeCard(cardToDelete)
      if (res.success) {
        appToast.success("Cartão removido com sucesso.")
        setCardToDelete(null)
      } else {
        appToast.error("Erro ao remover cartão", "Não foi possível remover o cartão. Tente novamente.")
      }
    } catch {
      appToast.error("Erro ao remover cartão", "Não foi possível remover o cartão.")
    } finally {
      setDeletingCard(false)
    }
  }

  if (authLoading || !user) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center max-lg:bg-b-cream lg:bg-b-cream">
        <Loader2 className="w-8 h-8 animate-spin text-[#E3A008] lg:text-b-red max-lg:text-b-red" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-white text-[#18181B] lg:text-b-ink flex flex-col relative max-lg:bg-b-cream max-lg:text-b-ink max-lg:font-b-body lg:bg-b-cream lg:font-b-body">
      {/* Redesign B desktop (>= 1024px): header "queijo derretido" */}
      <DesktopHeaderB />

      {/* Degradê amarelo suave no topo (fora do redesign B desktop) */}
      <div className="bg-gradient-to-b from-[#FDE68A] via-[#FEF3C7] to-[#FFFFFF] h-40 absolute top-0 left-0 right-0 pointer-events-none hidden" />

      {/* Header com botão voltar circular e logo centralizada */}
      <header className="relative z-10 flex items-center justify-between px-4 pt-4 pb-3 max-w-xl w-full mx-auto max-lg:px-5 lg:hidden">
        <button
          type="button"
          onClick={() => router.push("/perfil")}
          className="w-9.5 h-9.5 rounded-full bg-white shadow-xs flex items-center justify-center text-[#18181B] lg:text-b-ink hover:bg-neutral-50 lg:hover:bg-b-cream active:scale-95 transition-all cursor-pointer shrink-0 max-lg:w-11 max-lg:h-11 max-lg:shadow-b-card max-lg:text-b-ink"
          aria-label="Voltar para perfil"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <img
          src="/assets/batatatopestendida.png"
          alt="Batata Top"
          className="w-[225px] h-[54px] object-contain"
        />

        <div className="w-9.5 h-9.5 shrink-0 max-lg:w-11" />
      </header>

      {/* Conteúdo principal */}
      <main className="flex-1 max-w-xl w-full mx-auto px-4 pt-2 pb-28 relative z-10 max-lg:px-5 lg:max-w-[1440px] lg:px-8 xl:px-16 lg:pt-10 lg:pb-20 lg:grid lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-x-6 lg:items-start">
        {/* Redesign B desktop (>= 1024px): voltar para o perfil acima do título */}
        <button
          type="button"
          onClick={() => router.push("/perfil")}
          className="max-lg:hidden lg:col-span-2 mb-6 inline-flex w-fit items-center gap-1.5 text-[13px] font-extrabold text-b-red hover:underline cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          Voltar para perfil
        </button>
        <h1 className="text-xl font-bold text-[#18181B] lg:text-b-ink max-lg:font-b-display max-lg:font-normal max-lg:text-[26px] max-lg:leading-8 max-lg:tracking-[-0.3px] max-lg:text-b-ink lg:col-span-2 lg:font-b-display lg:font-normal lg:text-5xl lg:leading-[56px] lg:tracking-[-0.5px]">
          Formas de pagamento
        </h1>
        <p className="text-sm text-[#71717A] lg:text-b-ink-secondary mb-4 max-lg:font-semibold max-lg:text-b-ink-secondary lg:col-span-2 lg:font-semibold lg:mt-1 lg:mb-7">
          Adicione e gerencie
        </p>

        {/* Redesign B desktop (>= 1024px): cartões salvos dentro de um card branco */}
        <div className="lg:bg-white lg:rounded-[28px] lg:p-6 lg:shadow-b-card">
        <p className="max-lg:hidden mb-4 text-xs font-black uppercase tracking-[0.6px] text-b-ink-muted">
          Cartões salvos
        </p>

        {/* Linha horizontal com scroll para os cartões */}
        <div className="flex items-center gap-3 overflow-x-auto pb-4 scrollbar-none lg:flex-col lg:items-stretch lg:overflow-visible lg:pb-0">
          {/* Saved cards */}
          {cards.map((card) => (
            <div
              key={card.id}
              className="w-[108px] h-[108px] rounded-[20px] bg-[#F4F4F5] lg:bg-b-cream-dark border border-[#E4E4E7] lg:border-(--b-border) p-3 flex flex-col justify-between shrink-0 max-lg:bg-white max-lg:border-transparent max-lg:shadow-b-card lg:w-full lg:h-auto lg:flex-row lg:items-center lg:justify-start lg:gap-3.5 lg:p-4 lg:bg-b-cream lg:rounded-[18px]"
            >
              <div className="flex items-center justify-between lg:contents">
                <span className="max-lg:contents lg:order-1 lg:flex lg:h-11 lg:w-11 lg:shrink-0 lg:items-center lg:justify-center lg:rounded-[14px] lg:bg-b-yellow">
                  <CardBrandBadge brand={card.payment_method_id} size="md" />
                </span>
                <button
                  type="button"
                  onClick={() => setCardToDelete(card)}
                  className="text-[#A1A1AA] hover:text-[#71717A] p-0.5 transition-colors cursor-pointer max-lg:text-b-ink-muted max-lg:hover:text-b-red lg:order-3 lg:text-b-red lg:hover:text-b-red-dark lg:text-[13px] lg:font-extrabold"
                  aria-label="Remover cartão"
                >
                  <span className="max-lg:hidden">Remover cartão</span>
                  <svg
                    width="17"
                    height="17"
                    viewBox="0 0 512 512"
                    fill="currentColor"
                    aria-hidden="true"
                    className="lg:hidden"
                  >
                    <path d="M256 48C141.31 48 48 141.31 48 256s93.31 208 208 208 208-93.31 208-208S370.69 48 256 48zm75.31 260.69a16 16 0 11-22.62 22.62L256 278.63l-52.69 52.68a16 16 0 01-22.62-22.62L233.37 256l-52.68-52.69a16 16 0 0122.62-22.62L256 233.37l52.69-52.68a16 16 0 0122.62 22.62L278.63 256z" />
                  </svg>
                </button>
              </div>

              <div className="lg:order-2 lg:flex-1 lg:min-w-0">
                <span className="block text-[11px] text-[#71717A] max-lg:font-semibold max-lg:text-b-ink-muted lg:text-[15px] lg:leading-5 lg:font-extrabold lg:text-b-ink">
                  {card.card_type === "cartão de crédito" ? "Crédito" : "Débito"}
                </span>
                <span className="block font-bold text-[#18181B] text-sm truncate max-lg:font-extrabold max-lg:text-b-ink lg:font-semibold lg:text-b-ink-secondary lg:text-[13px]">
                  {card.last_four || "••••"}
                </span>
              </div>
            </div>
          ))}

          {/* Tile "Adicionar novo" */}
          <button
            type="button"
            onClick={() => setTypeSelectionOpen(true)}
            className="w-[108px] h-[108px] rounded-[20px] border-[1.5px] border-dashed border-[#D4D4D8] bg-white flex flex-col items-center justify-center p-2.5 gap-2 shrink-0 cursor-pointer hover:bg-neutral-50 lg:hover:bg-b-cream active:scale-95 transition-all text-center max-lg:border-b-red/50 max-lg:bg-transparent max-lg:hover:bg-white lg:w-full lg:h-[52px] lg:flex-row lg:border-solid lg:border-b-red/50 lg:rounded-[18px] lg:active:scale-[0.99]"
          >
            <Plus className="w-7 h-7 text-[#71717A] lg:text-b-red lg:w-4 lg:h-4 max-lg:text-b-red" />
            <span className="text-xs font-medium text-[#71717A] lg:text-b-red lg:text-sm lg:font-extrabold max-lg:font-extrabold max-lg:text-b-red">
              Adicionar novo
            </span>
          </button>
        </div>

        {/* Skeletons de carregamento abaixo da linha horizontal */}
        {loadingCards && (
          <div className="flex items-center gap-3 pb-4">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="w-[108px] h-[108px] rounded-[20px] bg-[#F4F4F5] lg:bg-b-cream-dark border border-[#E4E4E7] lg:border-(--b-border) p-3 flex flex-col justify-between shrink-0 animate-pulse max-lg:bg-white max-lg:border-transparent"
              >
                <div className="w-9 h-5 bg-[#E4E4E7] lg:bg-b-cream-dark rounded" />
                <div className="space-y-1.5">
                  <div className="w-10 h-2.5 bg-[#E4E4E7] lg:bg-b-cream-dark rounded" />
                  <div className="w-16 h-3.5 bg-[#E4E4E7] lg:bg-b-cream-dark rounded" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Estado de erro ao carregar cartões */}
        {!loadingCards && loadError && (
          <div
            role="alert"
            className="rounded-[20px] bg-[#F4F4F5] lg:bg-b-cream-dark border border-[#E4E4E7] lg:border-(--b-border) p-5 flex flex-col items-center text-center max-lg:bg-white max-lg:border-transparent max-lg:shadow-b-card"
          >
            <CreditCard className="w-7 h-7 text-[#71717A] lg:text-b-ink-secondary mb-2 max-lg:text-b-red" />
            <h2 className="font-bold text-[#18181B] lg:text-b-ink text-base max-lg:font-b-display max-lg:font-normal max-lg:text-lg max-lg:text-b-ink">
              Não foi possível carregar seus cartões
            </h2>
            <p className="text-sm text-[#71717A] lg:text-b-ink-secondary max-w-xs mt-1 mb-4 max-lg:font-semibold max-lg:text-b-ink-secondary">
              {loadError}
            </p>
            <button
              type="button"
              onClick={handleLoadCards}
              className="px-4 py-2 text-sm font-medium text-[#18181B] lg:text-b-ink bg-white border border-[#E4E4E7] lg:border-(--b-border) hover:bg-neutral-50 lg:hover:bg-b-cream active:scale-95 rounded-lg cursor-pointer transition-all max-lg:min-h-11 max-lg:px-5 max-lg:rounded-[32px] max-lg:bg-b-red max-lg:border-transparent max-lg:text-white max-lg:font-extrabold max-lg:hover:bg-b-red-dark"
            >
              Tentar novamente
            </button>
          </div>
        )}

        {/* Empty state quando não há cartões e não está carregando */}
        {!loadingCards && !loadError && cards.length === 0 && (
          <div className="py-8 flex flex-col items-center text-center">
            <img
              src="/assets/batatatoppagamento.png"
              alt="Sem cartões"
              className="w-[200px] h-[200px] object-contain mb-4"
            />
            <h2 className="font-bold text-[#18181B] lg:text-b-ink text-base max-lg:font-b-display max-lg:font-normal max-lg:text-lg max-lg:text-b-ink">
              Nenhum cartão por aqui
            </h2>
            <p className="text-sm text-[#71717A] lg:text-b-ink-secondary max-w-xs mt-1 max-lg:font-semibold max-lg:text-b-ink-secondary">
              Adicione um cartão pra agilizar seus próximos pedidos.
            </p>
          </div>
        )}
        </div>

        {/* Redesign B desktop (>= 1024px): coluna lateral com Meus cupons e escolha do tipo de cartão */}
        <aside className="max-lg:hidden flex flex-col gap-4">
          <button
            type="button"
            onClick={() => router.push("/cupons")}
            className="flex items-center gap-3.5 rounded-[24px] bg-white p-5 text-left shadow-b-card transition-transform hover:-translate-y-px cursor-pointer"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-b-yellow text-b-ink">
              <Tag className="w-5 h-5" aria-hidden="true" />
            </span>
            <span className="flex-1 text-[15px] font-extrabold text-b-ink">Meus cupons</span>
            <ChevronRight className="w-4 h-4 text-b-ink-secondary" aria-hidden="true" />
          </button>
          <div className="rounded-[24px] bg-white p-5 shadow-b-card">
            <p className="text-[15px] font-extrabold text-b-ink">Escolha uma opção de pagamento</p>
            <div className="mt-3.5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleSelectType("cartão de crédito")}
                className="min-h-11 rounded-full bg-b-yellow text-sm font-extrabold text-b-ink hover:brightness-95 active:scale-[0.98] transition-all cursor-pointer"
              >
                Crédito
              </button>
              <button
                type="button"
                onClick={() => handleSelectType("cartão de débito")}
                className="min-h-11 rounded-full border-[1.5px] border-(--b-border) bg-white text-sm font-extrabold text-b-ink hover:bg-b-cream active:scale-[0.98] transition-all cursor-pointer"
              >
                Débito
              </button>
            </div>
          </div>
        </aside>
      </main>

      {/* Redesign B desktop (>= 1024px): rodapé "queijo derretido" */}
      <DesktopFooterB />

      {/* Rodapé fixo com linha divisória e Meus cupons */}
      <div className="fixed bottom-0 left-0 right-0 border-t border-[#ECE7E0] lg:border-(--b-border) bg-white p-4 z-20 max-lg:border-(--b-border) max-lg:px-5 max-lg:pb-[max(16px,env(safe-area-inset-bottom))] lg:hidden">
        <div className="max-w-xl mx-auto">
          <button
            type="button"
            onClick={() => router.push("/cupons")}
            className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-neutral-50 lg:hover:bg-b-cream active:scale-[0.99] transition-all cursor-pointer text-left max-lg:min-h-14 max-lg:rounded-[14px] max-lg:bg-b-cream max-lg:hover:bg-b-cream-dark"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-neutral-100 lg:bg-b-cream-dark flex items-center justify-center text-[#717171] lg:text-b-ink-secondary shrink-0 max-lg:rounded-full max-lg:bg-white">
                <Tag className="w-4.5 h-4.5 text-[#717171] lg:text-b-ink-secondary max-lg:text-b-red" />
              </div>
              <span className="text-[15px] font-medium text-[#18181B] lg:text-b-ink max-lg:font-extrabold max-lg:text-b-ink">
                Meus cupons
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-[#717171] lg:text-b-ink-secondary max-lg:text-b-ink-muted" />
          </button>
        </div>
      </div>

      {/* Bottom Sheet / Modal minimalista para Escolha do Tipo de Pagamento */}
      {typeSelectionOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
          <div
            className="fixed inset-0 bg-black/45 transition-opacity"
            onClick={() => setTypeSelectionOpen(false)}
          />
          <div className="relative z-10 w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl p-6 shadow-xl animate-in fade-in slide-in-from-bottom duration-200 max-lg:bg-b-cream max-lg:font-b-body max-lg:rounded-t-[28px] max-lg:px-5 max-lg:pb-[max(24px,env(safe-area-inset-bottom))]">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-[#18181B] lg:text-b-ink max-lg:font-b-display max-lg:font-normal max-lg:text-xl max-lg:text-b-ink">
                Escolha uma opção de pagamento
              </h3>
              <button
                type="button"
                onClick={() => setTypeSelectionOpen(false)}
                className="p-1 rounded-full text-[#71717A] lg:text-b-ink-secondary hover:bg-neutral-100 lg:hover:bg-b-cream-dark cursor-pointer transition-colors max-lg:w-11 max-lg:h-11 max-lg:flex max-lg:items-center max-lg:justify-center max-lg:bg-white max-lg:shadow-b-card max-lg:text-b-ink max-lg:hover:bg-white"
                aria-label="Fechar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-1 max-lg:space-y-2">
              <button
                type="button"
                onClick={() => handleSelectType("cartão de crédito")}
                className="w-full flex items-center justify-between py-3.5 px-3 rounded-xl hover:bg-neutral-50 lg:hover:bg-b-cream active:bg-neutral-100 lg:active:bg-b-cream-dark transition-colors cursor-pointer text-left max-lg:min-h-14 max-lg:px-4 max-lg:rounded-[14px] max-lg:bg-white max-lg:shadow-b-card max-lg:hover:bg-white max-lg:active:bg-b-cream-dark"
              >
                <div className="flex items-center gap-3">
                  <CreditCard className="w-5 h-5 text-[#18181B] lg:text-b-ink max-lg:text-b-red" />
                  <span className="text-sm font-semibold text-[#18181B] lg:text-b-ink max-lg:font-extrabold max-lg:text-b-ink">
                    Crédito
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-[#71717A] lg:text-b-ink-secondary max-lg:text-b-ink-muted" />
              </button>

              <div className="border-t border-[#F4F4F5] my-1 max-lg:hidden" />

              <button
                type="button"
                onClick={() => handleSelectType("cartão de débito")}
                className="w-full flex items-center justify-between py-3.5 px-3 rounded-xl hover:bg-neutral-50 lg:hover:bg-b-cream active:bg-neutral-100 lg:active:bg-b-cream-dark transition-colors cursor-pointer text-left max-lg:min-h-14 max-lg:px-4 max-lg:rounded-[14px] max-lg:bg-white max-lg:shadow-b-card max-lg:hover:bg-white max-lg:active:bg-b-cream-dark"
              >
                <div className="flex items-center gap-3">
                  <CreditCard className="w-5 h-5 text-[#18181B] lg:text-b-ink max-lg:text-b-red" />
                  <span className="text-sm font-semibold text-[#18181B] lg:text-b-ink max-lg:font-extrabold max-lg:text-b-ink">
                    Débito
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-[#71717A] lg:text-b-ink-secondary max-lg:text-b-ink-muted" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CardWizardModal */}
      <CardWizardModal
        isOpen={wizardOpen}
        cardType={selectedType}
        existingCardsCount={cards.length}
        addCard={addCard}
        savingCard={savingCard}
        onClose={() => setWizardOpen(false)}
        onSaved={() => {
          setWizardOpen(false)
          handleLoadCards()
        }}
      />

      {/* Modal de confirmação para remover cartão */}
      {cardToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/50 transition-opacity"
            onClick={() => !deletingCard && setCardToDelete(null)}
          />
          <div className="relative z-10 w-full max-w-sm bg-white rounded-2xl p-5 shadow-xl animate-in fade-in zoom-in-95 duration-150 max-lg:font-b-body max-lg:rounded-[20px]">
            <h4 className="text-base font-bold text-[#18181B] lg:text-b-ink mb-2 max-lg:font-b-display max-lg:font-normal max-lg:text-xl max-lg:text-b-ink">
              Remover cartão
            </h4>
            <p className="text-sm text-[#71717A] lg:text-b-ink-secondary mb-5 max-lg:font-semibold max-lg:text-b-ink-secondary">
              Deseja remover o cartão final {cardToDelete.last_four}?
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={deletingCard}
                onClick={() => setCardToDelete(null)}
                className="px-4 py-2 text-sm font-medium text-[#71717A] lg:text-b-ink-secondary hover:bg-neutral-100 lg:hover:bg-b-cream-dark rounded-lg cursor-pointer transition-colors max-lg:min-h-11 max-lg:rounded-[32px] max-lg:font-extrabold max-lg:text-b-ink-secondary max-lg:hover:bg-b-cream"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={deletingCard}
                onClick={handleConfirmDelete}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg cursor-pointer transition-colors flex items-center gap-2 max-lg:min-h-11 max-lg:px-5 max-lg:rounded-[32px] max-lg:font-extrabold max-lg:bg-b-red max-lg:hover:bg-b-red-dark"
              >
                {deletingCard && <Loader2 className="w-4 h-4 animate-spin" />}
                Remover
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
