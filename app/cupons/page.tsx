"use client"

import React, { useState, useRef, Suspense } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import Image from "next/image"
import { ChevronLeft, Tag, XCircle } from "lucide-react"
import { appToast } from "@/lib/app-toast"
import { useCart } from "@/lib/cart-context"
import { useCoupons } from "@/hooks/use-coupons"
import { CouponCard } from "@/components/coupons/coupon-card"
import { FreeCouponCard } from "@/components/coupons/free-coupon-card"
import { SelectorCircle } from "@/components/coupons/selector-circle"
import { CuponsSkeleton } from "@/components/coupons/cupons-skeleton"
import { MeltDrips } from "@/components/melt-drips"
import { DesktopHeaderB, DesktopFooterB } from "@/components/desktop-b-chrome"

function CuponsContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const from = searchParams.get("from")
  const { items, getTotalPrice, coupon: selectedCoupon, setCoupon } = useCart()

  const currentTotal = getTotalPrice()

  const [code, setCode] = useState("")
  const [applying, setApplying] = useState(false)
  const [rejectCoupon, setRejectCoupon] = useState(false)
  const actionRef = useRef(false)

  const {
    coupons,
    freeCoupons,
    loading,
    error,
    reload,
    validateCoupon,
    getCouponMissingAmount,
  } = useCoupons(currentTotal, !rejectCoupon ? selectedCoupon?.id : null, items)

  const handleReturn = () => {
    if (from === "cart" || from === "carrinho" || from === "checkout") {
      router.push("/checkout")
    } else {
      router.back()
    }
  }

  const handleApply = async () => {
    if (!code.trim() || applying || actionRef.current) return
    actionRef.current = true
    setApplying(true)
    try {
      const result = await validateCoupon(code, items)

      if (!result.valid || !result.coupon) {
        appToast.error("Cupom indisponível", result.reason || "Limite de usos atingido ou inválido.")
        return
      }

      setCoupon(result.coupon)
      setRejectCoupon(false)
      appToast.success("Cupom aplicado com sucesso!", `Cupom ${result.coupon.code} ativado para este pedido.`)
      setTimeout(() => {
        handleReturn()
      }, 300)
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
      setRejectCoupon(false)
      setCoupon(null)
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

      setRejectCoupon(false)
      setCoupon(result.coupon)
      appToast.success("Cupom selecionado!", `Cupom ${result.coupon.code} ativado para este pedido.`)
      // Retorna automaticamente para o carrinho/checkout após seleção
      setTimeout(() => {
        handleReturn()
      }, 300)
    } finally {
      setApplying(false)
      actionRef.current = false
    }
  }

  const handleToggleReject = () => {
    const next = !rejectCoupon
    setRejectCoupon(next)
    if (next) {
      setCoupon(null)
      appToast.info("Nenhum cupom selecionado")
    }
  }

  return (
    <div className="min-h-screen bg-white text-[#1F1B16] lg:text-b-ink flex flex-col max-lg:bg-b-cream max-lg:text-b-ink max-lg:font-b-body [--cupons-page-bg:#ffffff] max-lg:[--cupons-page-bg:var(--b-cream)] lg:bg-b-cream lg:font-b-body lg:[--cupons-page-bg:var(--b-cream)]">
      {/* Redesign B desktop (>= 1024px): header "queijo derretido" */}
      <DesktopHeaderB />
      {/* Header Fiel ao App */}
      <header className="relative flex items-center justify-between px-4 py-3.5 border-b border-[#ECE7E0] lg:border-0 max-w-xl w-full mx-auto bg-white lg:max-w-[612px] lg:bg-transparent lg:flex-col lg:items-start lg:gap-5 lg:px-0 lg:pt-10 lg:pb-5 max-lg:max-w-none max-lg:justify-start max-lg:gap-3 max-lg:px-5 max-lg:pt-3 max-lg:pb-3.5 max-lg:border-b-0 max-lg:bg-b-red">
        <button
          type="button"
          onClick={handleReturn}
          className="p-1 -ml-1 text-[#E3A008] lg:text-b-red lg:ml-0 lg:p-0 lg:inline-flex lg:items-center lg:gap-1 lg:text-[13px] lg:font-extrabold hover:opacity-80 active:scale-95 transition-all z-10 cursor-pointer max-lg:ml-0 max-lg:w-11 max-lg:h-11 max-lg:p-0 max-lg:inline-flex max-lg:items-center max-lg:justify-center max-lg:rounded-full max-lg:bg-white/16 max-lg:text-white max-lg:hover:opacity-100 max-lg:hover:bg-white/25 max-lg:focus-visible:outline-none max-lg:focus-visible:ring-2 max-lg:focus-visible:ring-white/70"
          aria-label="Voltar"
        >
          <ChevronLeft className="w-6 h-6 stroke-[2.5] max-lg:w-[22px] max-lg:h-[22px] lg:w-4 lg:h-4" />
          <span className="max-lg:hidden">Voltar</span>
        </button>

        <h1 className="absolute inset-0 flex items-center justify-center text-sm font-black tracking-widest text-[#1F1B16] lg:text-b-ink uppercase pointer-events-none lg:static lg:justify-start lg:font-b-display lg:font-normal lg:normal-case lg:text-5xl lg:leading-[56px] lg:tracking-[-0.5px] max-lg:static max-lg:flex-1 max-lg:justify-start max-lg:font-b-display max-lg:text-[26px] max-lg:leading-8 max-lg:tracking-[0.2px] max-lg:text-white">
          <span className="lg:hidden">CUPONS</span>
          <span className="max-lg:hidden">Cupons</span>
        </h1>

        <div className="w-6 hidden" />
      </header>
      {/* Redesign B: queijo escorrendo abaixo do topo vermelho */}
      <MeltDrips band={8} variant="hero" className="lg:hidden" />

      {/* Conteúdo Principal */}
      <main className="flex-1 max-w-xl w-full mx-auto px-4 py-4 pb-12 max-lg:px-5 max-lg:pt-2 lg:max-w-[612px] lg:px-0 lg:pt-0 lg:pb-20">
        {/* Campo de Código com ticketsolo.png */}
        <div className="flex items-center gap-2 mb-4 max-lg:min-h-[58px] max-lg:pl-2 max-lg:pr-1.5 max-lg:py-1.5 max-lg:bg-white max-lg:border-[1.5px] max-lg:border-(--b-border) max-lg:rounded-[20px] max-lg:shadow-b-card max-lg:focus-within:border-b-red">
          <div className="flex-1 flex items-center gap-2 border border-[#ECE7E0] lg:border-(--b-border) rounded-2xl lg:rounded-[16px] lg:min-h-[52px] px-3 py-1 bg-white focus-within:border-[#E3A008] lg:focus-within:border-b-yellow transition-colors max-lg:border-0 max-lg:rounded-none max-lg:p-0 max-lg:gap-1.5">
            <div className="w-10 h-10 flex items-center justify-center flex-shrink-0">
              <Image
                src="/assets/ticketsolo.png"
                alt="Ticket"
                width={38}
                height={38}
                className="object-contain"
              />
            </div>

            <input
              type="text"
              placeholder="Código de cupom"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleApply()
              }}
              className="flex-1 text-sm text-[#1F1B16] lg:text-b-ink placeholder-[#9C9188] bg-transparent outline-none uppercase font-medium max-lg:min-h-11 max-lg:min-w-0 max-lg:text-[15px] max-lg:font-bold max-lg:text-b-ink max-lg:placeholder:normal-case max-lg:placeholder:text-b-ink-muted"
            />

            {code.length > 0 && (
              <button
                type="button"
                onClick={() => setCode("")}
                className="p-1 text-[#9C9188] lg:text-b-ink-muted hover:text-[#1F1B16] lg:hover:text-b-ink max-lg:text-b-ink-muted max-lg:hover:text-b-ink"
                aria-label="Limpar código"
              >
                <XCircle className="w-4 h-4" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={handleApply}
            disabled={!code.trim() || applying}
            className={`text-sm font-black px-2 py-2 transition-colors max-lg:min-h-11 max-lg:px-[18px] max-lg:rounded-[14px] ${
              code.trim() && !applying
                ? "text-[#E3A008] lg:text-b-red hover:opacity-80 cursor-pointer max-lg:bg-b-red max-lg:text-white max-lg:hover:opacity-100 max-lg:hover:bg-b-red-dark"
                : "text-[#9C9188] lg:text-b-ink-muted cursor-not-allowed max-lg:bg-b-cream-dark max-lg:text-b-ink-muted"
            }`}
          >
            {applying ? "..." : "Aplicar"}
          </button>
        </div>

        {/* Card de Cupons Grátis */}
        <FreeCouponCard
          count={freeCoupons.length}
          onPress={() =>
            appToast.info(`Você tem ${freeCoupons.length} cupom(ns) grátis disponível(is).`)
          }
        />

        {/* Linha "Não quero cupom" */}
        <div
          onClick={handleToggleReject}
          className="flex items-center justify-between border border-[#ECE7E0] lg:border-(--b-border) rounded-xl lg:rounded-[18px] lg:min-h-[56px] lg:px-4 px-3 py-2 mb-4 bg-white cursor-pointer active:scale-[0.99] transition-transform select-none max-lg:min-h-14 max-lg:mb-5 max-lg:border-[1.5px] max-lg:border-(--b-border) max-lg:rounded-[20px]"
        >
          <div className="flex items-center gap-2">
            <div className="w-11 h-9 flex items-center justify-center flex-shrink-0">
              <Image
                src="/assets/cuponpretobranco.png"
                alt="Sem cupom"
                width={44}
                height={44}
                className="object-contain"
              />
            </div>
            <span className="text-sm font-medium text-[#6B6157] lg:text-b-ink lg:font-extrabold max-lg:text-[15px] max-lg:font-extrabold max-lg:text-b-red">Não quero cupom</span>
          </div>

          <div className="p-1">
            <SelectorCircle selected={rejectCoupon} size={27} />
          </div>
        </div>

        {/* Lista de Cupons */}
        {loading ? (
          <CuponsSkeleton count={3} />
        ) : error ? (
          <div role="alert" className="text-center py-12 px-4 space-y-3 lg:bg-white lg:rounded-[28px] lg:shadow-b-card lg:py-14">
            <p className="text-sm font-bold text-[#1F1B16] lg:text-b-ink lg:font-b-display lg:font-black lg:text-[26px] lg:leading-8 max-lg:font-b-display max-lg:font-black max-lg:text-xl max-lg:leading-[26px] max-lg:text-b-ink">
              Não foi possível carregar os cupons.
            </p>
            <p className="text-xs text-[#9C9188] lg:text-b-ink-secondary lg:text-sm lg:font-semibold max-lg:text-sm max-lg:leading-5 max-lg:font-semibold max-lg:text-b-ink-secondary">
              Verifique sua conexão e tente novamente.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={reload}
                className="bg-[#E3A008] lg:bg-b-red lg:hover:bg-b-red-dark lg:hover:opacity-100 lg:min-h-12 lg:rounded-full lg:font-extrabold lg:px-7 active:scale-95 text-[#1F1B16] lg:text-white text-sm font-black px-6 py-2.5 rounded-xl hover:opacity-90 transition-all cursor-pointer max-lg:min-h-12 max-lg:rounded-full max-lg:bg-b-red max-lg:hover:opacity-100 max-lg:hover:bg-b-red-dark max-lg:text-white max-lg:text-[15px] max-lg:font-extrabold"
              >
                Tentar novamente
              </button>
            </div>
          </div>
        ) : coupons.length === 0 ? (
          <div className="text-center py-12 px-4 space-y-2 lg:bg-white lg:rounded-[28px] lg:shadow-b-card lg:py-14">
            <div className="max-lg:hidden mx-auto mb-5 flex h-[72px] w-[72px] items-center justify-center rounded-full bg-b-yellow" aria-hidden="true">
              <Tag className="h-8 w-8 text-b-red" />
            </div>
            <p className="text-sm font-bold text-[#6B6157] lg:text-b-ink lg:font-b-display lg:font-black lg:text-[26px] lg:leading-8 max-lg:font-b-display max-lg:font-black max-lg:text-xl max-lg:leading-[26px] max-lg:text-b-ink">
              Nenhum cupom disponível no momento.
            </p>
            <p className="text-xs text-[#9C9188] lg:text-b-ink-secondary lg:text-sm lg:font-semibold max-lg:text-sm max-lg:leading-5 max-lg:font-semibold max-lg:text-b-ink-secondary">
              Fique atento às nossas promoções e notificações!
            </p>
            <div className="pt-3">
              <button
                type="button"
                onClick={() => router.push("/cardapio")}
                className="bg-[#E3A008] lg:bg-b-red lg:hover:bg-b-red-dark lg:hover:opacity-100 lg:min-h-12 lg:rounded-full lg:font-extrabold lg:px-7 active:scale-95 text-[#1F1B16] lg:text-white text-sm font-black px-6 py-2.5 rounded-xl hover:opacity-90 transition-all cursor-pointer max-lg:min-h-12 max-lg:rounded-full max-lg:bg-b-red max-lg:hover:opacity-100 max-lg:hover:bg-b-red-dark max-lg:text-white max-lg:text-[15px] max-lg:font-extrabold"
              >
                Explorar cardápio
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {coupons.map((coupon, index) => {
              const missing = getCouponMissingAmount(coupon)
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
                      <p className="text-[11px] font-black uppercase tracking-wider text-[#8C827A] max-lg:text-b-ink-muted">
                        Indisponíveis para este pedido
                      </p>
                    </div>
                  )}
                  <CouponCard
                    coupon={coupon}
                    currentTotal={currentTotal}
                    missingAmount={missing}
                    isSelected={!rejectCoupon && selectedCoupon?.id === coupon.id}
                    onSelect={handleSelect}
                    // Redesign B: mordidas do ticket na cor do fundo da página (creme < 1024px)
                    pageBackgroundColor="var(--cupons-page-bg)"
                  />
                </React.Fragment>
              )
            })}
          </div>
        )}
      </main>
      {/* Redesign B desktop (>= 1024px): rodapé "queijo derretido" */}
      <DesktopFooterB />
    </div>
  )
}

export default function CuponsPage() {
  return (
    <Suspense fallback={<CuponsSkeleton count={4} />}>
      <CuponsContent />
    </Suspense>
  )
}
