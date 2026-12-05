"use client"

import { useState, useEffect, useRef, useCallback, useMemo } from "react"
import Link from "next/link"
import { Clock, Copy, Check, Lock, ChevronLeft, ChevronRight } from "lucide-react"
import { appToast } from "@/lib/app-toast"
import { useCart } from "@/lib/cart-context"
import { useAuth } from "@/lib/auth-context"
import { couponsManager, type Coupon } from "@/lib/cupons-manager"

interface HomeCouponBannerProps {
  coupons?: Coupon[]
  couponCode?: string
  discountText?: string
  badgeLabel?: string
  discountValue?: number
  discountType?: "percentage" | "fixed"
  minOrderValue?: number | null
  /** "b" = redesign B (mobile < 1024px); "b-desktop" = redesign B no desktop (>= 1024px). */
  variant?: "default" | "b" | "b-desktop"
}

export function HomeCouponBanner({
  coupons = [],
  variant = "default",
}: HomeCouponBannerProps) {
  const { getTotalPrice, subtotal, setCoupon } = useCart()
  const { user } = useAuth()

  const [mountedNow, setMountedNow] = useState<number | null>(null)

  useEffect(() => {
    setMountedNow(Date.now())
  }, [])

  // Filtra apenas cupons ativos e não expirados de forma determinística entre SSR e cliente
  const displayCoupons = useMemo(() => {
    const expiryFormatter = new Intl.DateTimeFormat("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      timeZone: "America/Sao_Paulo",
    })
    const validCoupons = (coupons || []).filter((c) => {
      if (c.isActive === false || (c as any).active === false) return false
      if (mountedNow !== null) {
        const exp = c.expiresAt ?? (c as any).expires_at
        if (exp) {
          const expDate = new Date(exp)
          if (!isNaN(expDate.getTime()) && expDate.getTime() < mountedNow) return false
        }
      }
      return true
    })

    return validCoupons.map((c) => {
      const isPercent = c.type === "percentage"
      const discountLabel = isPercent
        ? `${c.discount}% OFF`
        : `R$ ${Number(c.discount).toFixed(2).replace(".", ",")} OFF`

      let desc = c.description || ""
      if (!desc || desc.toLowerCase().includes("qualquer")) {
        desc = isPercent
          ? `${c.discount}% de desconto em qualquer batata`
          : `R$ ${Number(c.discount).toFixed(2).replace(".", ",")} de desconto no pedido`
      }

      let expiryLabel: string | null = null
      const expRaw = c.expiresAt ?? (c as any).expires_at
      if (expRaw) {
        const d = new Date(expRaw)
        if (!isNaN(d.getTime())) {
          expiryLabel = `Até ${expiryFormatter.format(d)}`
        }
      }

      const maxUses = (c as any).maxUsage ?? (c as any).max_uses
      const currentUses = (c as any).usageCount ?? (c as any).current_uses ?? 0
      const isExhausted = maxUses != null && currentUses >= maxUses

      return {
        id: c.id,
        code: c.code,
        discount: c.discount,
        type: c.type,
        discountLabel,
        description: desc,
        minOrderVal: Number(c.minOrderValue || 0),
        expiryLabel,
        isExhausted,
      }
    })
  }, [coupons, mountedNow])

  const [currentIndex, setCurrentIndex] = useState(0)
  const [copiedCode, setCopiedCode] = useState<string | null>(null)
  const [animPhase, setAnimPhase] = useState<"idle" | "exit" | "enter">("idle")
  const [animDirection, setAnimDirection] = useState<"next" | "prev">("next")
  const [isHovered, setIsHovered] = useState(false)
  const [isMobile, setIsMobile] = useState(false)

  const bScrollerRef = useRef<HTMLDivElement>(null)
  const touchStartX = useRef<number>(0)
  const touchEndX = useRef<number>(0)
  const touchStartY = useRef<number>(0)
  const touchEndY = useRef<number>(0)
  const animTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const copyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const totalItems = displayCoupons.length
  const safeIndex = totalItems > 0 ? currentIndex % totalItems : 0

  useEffect(() => {
    return () => {
      if (animTimeoutRef.current) clearTimeout(animTimeoutRef.current)
      if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current)
    }
  }, [])

  // Detecta viewport mobile (<768px) para habilitar autoplay quando totalItems === 2 no mobile
  useEffect(() => {
    if (typeof window === "undefined") return
    const mq = window.matchMedia("(max-width: 767px)")
    const update = () => setIsMobile(mq.matches)
    update()
    mq.addEventListener("change", update)
    return () => mq.removeEventListener("change", update)
  }, [])

  const triggerChange = useCallback((newDir: "next" | "prev", nextIdx: number) => {
    setAnimDirection(newDir)
    setAnimPhase("exit")
    if (animTimeoutRef.current) clearTimeout(animTimeoutRef.current)
    animTimeoutRef.current = setTimeout(() => {
      setCurrentIndex(nextIdx)
      setAnimPhase("enter")
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setAnimPhase("idle")
        })
      })
    }, 220)
  }, [])

  const handleNext = useCallback(() => {
    if (animPhase !== "idle" || totalItems <= 1) return
    const nextIdx = (safeIndex + 1) % totalItems
    triggerChange("next", nextIdx)
  }, [animPhase, totalItems, safeIndex, triggerChange])

  const handlePrev = useCallback(() => {
    if (animPhase !== "idle" || totalItems <= 1) return
    const prevIdx = (safeIndex - 1 + totalItems) % totalItems
    triggerChange("prev", prevIdx)
  }, [animPhase, totalItems, safeIndex, triggerChange])

  // Rotação automática suave a cada 5 segundos (mobile: >1 cupom; desktop: >2 cupons)
  const canAutoplay = totalItems > 2 || (isMobile && totalItems > 1)
  useEffect(() => {
    if (variant === "b-desktop" || isHovered || !canAutoplay || animPhase !== "idle") return
    const timer = setInterval(() => {
      handleNext()
    }, 5000)
    return () => clearInterval(timer)
  }, [variant, isHovered, canAutoplay, animPhase, handleNext])

  // Touch Swipe
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.targetTouches[0].clientX
    touchStartY.current = e.targetTouches[0].clientY
    touchEndX.current = 0
    touchEndY.current = 0
  }
  const handleTouchMove = (e: React.TouchEvent) => {
    touchEndX.current = e.targetTouches[0].clientX
    touchEndY.current = e.targetTouches[0].clientY
  }
  const handleTouchEnd = () => {
    const startX = touchStartX.current
    const endX = touchEndX.current
    const startY = touchStartY.current
    const endY = touchEndY.current
    touchStartX.current = 0
    touchEndX.current = 0
    touchStartY.current = 0
    touchEndY.current = 0

    if (!canAutoplay || !startX || !endX) return
    const dx = startX - endX
    const dy = startY - endY
    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 40) {
      if (dx > 0) handleNext()
      else handlePrev()
    }
  }

  // Redesign B: rolagem com snap + autoplay de 5s (igual ao HomeCouponCarousel do app).
  useEffect(() => {
    if (variant !== "b" || totalItems <= 1 || isHovered) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const timer = setInterval(() => {
      const scroller = bScrollerRef.current
      if (!scroller) return
      const cards = scroller.querySelectorAll<HTMLElement>("[data-b-coupon]")
      if (cards.length === 0) return
      // Índice atual = card mais próximo do início visível (respeita rolagem manual).
      let current = 0
      let best = Infinity
      cards.forEach((card, idx) => {
        const dist = Math.abs(card.offsetLeft - scroller.offsetLeft - 20 - scroller.scrollLeft)
        if (dist < best) {
          best = dist
          current = idx
        }
      })
      const next = (current + 1) % cards.length
      scroller.scrollTo({ left: cards[next].offsetLeft - scroller.offsetLeft - 20, behavior: "smooth" })
    }, 5000)
    return () => clearInterval(timer)
  }, [variant, totalItems, isHovered])

  const handleCopyCode = async (c: (typeof displayCoupons)[number]) => {
    if (c.isExhausted) {
      appToast.error("Cupom indisponível", "Este cupom já atingiu o limite de usos.")
      return
    }

    const code = c.code
    let copied = false
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(code)
        copied = true
      } else {
        const ta = document.createElement("textarea")
        ta.value = code
        ta.style.position = "fixed"
        ta.style.left = "-9999px"
        document.body.appendChild(ta)
        ta.select()
        copied = document.execCommand("copy")
        document.body.removeChild(ta)
      }
    } catch {
      copied = false
    }

    if (copied) {
      setCopiedCode(code)
      if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current)
      copyTimeoutRef.current = setTimeout(() => setCopiedCode(null), 2500)
    } else {
      appToast.error("Não foi possível copiar", "Copie manualmente o código " + code + ".")
    }

    try {
      const currentCartTotal = typeof getTotalPrice === "function" ? getTotalPrice() : subtotal
      const validation = await couponsManager.validateCoupon(code, user?.id, currentCartTotal)

      if (!validation.valid) {
        appToast.warning(
          copied ? `Cupom ${code} copiado!` : `Cupom ${code}`,
          validation.message || "Este cupom ainda não está elegível para o seu carrinho atual."
        )
        return
      }

      const validatedCoupon = validation.coupon ?? {
        id: c.id,
        code: c.code,
        discount: c.discount,
        type: c.type,
        minOrderValue: c.minOrderVal,
        title: c.discountLabel,
        description: c.description,
      }

      // Ativa no carrinho somente após validação aprovada
      if (setCoupon) {
        setCoupon(validatedCoupon)
      }

      const minVal = Number(validatedCoupon.minOrderValue || c.minOrderVal || 0)
      const missing = minVal - currentCartTotal

      if (minVal > 0 && currentCartTotal < minVal) {
        appToast.warning(
          copied ? `Cupom ${code} copiado!` : `Cupom ${code} selecionado`,
          `Adicione mais R$ ${missing.toFixed(2).replace(".", ",")} para ativar este cupom.`
        )
      } else {
        appToast.success(
          "Cupom ativado!",
          copied
            ? `Cupom ${code} copiado e aplicado ao seu pedido.`
            : `Cupom ${code} aplicado ao seu pedido.`
        )
      }
    } catch {
      if (copied) {
        appToast.warning(
          `Cupom ${code} copiado!`,
          "Não foi possível validar agora. Cole o código na sacola ao finalizar."
        )
      } else {
        appToast.error("Não foi possível validar o cupom agora.")
      }
    }
  }

  // Oculta a seção se não houver cupons válidos (espelhando o App)
  if (totalItems === 0) return null

  // Dois cupons por vez no desktop (1 se só houver 1 válido)
  const visible =
    totalItems === 1
      ? [displayCoupons[safeIndex]]
      : [
          displayCoupons[safeIndex],
          displayCoupons[(safeIndex + 1) % totalItems],
        ]

  const currentTotal = typeof getTotalPrice === "function" ? getTotalPrice() : subtotal

  // ── Redesign B desktop (>= 1024px): grade de 2 colunas com todos os cupons (Figma "Cupons disponíveis") ──
  if (variant === "b-desktop") {
    return (
      <section id="cupons" aria-labelledby="cupons-desktop-title" className="flex flex-col gap-5 font-b-body">
        <div className="flex items-center justify-between gap-4">
          <h2 id="cupons-desktop-title" className="font-b-display text-[32px] leading-10 tracking-[-0.3px] text-b-ink">
            Cupons disponíveis
          </h2>
          <Link
            href="/cupons"
            className="shrink-0 rounded text-[15px] leading-5 font-extrabold text-b-red hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-b-red"
          >
            Ver todos ({totalItems})
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-5">
          {displayCoupons.map((c) => {
            const isCopied = copiedCode === c.code
            const missingAmount = c.minOrderVal > 0 ? Math.max(0, c.minOrderVal - currentTotal) : 0
            const unavailable = !c.isExhausted && c.minOrderVal > 0 && missingAmount > 0
            const progress = c.minOrderVal > 0 ? Math.max(0, Math.min(currentTotal / c.minOrderVal, 1)) : 1
            const meta = [
              c.minOrderVal > 0
                ? `Pedido mínimo de R$ ${c.minOrderVal.toFixed(2).replace(".", ",")}`
                : "Válido para todo o cardápio",
              c.expiryLabel,
            ]
              .filter(Boolean)
              .join(" · ")

            return (
              <article
                key={c.id}
                className={`relative flex flex-col justify-center gap-3 rounded-[24px] border-2 border-b-yellow bg-white px-[22px] py-[18px] transition-shadow hover:shadow-[0_8px_16px_rgb(36_18_10/0.1)] ${
                  c.isExhausted ? "opacity-60" : ""
                }`}
              >
                <Link
                  href="/cupons"
                  aria-label={`${c.discountLabel}. ${c.description}`}
                  className="absolute inset-0 z-0 rounded-[22px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-b-red"
                />
                <div className="pointer-events-none relative flex items-center gap-[18px]">
                  <img
                    src="/assets/icones3d/icone cupom.png"
                    alt=""
                    aria-hidden="true"
                    width={56}
                    height={56}
                    className={`h-14 w-14 shrink-0 object-contain ${c.isExhausted ? "grayscale" : ""}`}
                  />
                  <div className="flex min-w-0 flex-1 flex-col gap-[3px]">
                    <h3 className="truncate font-b-display text-[22px] leading-7 text-b-red">{c.discountLabel}</h3>
                    <p className="truncate text-sm leading-[19px] font-bold text-b-ink-secondary">{meta}</p>
                  </div>
                  <button
                    type="button"
                    disabled={c.isExhausted}
                    onClick={() => handleCopyCode(c)}
                    aria-label={isCopied ? "Cupom copiado" : `Copiar cupom ${c.code}`}
                    className="pointer-events-auto relative z-10 flex min-h-10 max-w-[45%] shrink-0 items-center gap-2 rounded-full bg-b-cream px-4 py-[11px] transition-colors hover:bg-b-cream-dark cursor-pointer disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-b-red"
                  >
                    <span
                      className={`truncate text-[13px] leading-[18px] font-black ${
                        c.isExhausted ? "text-b-ink-muted" : isCopied ? "text-[#27AE60]" : "text-b-red"
                      }`}
                    >
                      {c.isExhausted ? "CUPOM ESGOTADO" : isCopied ? "CUPOM COPIADO!" : `Copiar ${c.code}`}
                    </span>
                    {isCopied ? (
                      <Check className="h-[15px] w-[15px] shrink-0 text-[#27AE60]" aria-hidden="true" />
                    ) : (
                      <Copy className="h-[15px] w-[15px] shrink-0 text-b-red" aria-hidden="true" />
                    )}
                  </button>
                </div>

                {unavailable && (
                  <div className="pointer-events-none relative flex flex-col gap-[5px] pl-[74px]">
                    <div className="flex items-center gap-1">
                      <Lock className="h-3 w-3 shrink-0 text-b-ink-muted" aria-hidden="true" />
                      <span className="truncate text-xs leading-4 font-bold text-b-ink-muted">
                        Faltam R$ {missingAmount.toFixed(2).replace(".", ",")} para usar
                      </span>
                    </div>
                    <div className="h-1 overflow-hidden rounded-sm bg-b-cream-dark">
                      <div className="h-full rounded-sm bg-b-yellow" style={{ width: `${progress * 100}%` }} />
                    </div>
                  </div>
                )}
              </article>
            )
          })}
        </div>
      </section>
    )
  }

  // ── Redesign B (port de Batatop-app/components/HomeCouponCard.jsx) ──
  if (variant === "b") {
    const cardWidth = totalItems === 1 ? "max(240px, calc(100vw - 40px))" : "min(300px, 66vw)"
    return (
      <section id="cupons" className="flex flex-col gap-3.5 pt-7 font-b-body">
        <div className="flex flex-col gap-0.5 px-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="min-w-0 shrink font-b-display text-[22px] leading-[27px] tracking-[-0.3px] text-b-ink line-clamp-2">
              Cupons disponíveis
            </h2>
            <Link
              href="/cupons"
              className="flex min-h-8 shrink-0 items-center text-[13px] leading-[17px] font-extrabold text-b-red"
            >
              Ver todos ({totalItems})
            </Link>
          </div>
        </div>

        <div
          ref={bScrollerRef}
          className="flex items-stretch gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory scroll-px-5 px-5 py-1"
          onTouchStart={() => setIsHovered(true)}
          onTouchEnd={() => setIsHovered(false)}
          onPointerDown={() => setIsHovered(true)}
          onPointerUp={() => setIsHovered(false)}
        >
          {displayCoupons.map((c) => {
            const isCopied = copiedCode === c.code
            const missingAmount = c.minOrderVal > 0 ? Math.max(0, c.minOrderVal - currentTotal) : 0
            const unavailable = !c.isExhausted && c.minOrderVal > 0 && missingAmount > 0
            const progress = c.minOrderVal > 0 ? Math.max(0, Math.min(currentTotal / c.minOrderVal, 1)) : 1
            const meta = [
              c.minOrderVal > 0
                ? `Pedido mínimo de R$ ${c.minOrderVal.toFixed(2).replace(".", ",")}`
                : "Válido para todo o cardápio",
              c.expiryLabel,
            ]
              .filter(Boolean)
              .join(" · ")

            return (
              <article
                key={c.id}
                data-b-coupon
                className={`relative my-0.5 flex shrink-0 snap-start flex-col justify-center rounded-[20px] bg-white px-3.5 py-3 shadow-b-card ${
                  c.isExhausted ? "opacity-60" : ""
                }`}
                style={{ width: cardWidth }}
              >
                <Link
                  href="/cupons"
                  aria-label={`${c.discountLabel}. ${c.description}`}
                  className="absolute inset-0 z-0 rounded-[20px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-b-red"
                />
                <div className="pointer-events-none relative flex items-center gap-3">
                  <img
                    src="/assets/icones3d/icone cupom.png"
                    alt=""
                    aria-hidden="true"
                    width={44}
                    height={44}
                    className={`h-11 w-11 shrink-0 object-contain ${c.isExhausted ? "grayscale" : ""}`}
                  />
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <h3 className="truncate font-b-display text-xl leading-6 text-b-red">{c.discountLabel}</h3>
                    <p className="truncate text-[11px] leading-[15px] font-semibold text-b-ink-secondary">{meta}</p>
                    <button
                      type="button"
                      disabled={c.isExhausted}
                      onClick={() => handleCopyCode(c)}
                      aria-label={isCopied ? "Cupom copiado" : `Copiar cupom ${c.code}`}
                      className="pointer-events-auto relative z-10 mt-[3px] flex min-h-[22px] items-center gap-1 self-start cursor-pointer disabled:cursor-not-allowed"
                    >
                      <span
                        className={`truncate text-xs leading-4 font-black ${
                          c.isExhausted ? "text-b-ink-muted" : isCopied ? "text-[#27AE60]" : "text-b-red"
                        }`}
                      >
                        {c.isExhausted ? "CUPOM ESGOTADO" : isCopied ? "CUPOM COPIADO!" : `Copiar ${c.code}`}
                      </span>
                      {isCopied ? (
                        <Check className="h-[13px] w-[13px] shrink-0 text-[#27AE60]" aria-hidden="true" />
                      ) : (
                        <Copy className="h-[13px] w-[13px] shrink-0 text-b-red" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                {unavailable && (
                  <div className="pointer-events-none relative mt-2.5 flex flex-col gap-[5px]">
                    <div className="flex items-center gap-1">
                      <Lock className="h-[11px] w-[11px] shrink-0 text-b-ink-muted" aria-hidden="true" />
                      <span className="truncate text-[11px] leading-[14px] font-bold text-b-ink-muted">
                        Faltam R$ {missingAmount.toFixed(2).replace(".", ",")} para usar
                      </span>
                    </div>
                    <div className="h-1 overflow-hidden rounded-sm bg-b-cream-dark">
                      <div className="h-full rounded-sm bg-b-yellow" style={{ width: `${progress * 100}%` }} />
                    </div>
                  </div>
                )}
              </article>
            )
          })}
        </div>
      </section>
    )
  }

  return (
    <section
      id="cupons"
      className="py-5 bg-[#F7F4EF] border-y border-[#ECE7E0] select-none overflow-hidden"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      <div className="container mx-auto px-4 max-w-5xl">
        {/* Header da Seção com Controles */}
        <div className="flex items-center justify-between mb-3.5 px-1 gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <h2 className="text-sm font-extrabold text-[#1F1B16] tracking-tight truncate">
              Cupons de Desconto
            </h2>
            <span className="hidden sm:inline-flex text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#27AE60]/10 text-[#15803D] border border-[#27AE60]/20 shrink-0">
              Disponíveis
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {totalItems > 1 && (
              <div className={`${totalItems === 2 ? "flex md:hidden" : "flex"} items-center gap-1.5`}>
                <button
                  onClick={handlePrev}
                  className="h-7 w-7 rounded-full bg-white border border-[#E5E7EB] hover:border-[#E3A008] text-[#1F1B16] flex items-center justify-center transition-all active:scale-95 shadow-2xs cursor-pointer"
                  aria-label="Cupom anterior"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  onClick={handleNext}
                  className="h-7 w-7 rounded-full bg-white border border-[#E5E7EB] hover:border-[#E3A008] text-[#1F1B16] flex items-center justify-center transition-all active:scale-95 shadow-2xs cursor-pointer"
                  aria-label="Próximo cupom"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}

            <Link
              href="/cupons"
              className="inline-flex items-center gap-0.5 text-xs font-extrabold text-[#C1440E] hover:text-[#E3A008] transition-colors whitespace-nowrap"
            >
              <span>Ver todos ({totalItems})</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Trilha do Carrossel com Animação Direcional */}
        <div
          className={`grid grid-cols-1 md:grid-cols-2 gap-3.5 transform ${
            animPhase === "exit"
              ? animDirection === "next"
                ? "-translate-x-12 opacity-0 scale-[0.98] transition-all duration-200 ease-in"
                : "translate-x-12 opacity-0 scale-[0.98] transition-all duration-200 ease-in"
              : animPhase === "enter"
              ? animDirection === "next"
                ? "translate-x-12 opacity-0 scale-[0.98] transition-none"
                : "-translate-x-12 opacity-0 scale-[0.98] transition-none"
              : "translate-x-0 opacity-100 scale-100 transition-all duration-300 ease-out"
          }`}
        >
          {visible.map((c, i) => {
            if (!c) return null
            const isCopied = copiedCode === c.code
            const missingAmount = c.minOrderVal > 0 ? c.minOrderVal - currentTotal : 0
            const progress = c.minOrderVal > 0 ? Math.min(currentTotal / c.minOrderVal, 1) : 1

            return (
              <div
                key={`${c.id}-${i}`}
                className={`w-full ${i === 1 ? "hidden md:flex" : "flex"} flex-col justify-between h-full shadow-xs transition-transform ${
                  c.isExhausted ? "opacity-60" : "hover:-translate-y-0.5"
                }`}
              >
                {/* Parte Superior do Ticket */}
                <div className="bg-white rounded-t-2xl border-x-[1.5px] border-t-[1.5px] border-[#E5E7EB] px-3.5 pt-3 pb-2 flex-1">
                  <div className="flex items-center gap-2.5">
                    {/* Ícone Oficial do Cupom Verde */}
                    <div className={`w-11 h-11 flex items-center justify-center shrink-0 ${c.isExhausted ? "grayscale opacity-70" : ""}`}>
                      <img
                        src="/assets/cuponverde.png"
                        alt="Cupom"
                        className="w-11 h-11 object-contain"
                      />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className={`text-[19px] font-black tracking-tight leading-tight truncate ${c.isExhausted ? "text-[#9C9188]" : "text-[#1F1B16]"}`}>
                          {c.discountLabel}
                        </h3>
                        {c.isExhausted && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#F3F4F6] text-[#6B7280] border border-[#D1D5DB]">
                            Limite atingido
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[#6B7280] font-medium truncate mt-0.5">
                        {c.minOrderVal > 0
                          ? `Pedido mínimo de R$ ${c.minOrderVal.toFixed(2).replace(".", ",")}`
                          : "Válido para todo o cardápio"}
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-[#374151] font-medium mt-2 leading-snug line-clamp-2">
                    {c.description}
                  </p>

                  {c.expiryLabel && (
                    <div className="flex items-center gap-1 mt-1.5 text-[#57534E] text-[11px] font-medium">
                      <Clock className="w-3 h-3" />
                      <span>{c.expiryLabel}</span>
                    </div>
                  )}
                </div>

                {/* Divisória do Ticket com mordidas laterais */}
                <div className="relative h-3.5 bg-white flex items-center justify-between">
                  <div className="w-2 h-3.5 overflow-hidden relative shrink-0">
                    <div className="w-3.5 h-3.5 rounded-full bg-[#F7F4EF] border-[1.5px] border-[#E5E7EB] absolute -left-[7px] top-0" />
                  </div>

                  <div className="flex-1 border-t border-dashed border-[#D1D5DB] mx-2" />

                  <div className="w-2 h-3.5 overflow-hidden relative shrink-0">
                    <div className="w-3.5 h-3.5 rounded-full bg-[#F7F4EF] border-[1.5px] border-[#E5E7EB] absolute -right-[7px] top-0" />
                  </div>
                </div>

                {/* Parte Inferior do Ticket com Caixa Tracejada de Cópia */}
                <div
                  className={`bg-white border-x-[1.5px] border-[#E5E7EB] px-3 pt-1.5 pb-2.5 ${
                    !c.isExhausted && c.minOrderVal > 0 ? "border-b-0 rounded-b-none" : "border-b-[1.5px] rounded-b-2xl"
                  }`}
                >
                  <button
                    disabled={c.isExhausted}
                    onClick={() => handleCopyCode(c)}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg border-[1.2px] transition-all ${
                      c.isExhausted
                        ? "bg-[#F3F4F6] border-[#E5E7EB] cursor-not-allowed opacity-80"
                        : isCopied
                        ? "bg-[#F0FDF4] border-solid border-[#86EFAC] cursor-pointer"
                        : "bg-[#F9FAFB] border-dashed border-[#D1D5DB] hover:border-[#FFB800] cursor-pointer"
                    }`}
                  >
                    <div className="flex items-center gap-1.5 truncate">
                      {isCopied ? (
                        <Check className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
                      ) : (
                        <Copy className={`w-3.5 h-3.5 shrink-0 ${c.isExhausted ? "text-[#57534E]" : "text-[#8A6100]"}`} />
                      )}
                      <span
                        className={`text-xs font-black tracking-wide truncate ${
                          c.isExhausted
                            ? "text-[#57534E]"
                            : isCopied
                            ? "text-[#16A34A]"
                            : "text-[#1F1B16]"
                        }`}
                      >
                        {c.isExhausted ? "CUPOM ESGOTADO" : isCopied ? "CUPOM COPIADO!" : c.code}
                      </span>
                    </div>

                    <span
                      className={`text-[11px] font-extrabold shrink-0 ml-1.5 ${
                        c.isExhausted
                          ? "text-[#57534E]"
                          : isCopied
                          ? "text-[#16A34A]"
                          : "text-[#8A6100]"
                      }`}
                    >
                      {c.isExhausted ? "Esgotado" : isCopied ? "Pronto" : "Copiar"}
                    </span>
                  </button>
                </div>

                {/* Seção de Pedido Mínimo com Cadeado e Barra de Progresso Gamificada (Apenas se não esgotado) */}
                {!c.isExhausted && c.minOrderVal > 0 && (
                  <div className={`border-x-[1.5px] border-b-[1.5px] border-t rounded-b-2xl px-3.5 py-2.5 transition-colors ${
                    progress >= 1
                      ? "bg-emerald-50/70 border-emerald-200"
                      : "bg-[#F3F4F6] border-[#E5E7EB]"
                  }`}>
                    <div className="flex items-center justify-between gap-1.5 mb-1.5">
                      <div className="flex items-center gap-1.5 min-w-0">
                        {progress >= 1 ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        ) : (
                          <Lock className="w-3 h-3 text-[#71717A] shrink-0" />
                        )}
                        <span className={`text-[11px] font-semibold truncate ${
                          progress >= 1 ? "text-emerald-700 font-bold" : "text-[#6B7280]"
                        }`}>
                          {progress >= 1
                            ? "Cupom pronto para aplicar!"
                            : `Faltam R$ ${missingAmount.toFixed(2).replace(".", ",")} para ativar`}
                        </span>
                      </div>
                      <span className={`text-[10px] font-black shrink-0 ${
                        progress >= 1 ? "text-emerald-600" : "text-amber-600"
                      }`}>
                        {Math.round(progress * 100)}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[#E5E7EB] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ease-out ${
                          progress >= 1 ? "bg-emerald-500" : "bg-gradient-to-r from-amber-500 to-[#E3A008]"
                        }`}
                        style={{ width: `${Math.min(100, Math.max(0, progress * 100))}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>

        {/* Indicadores de Ponto (Dots) */}
        {totalItems > 1 && (
          <div className={`${totalItems === 2 ? "flex md:hidden" : "flex"} items-center justify-center gap-1.5 mt-3.5`}>
            {displayCoupons.map((_, i) => (
              <button
                key={i}
                onClick={() => {
                  if (animPhase !== "idle" || i === safeIndex) return
                  triggerChange(i > safeIndex ? "next" : "prev", i)
                }}
                className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                  i === safeIndex ? "w-5 bg-[#E3A008]" : "w-1.5 bg-[#D1D5DB]"
                }`}
                aria-label={`Ir para o cupom ${i + 1}`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
