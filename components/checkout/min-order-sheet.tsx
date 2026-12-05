"use client"

import { useRouter } from "next/navigation"
import { AlertCircle, Plus, Store, X } from "lucide-react"
import {
  ResponsiveModal,
  ResponsiveModalContent,
  ResponsiveModalTitle,
  ResponsiveModalDescription,
} from "@/components/ui/responsive-modal"

interface MinOrderSheetProps {
  isOpen: boolean
  onClose: () => void
  currentSubtotal: number
  minOrderValue?: number
  onChoosePickup?: () => void
}

export function MinOrderSheet({
  isOpen,
  onClose,
  currentSubtotal,
  minOrderValue = 20.0,
  onChoosePickup,
}: MinOrderSheetProps) {
  const router = useRouter()

  const missingValue = Math.max(0, minOrderValue - currentSubtotal)
  const minFormatted = `R$ ${minOrderValue.toFixed(2).replace(".", ",")}`
  const missingFormatted = `R$ ${missingValue.toFixed(2).replace(".", ",")}`

  const handleAddMore = () => {
    onClose()
    router.push("/cardapio")
  }

  return (
    <ResponsiveModal open={isOpen} onOpenChange={(open) => { if (!open) onClose() }}>
      <ResponsiveModalContent
        showCloseButton={false}
        showHandle={true}
        className="p-6 sm:p-6 bg-white flex flex-col sm:max-w-md sm:rounded-3xl rounded-t-[28px] space-y-5 max-lg:px-5 font-b-body"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="w-12 h-12 flex items-center justify-center shrink-0 max-lg:w-14 max-lg:h-14 rounded-full bg-[#FFE7A1] text-b-red">
            <AlertCircle className="w-7 h-7" />
          </div>
          <button
            onClick={onClose}
            aria-label="Fechar"
            data-vaul-no-drag
            className="p-1.5 rounded-full transition-colors max-lg:w-11 max-lg:h-11 max-lg:inline-flex max-lg:items-center max-lg:justify-center bg-b-cream text-b-ink hover:bg-b-cream-dark hover:text-b-ink"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-1.5">
          <ResponsiveModalTitle className="font-black font-b-display text-2xl leading-[30px] text-b-ink">
            Valor mínimo do pedido
          </ResponsiveModalTitle>
          <ResponsiveModalDescription className="text-[15px] leading-[21px] font-semibold text-b-ink-secondary">
            O pedido mínimo para entrega é de <strong className="font-black text-b-ink">{minFormatted}</strong> (sem incluir a taxa de entrega).
          </ResponsiveModalDescription>
          <div className="p-3 border-amber-200 mt-2 bg-[#FFF0C2] border-0 rounded-[14px]">
            <span className="text-[13px] font-semibold text-b-ink-secondary leading-[calc(1/0.75)]">Faltam apenas </span>
            <span className="font-black text-[15px] text-b-red leading-[calc(1.25/0.875)]">{missingFormatted}</span>
            <span className="text-[13px] font-semibold text-b-ink-secondary leading-[calc(1/0.75)]"> para atingir o valor mínimo.</span>
          </div>
        </div>

        <div className="space-y-2.5 pt-2">
          <button
            onClick={handleAddMore}
            data-vaul-no-drag
            className="w-full h-12 active:scale-[0.98] text-white transition-all flex items-center justify-center gap-2 cursor-pointer max-lg:h-[52px] rounded-[26px] bg-b-red hover:bg-b-red-dark text-[15px] font-extrabold shadow-b-card max-lg:active:scale-[0.96] leading-[calc(1.25/0.875)]"
          >
            <Plus className="w-4 h-4" />
            Adicionar mais itens
          </button>
          {onChoosePickup && (
            <button
              onClick={onChoosePickup}
              data-vaul-no-drag
              className="w-full h-12 border active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer max-lg:h-[52px] rounded-[26px] border-[#F2A7A3] bg-white hover:bg-b-cream text-b-red text-[15px] font-extrabold leading-[calc(1.25/0.875)]"
            >
              <Store className="w-4 h-4" />
              Retirar na loja (sem valor mínimo)
            </button>
          )}
          <button
            onClick={onClose}
            data-vaul-no-drag
            className="w-full h-11 bg-transparent text-sm rounded-xl transition-colors cursor-pointer font-extrabold text-b-ink-secondary hover:text-b-ink"
          >
            Ok, entendi
          </button>
        </div>
      </ResponsiveModalContent>
    </ResponsiveModal>
  )
}
