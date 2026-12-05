"use client"

import React, { useState, useRef } from "react"
import Image from "next/image"
import { Tag, X, XCircle, Check, Loader2 } from "lucide-react"
import { appToast } from "@/lib/app-toast"
import { useCart } from "@/lib/cart-context"
import { useCoupons } from "@/hooks/use-coupons"
import { CouponCard } from "@/components/coupons/coupon-card"
import { CuponsSkeleton } from "@/components/coupons/cupons-skeleton"
import {
  ResponsiveModal,
  ResponsiveModalContent,
  ResponsiveModalTitle,
  ResponsiveModalDescription,
} from "@/components/ui/responsive-modal"

interface CouponModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCouponApplied?: () => void
}

export function CouponModal({ open, onOpenChange, onCouponApplied }: CouponModalProps) {
  const { items, getTotalPrice, coupon: selectedCoupon, setCoupon } = useCart()
  const currentTotal = getTotalPrice()
  const { coupons, loading, validateCoupon, getCouponMissingAmount } = useCoupons(
    currentTotal,
    selectedCoupon?.id,
    items
  )

  const [code, setCode] = useState("")
  const [applying, setApplying] = useState(false)
  const actionRef = useRef(false)

  const handleApply = async () => {
    if (!code.trim() || applying || actionRef.current) return
    actionRef.current = true
    setApplying(true)
    try {
      const result = await validateCoupon(code, items)

      if (!result.valid || !result.coupon) {
        appToast.error("Cupom indisponível", result.reason || "Cupom inválido")
        return
      }

      setCoupon(result.coupon)
      appToast.success("Cupom aplicado com sucesso!")
      onCouponApplied?.()
      onOpenChange(false)
    } finally {
      setApplying(false)
      actionRef.current = false
    }
  }

  const handleSelect = async (coupon: any) => {
    if (actionRef.current || applying) return

    if (coupon.isExhausted) {
      appToast.error("Cupom indisponível", coupon.exhaustedReason || "Este cupom atingiu o limite de usos.")
      return
    }

    const isSame = selectedCoupon?.id === coupon.id
    if (isSame) {
      setCoupon(null)
      appToast.info("Cupom removido")
      return
    }

    actionRef.current = true
    setApplying(true)
    try {
      const result = await validateCoupon(coupon.code, items)
      if (!result.valid || !result.coupon) {
        appToast.error("Cupom indisponível", result.reason || "Este cupom não pode ser usado neste pedido.")
        return
      }

      setCoupon(result.coupon)
      appToast.success(`Cupom ${result.coupon.code} selecionado!`)
      onCouponApplied?.()
      onOpenChange(false)
    } finally {
      setApplying(false)
      actionRef.current = false
    }
  }

  return (
    <ResponsiveModal open={open} onOpenChange={onOpenChange}>
      <ResponsiveModalContent
        showCloseButton={false}
        showHandle={true}
        className="p-0 border-none sm:border sm:border-gray-100 bg-white flex flex-col overflow-hidden sm:max-w-lg sm:rounded-3xl rounded-t-[28px] max-h-[90vh] max-lg:font-b-body lg:font-b-body"
      >
        {/* HEADER */}
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between bg-white shrink-0 max-lg:border-(--b-border) lg:border-(--b-border)">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#FEF8EC] text-[#E3A008] flex items-center justify-center shrink-0 max-lg:w-10 lg:w-10 max-lg:h-10 lg:h-10 max-lg:rounded-full lg:rounded-full max-lg:bg-[#FFE7A1] lg:bg-[#FFE7A1] max-lg:text-b-red lg:text-b-red">
              <Tag className="w-5 h-5" />
            </div>
            <div>
              <ResponsiveModalTitle className="text-lg font-black text-[#1F1B16] max-lg:font-b-display lg:font-b-display max-lg:text-xl lg:text-xl max-lg:leading-[26px] lg:leading-[26px] max-lg:text-b-ink lg:text-b-ink">
                Cupons de Desconto
              </ResponsiveModalTitle>
              <ResponsiveModalDescription className="text-xs text-gray-500 font-medium max-lg:font-semibold lg:font-semibold max-lg:text-b-ink-secondary lg:text-b-ink-secondary">
                Insira o código ou escolha um cupom disponível
              </ResponsiveModalDescription>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-500 hover:text-gray-800 flex items-center justify-center transition-colors max-lg:w-11 lg:w-11 max-lg:h-11 lg:h-11 max-lg:bg-b-cream lg:bg-b-cream max-lg:hover:bg-b-cream-dark lg:hover:bg-b-cream-dark max-lg:text-b-ink lg:text-b-ink max-lg:hover:text-b-ink lg:hover:text-b-ink"
            aria-label="Fechar modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* INPUT DE CÓDIGO */}
        <div className="p-4 sm:p-5 border-b border-gray-100 bg-[#FAFAFA] shrink-0 max-lg:bg-b-cream lg:bg-b-cream max-lg:border-(--b-border) lg:border-(--b-border)">
          <div className="flex items-center gap-2">
            <div className="flex-1 flex items-center gap-2 border border-gray-200 rounded-2xl px-3 py-1 bg-white focus-within:border-[#E3A008] focus-within:ring-2 focus-within:ring-[#E3A008]/20 transition-all max-lg:min-h-12 lg:min-h-12 max-lg:rounded-[14px] lg:rounded-[14px] max-lg:border-(--b-border) lg:border-(--b-border) max-lg:focus-within:border-b-red lg:focus-within:border-b-red max-lg:focus-within:ring-b-red/20 lg:focus-within:ring-b-red/20">
              <div className="w-8 h-8 flex items-center justify-center shrink-0">
                <Image
                  src="/assets/ticketsolo.png"
                  alt="Ticket"
                  width={28}
                  height={28}
                  className="object-contain"
                />
              </div>

              <input
                type="text"
                placeholder="DIGITE SEU CUPOM"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleApply()
                }}
                data-vaul-no-drag
                className="flex-1 text-sm text-[#1F1B16] placeholder-gray-400 bg-transparent outline-none uppercase font-bold max-lg:min-w-0 lg:min-w-0 max-lg:text-[15px] lg:text-[15px] max-lg:text-b-ink lg:text-b-ink max-lg:placeholder:text-b-ink-muted lg:placeholder:text-b-ink-muted max-lg:placeholder:normal-case lg:placeholder:normal-case"
              />

              {code.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCode("")}
                  className="p-1 text-gray-400 hover:text-gray-700 max-lg:text-b-ink-muted lg:text-b-ink-muted max-lg:hover:text-b-ink lg:hover:text-b-ink"
                  aria-label="Limpar código"
                  data-vaul-no-drag
                >
                  <XCircle className="w-4 h-4" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={handleApply}
              disabled={!code.trim() || applying}
              data-vaul-no-drag
              className={`h-11 px-4 rounded-2xl font-black text-xs lg:text-sm transition-all flex items-center justify-center max-lg:h-12 max-lg:px-[18px] max-lg:rounded-[14px] max-lg:text-sm ${
                code.trim() && !applying
                  ? "bg-[#E3A008] hover:bg-[#C68A07] active:scale-95 text-[#1F1B16] shadow-sm cursor-pointer max-lg:bg-b-red lg:bg-b-red max-lg:hover:bg-b-red-dark lg:hover:bg-b-red-dark max-lg:text-white lg:text-white"
                  : "bg-gray-200 text-gray-400 cursor-not-allowed max-lg:bg-b-cream-dark lg:bg-b-cream-dark max-lg:text-b-ink-muted lg:text-b-ink-muted"
              }`}
            >
              {applying ? <Loader2 className="w-4 h-4 animate-spin" /> : "Aplicar"}
            </button>
          </div>
        </div>

        {/* LISTA DE CUPONS */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {loading ? (
            <CuponsSkeleton />
          ) : coupons.length === 0 ? (
            <div className="text-center py-8 space-y-2">
              <p className="text-sm font-bold text-gray-700 max-lg:font-b-display lg:font-b-display max-lg:font-black lg:font-black max-lg:text-lg lg:text-lg max-lg:text-b-ink lg:text-b-ink">Nenhum cupom ativo no momento</p>
              <p className="text-xs text-gray-400 max-lg:text-sm lg:text-sm max-lg:font-semibold lg:font-semibold max-lg:text-b-ink-secondary lg:text-b-ink-secondary">Fique atento aos nossos banners e redes sociais!</p>
            </div>
          ) : (
            coupons.map((coupon, index) => {
              const missing = getCouponMissingAmount(coupon)
              const isSelected = selectedCoupon?.id === coupon.id
              const isApplicable = missing === 0 && !coupon.isExhausted

              const prevCoupon = index > 0 ? coupons[index - 1] : null
              const prevApplicable = prevCoupon
                ? getCouponMissingAmount(prevCoupon) === 0 && !prevCoupon.isExhausted
                : false
              const showUnavailableDivider = !isApplicable && prevApplicable

              return (
                <React.Fragment key={coupon.id}>
                  {showUnavailableDivider && (
                    <div className="pt-2 pb-0.5">
                      <p className="text-[11px] font-black uppercase tracking-wider text-[#8C827A] max-lg:text-b-ink-muted lg:text-b-ink-muted">
                        Indisponíveis para este pedido
                      </p>
                    </div>
                  )}
                  <div
                    data-vaul-no-drag
                    className={`rounded-2xl border transition-all ${
                      isSelected
                        ? "border-[#E3A008] bg-[#FEF8EC] shadow-sm ring-1 ring-[#E3A008] max-lg:rounded-[20px] lg:rounded-[20px] max-lg:border-b-red lg:border-b-red max-lg:ring-b-red lg:ring-b-red max-lg:bg-white lg:bg-white"
                        : isApplicable
                        ? "border-gray-200 bg-white hover:border-gray-300 cursor-pointer max-lg:rounded-[20px] lg:rounded-[20px] max-lg:border-(--b-border) lg:border-(--b-border)"
                        : "border-gray-200 bg-gray-50 opacity-60 cursor-not-allowed max-lg:rounded-[20px] lg:rounded-[20px] max-lg:border-(--b-border) lg:border-(--b-border)"
                    }`}
                  >
                    <CouponCard
                      coupon={coupon}
                      currentTotal={currentTotal}
                      isSelected={isSelected}
                      missingAmount={missing}
                      onSelect={handleSelect}
                    />
                  </div>
                </React.Fragment>
              )
            })
          )}
        </div>
      </ResponsiveModalContent>
    </ResponsiveModal>
  )
}
