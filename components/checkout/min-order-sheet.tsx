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
        className="p-6 sm:p-6 bg-white flex flex-col sm:max-w-md sm:rounded-3xl rounded-t-[28px] space-y-5 max-lg:px-5 max-lg:font-b-body"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-100 text-[#E3A008] flex items-center justify-center shrink-0 max-lg:w-14 max-lg:h-14 max-lg:rounded-full max-lg:bg-[#FFE7A1] max-lg:text-b-red">
            <AlertCircle className="w-7 h-7" />
          </div>
          <button
            onClick={onClose}
            aria-label="Fechar"
            data-vaul-no-drag
            className="p-1.5 rounded-full hover:bg-gray-100 text-gray-400 hover:text-gray-700 transition-colors max-lg:w-11 max-lg:h-11 max-lg:inline-flex max-lg:items-center max-lg:justify-center max-lg:bg-b-cream max-lg:text-b-ink max-lg:hover:bg-b-cream-dark max-lg:hover:text-b-ink"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-1.5">
          <ResponsiveModalTitle className="text-xl font-black text-[#1F1B16] max-lg:font-b-display max-lg:text-2xl max-lg:leading-[30px] max-lg:text-b-ink">
            Valor mínimo do pedido
          </ResponsiveModalTitle>
          <ResponsiveModalDescription className="text-sm text-[#6B6157] leading-relaxed max-lg:text-[15px] max-lg:leading-[21px] max-lg:font-semibold max-lg:text-b-ink-secondary">
            O pedido mínimo para entrega é de <strong className="text-[#1F1B16] max-lg:font-black max-lg:text-b-ink">{minFormatted}</strong> (sem incluir a taxa de entrega).
          </ResponsiveModalDescription>
          <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 mt-2 max-lg:bg-[#FFF0C2] max-lg:border-0 max-lg:rounded-[14px]">
            <span className="text-xs text-[#9C9188] max-lg:text-[13px] max-lg:font-semibold max-lg:text-b-ink-secondary">Faltam apenas </span>
            <span className="text-sm font-black text-[#C1440E] max-lg:text-[15px] max-lg:text-b-red">{missingFormatted}</span>
            <span className="text-xs text-[#9C9188] max-lg:text-[13px] max-lg:font-semibold max-lg:text-b-ink-secondary"> para atingir o valor mínimo.</span>
          </div>
        </div>

        <div className="space-y-2.5 pt-2">
          <button
            onClick={handleAddMore}
            data-vaul-no-drag
            className="w-full h-12 bg-[#E3A008] hover:bg-[#C1440E] active:scale-[0.98] text-white font-black text-sm rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer max-lg:h-[52px] max-lg:rounded-[26px] max-lg:bg-b-red max-lg:hover:bg-b-red-dark max-lg:text-[15px] max-lg:font-extrabold max-lg:shadow-b-card max-lg:active:scale-[0.96]"
          >
            <Plus className="w-4 h-4" />
            Adicionar mais itens
          </button>
          {onChoosePickup && (
            <button
              onClick={onChoosePickup}
              data-vaul-no-drag
              className="w-full h-12 border border-[#E3A008] text-[#C1440E] bg-amber-50/60 hover:bg-amber-50 active:scale-[0.98] font-bold text-sm rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer max-lg:h-[52px] max-lg:rounded-[26px] max-lg:border-[#F2A7A3] max-lg:bg-white max-lg:hover:bg-b-cream max-lg:text-b-red max-lg:text-[15px] max-lg:font-extrabold"
            >
              <Store className="w-4 h-4" />
              Retirar na loja (sem valor mínimo)
            </button>
          )}
          <button
            onClick={onClose}
            data-vaul-no-drag
            className="w-full h-11 bg-transparent text-[#6B6157] hover:text-[#1F1B16] font-bold text-sm rounded-xl transition-colors cursor-pointer max-lg:font-extrabold max-lg:text-b-ink-secondary max-lg:hover:text-b-ink"
          >
            Ok, entendi
          </button>
        </div>
      </ResponsiveModalContent>
    </ResponsiveModal>
  )
}
