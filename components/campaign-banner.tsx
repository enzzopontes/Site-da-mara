"use client"

import { useState, useEffect, useRef, useCallback, useMemo } from "react"
import useEmblaCarousel from "embla-carousel-react"
import { ChevronLeft, ChevronRight, Tag } from "lucide-react"
import { bannersManager, isSafeImageUrl, type HomeBannerItem } from "@/lib/banners-manager"
import { useCart } from "@/lib/cart-context"
import { useAuth } from "@/lib/auth-context"
import { couponsManager } from "@/lib/cupons-manager"
import { appToast } from "@/lib/app-toast"

interface CampaignBannerProps {
  /** "b" = redesign B (mobile < 1024px); "b-desktop" = redesign B no desktop (>= 1024px). */
  variant?: "default" | "b" | "b-desktop"
  /**
   * Só carrega/assina Realtime quando o breakpoint bate. O canal
   * "home_banners_realtime" tem nome fixo, então as duas instâncias da Início
   * (mobile e desktop) nunca podem assinar ao mesmo tempo.
   */
  media?: "mobile" | "desktop"
}

const B_RATIO_MIN = 1.3
const B_RATIO_MAX = 2.6

export function CampaignBanner({ variant = "default", media }: CampaignBannerProps = {}) {
  const { setCoupon, subtotal } = useCart()
  const { user } = useAuth()
  const [banners, setBanners] = useState<HomeBannerItem[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const [imgErrorMap, setImgErrorMap] = useState<Record<string, boolean>>({})
  const [aspectRatio, setAspectRatio] = useState<number>(2.4)
  const [bRatios, setBRatios] = useState<Record<string, number>>({})
  const [isMediaActive, setIsMediaActive] = useState(media === undefined)

  useEffect(() => {
    if (!media) return
    const mq = window.matchMedia("(min-width: 1024px)")
    const update = () => setIsMediaActive(mq.matches === (media === "desktop"))
    update()
    mq.addEventListener("change", update)
    return () => mq.removeEventListener("change", update)
  }, [media])

  // Carrega banners e escuta Realtime
  useEffect(() => {
    if (!isMediaActive) return
    let mounted = true
    const load = async () => {
      const data = await bannersManager.getActiveBanners()
      if (mounted) {
        setBanners(data)
        setLoading(false)
      }
    }
    load()

    const channel = bannersManager.subscribeToBanners(() => load())
    return () => {
      mounted = false
      channel.unsubscribe()
    }
  }, [isMediaActive])

  // Filtra banners válidos com URLs seguras e sem falhas de imagem
  const validBanners = useMemo(() => {
    return banners.filter((b) => !imgErrorMap[b.id] && isSafeImageUrl(b.image_url))
  }, [banners, imgErrorMap])

  const total = validBanners.length

  // Embla Carousel com loop infinito e alinhamento centralizado
  const [emblaRef, emblaApi] = useEmblaCarousel({
    loop: total > 1,
    // Redesign B: frame começa a 20px da borda (slide tem 12px de respiro à esquerda).
    align: variant === "b" ? () => 8 : variant === "b-desktop" ? "start" : "center",
    skipSnaps: false,
    duration: 25,
  })

  // Sincroniza índice ativo com Embla
  const onSelect = useCallback(() => {
    if (!emblaApi) return
    setSelectedIndex(emblaApi.selectedScrollSnap())
  }, [emblaApi])

  useEffect(() => {
    if (!emblaApi) return
    onSelect()
    emblaApi.on("select", onSelect)
    emblaApi.on("reInit", onSelect)
    return () => {
      emblaApi.off("select", onSelect)
      emblaApi.off("reInit", onSelect)
    }
  }, [emblaApi, onSelect])

  // Pausa autoplay quando o usuário está arrastando (touch / pointer)
  useEffect(() => {
    if (!emblaApi) return
    const onPointerDown = () => setIsPaused(true)
    const onPointerUp = () => setIsPaused(false)

    emblaApi.on("pointerDown", onPointerDown)
    emblaApi.on("pointerUp", onPointerUp)

    return () => {
      emblaApi.off("pointerDown", onPointerDown)
      emblaApi.off("pointerUp", onPointerUp)
    }
  }, [emblaApi])

  // Pausa quando a aba do navegador fica oculta
  useEffect(() => {
    const handleVisibility = () => {
      setIsPaused(document.hidden)
    }
    document.addEventListener("visibilitychange", handleVisibility)
    return () => document.removeEventListener("visibilitychange", handleVisibility)
  }, [])

  // Autoplay suave com intervalo de 6 segundos
  useEffect(() => {
    if (!emblaApi || isPaused || total <= 1) return

    const interval = setInterval(() => {
      emblaApi.scrollNext()
    }, 6000)

    return () => clearInterval(interval)
  }, [emblaApi, isPaused, total])

  // Cópia para Clipboard com Fallback multi-plataforma e suporte iOS
  const copyToClipboard = useCallback(async (code: string) => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(code)
      } else {
        const textArea = document.createElement("textarea")
        textArea.value = code
        textArea.style.position = "fixed"
        textArea.style.left = "-999999px"
        textArea.style.top = "-999999px"
        textArea.setAttribute("readonly", "")
        document.body.appendChild(textArea)
        textArea.select()
        textArea.setSelectionRange(0, 99999)
        document.execCommand("copy")
        document.body.removeChild(textArea)
      }
    } catch {}
  }, [])

  // Aplicação instantânea do cupom na sacola ao clicar no banner
  const handleBannerClick = useCallback(
    async (banner: HomeBannerItem) => {
      const coupon = banner.coupon
      if (coupon && (coupon.code || coupon.id)) {
        try {
          const validation = await couponsManager.validateCoupon(
            coupon.code,
            user?.id,
            subtotal
          )

          if (!validation.valid) {
            appToast.error(
              "Cupom indisponível",
              validation.message || "Este cupom não pode ser aplicado no momento."
            )
            return
          }

          const validatedCoupon = validation.coupon ?? {
            id: coupon.id,
            code: coupon.code,
            discount: Number(coupon.discount_value),
            type: coupon.discount_type as "percentage" | "fixed",
            title: coupon.title,
            description: coupon.description,
            badgeLabel: coupon.badge_label,
            minOrderValue: coupon.min_order_value != null ? Number(coupon.min_order_value) : null,
            isActive: coupon.active,
            expiresAt: coupon.expires_at ? new Date(coupon.expires_at) : null,
          }

          // 1. Atualiza estado global do CartContext
          if (setCoupon) {
            setCoupon(validatedCoupon)
          }

          // 2. Copia o código para a área de transferência
          await copyToClipboard(validatedCoupon.code)

          // 3. Vibração tátil sutil em dispositivos móveis
          if (typeof navigator !== "undefined" && "vibrate" in navigator) {
            try {
              navigator.vibrate(20)
            } catch {}
          }

          // 4. Toast superior confirmando a ativação na sacola
          const minOrder = Number(validatedCoupon.minOrderValue || 0)
          if (minOrder > 0 && subtotal < minOrder) {
            appToast.success(
              `Cupom "${validatedCoupon.code}" selecionado!`,
              `Válido para pedidos a partir de R$ ${minOrder.toFixed(2).replace(".", ",")}.`
            )
          } else {
            appToast.success(
              `Cupom "${validatedCoupon.code}" aplicado com sucesso!`,
              "Desconto ativado na sua sacola. O valor já foi reduzido!"
            )
          }
        } catch {
          appToast.error(
            "Erro ao validar cupom",
            "Não foi possível verificar este cupom agora. Tente novamente."
          )
        }
      }
    },
    [setCoupon, subtotal, user?.id, copyToClipboard]
  )

  const handlePrev = useCallback(() => {
    emblaApi?.scrollPrev()
  }, [emblaApi])

  const handleNext = useCallback(() => {
    emblaApi?.scrollNext()
  }, [emblaApi])

  const scrollTo = useCallback(
    (index: number) => {
      emblaApi?.scrollTo(index)
    },
    [emblaApi]
  )

  // ── Redesign B desktop (>= 1024px): banner largo com cantos de 32px ao lado da cartela ──
  if (variant === "b-desktop") {
    if (loading) {
      return <div className="h-full min-h-[260px] w-full rounded-[32px] skeleton-shimmer" aria-hidden="true" />
    }
    if (total === 0) return null

    const activeBanner = validBanners[Math.min(selectedIndex, total - 1)]
    const activeRatio = (activeBanner && bRatios[activeBanner.id]) || 2.4

    return (
      <section
        aria-label="Campanhas e Banners Promocionais"
        className="group/banner relative flex flex-col gap-3 select-none font-b-body"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
      >
        <div className="w-full overflow-hidden rounded-[32px]" ref={emblaRef}>
          <div className="flex">
            {validBanners.map((banner, idx) => {
              const couponCode = banner.coupon?.code
              const badgeText = banner.coupon?.badge_label
              const frame = (
                <span
                  className="relative block w-full overflow-hidden rounded-[32px] bg-b-yellow"
                  style={{ aspectRatio: String(activeRatio) }}
                >
                  <img
                    src={banner.image_url}
                    alt={banner.title || "Banner promocional"}
                    className="absolute inset-0 h-full w-full object-cover object-center select-none pointer-events-none"
                    loading={idx === 0 ? "eager" : "lazy"}
                    onLoad={(e) => {
                      const img = e.currentTarget
                      if (!img.naturalWidth || !img.naturalHeight) return
                      const ratio = Math.max(B_RATIO_MIN, Math.min(B_RATIO_MAX, img.naturalWidth / img.naturalHeight))
                      setBRatios((prev) => (prev[banner.id] === ratio ? prev : { ...prev, [banner.id]: ratio }))
                    }}
                    onError={() => setImgErrorMap((prev) => ({ ...prev, [banner.id]: true }))}
                  />
                  {badgeText && (
                    <span className="absolute top-5 left-5 max-w-[90%] truncate rounded-[8px] bg-b-red px-2.5 py-1 text-xs font-black tracking-[0.5px] text-white">
                      {badgeText}
                    </span>
                  )}
                  {couponCode && (
                    <span className="absolute right-5 bottom-5 flex max-w-[90%] items-center rounded-full bg-b-ink px-4 py-2.5">
                      <Tag className="mr-1.5 h-3.5 w-3.5 shrink-0 fill-b-yellow text-b-yellow" aria-hidden="true" />
                      <span className="truncate text-[13px] font-bold text-white">
                        Cupom: <strong className="font-black tracking-[0.6px] text-b-yellow">{couponCode}</strong> (Clique para aplicar)
                      </span>
                    </span>
                  )}
                </span>
              )
              return (
                <div key={banner.id} className="min-w-0 shrink-0 grow-0 basis-full">
                  {couponCode ? (
                    <button
                      type="button"
                      onClick={() => handleBannerClick(banner)}
                      aria-label={`Banner com cupom ${couponCode}. Clique para aplicar`}
                      className="block w-full cursor-pointer rounded-[32px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-b-red"
                    >
                      {frame}
                    </button>
                  ) : (
                    frame
                  )}
                </div>
              )
            })}
          </div>
        </div>

        {total > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Banner anterior"
              className="absolute top-[calc(50%-26px)] left-4 flex h-11 w-11 items-center justify-center rounded-full bg-white/95 text-b-ink opacity-0 shadow-[0_6px_12px_rgb(36_18_10/0.18)] transition-opacity group-hover/banner:opacity-100 focus-visible:opacity-100 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-b-red"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Próximo banner"
              className="absolute top-[calc(50%-26px)] right-4 flex h-11 w-11 items-center justify-center rounded-full bg-white/95 text-b-ink opacity-0 shadow-[0_6px_12px_rgb(36_18_10/0.18)] transition-opacity group-hover/banner:opacity-100 focus-visible:opacity-100 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-b-red"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
            <div className="flex items-center justify-center gap-1.5">
              {validBanners.map((banner, idx) => (
                <button
                  key={`dot-${banner.id}`}
                  type="button"
                  onClick={() => scrollTo(idx)}
                  className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                    idx === selectedIndex ? "w-6 bg-b-red" : "w-2 bg-b-cream-dark hover:bg-b-ink-muted"
                  }`}
                  aria-label={`Ir para o banner ${idx + 1}`}
                  aria-current={idx === selectedIndex ? "true" : undefined}
                />
              ))}
            </div>
          </>
        )}
      </section>
    )
  }

  // ── Redesign B (port de Batatop-app/components/BannerCarousel.js) ──
  if (variant === "b") {
    if (loading) {
      return (
        <div className="pt-6 px-5" aria-hidden="true">
          <div className="w-full rounded-b-pill skeleton-shimmer" style={{ aspectRatio: "2.4" }} />
        </div>
      )
    }
    if (total === 0) return null

    const activeBanner = validBanners[Math.min(selectedIndex, total - 1)]
    const activeRatio = (activeBanner && bRatios[activeBanner.id]) || 2.4

    return (
      <section
        aria-label="Campanhas e Banners Promocionais"
        className="pt-6 flex flex-col gap-3 select-none font-b-body"
        onTouchStart={() => setIsPaused(true)}
        onTouchEnd={() => setIsPaused(false)}
      >
        <div className="w-full overflow-hidden" ref={emblaRef}>
          <div className="flex">
            {validBanners.map((banner, idx) => {
              const couponCode = banner.coupon?.code
              const badgeText = banner.coupon?.badge_label
              const frame = (
                <span
                  className="relative block w-full overflow-hidden rounded-b-pill bg-b-yellow"
                  style={{ aspectRatio: String(activeRatio) }}
                >
                  <img
                    src={banner.image_url}
                    alt={banner.title || "Banner promocional"}
                    className="absolute inset-0 h-full w-full object-cover object-center select-none pointer-events-none"
                    loading={idx === 0 ? "eager" : "lazy"}
                    onLoad={(e) => {
                      const img = e.currentTarget
                      if (!img.naturalWidth || !img.naturalHeight) return
                      const ratio = Math.max(B_RATIO_MIN, Math.min(B_RATIO_MAX, img.naturalWidth / img.naturalHeight))
                      setBRatios((prev) => (prev[banner.id] === ratio ? prev : { ...prev, [banner.id]: ratio }))
                    }}
                    onError={() => setImgErrorMap((prev) => ({ ...prev, [banner.id]: true }))}
                  />
                  {badgeText && (
                    <span className="absolute top-3 left-3 max-w-[90%] truncate rounded-[8px] bg-b-red px-2 py-1 text-[10px] font-black tracking-[0.5px] text-white">
                      {badgeText}
                    </span>
                  )}
                  {couponCode && (
                    <span className="absolute bottom-3 right-3 max-w-[90%] flex items-center rounded-full bg-b-ink px-3 py-1.5">
                      <Tag className="mr-[5px] h-[11px] w-[11px] shrink-0 fill-b-yellow text-b-yellow" aria-hidden="true" />
                      <span className="truncate text-[11px] font-bold text-white">
                        Cupom: <strong className="font-black text-b-yellow">{couponCode}</strong> (Toque para aplicar)
                      </span>
                    </span>
                  )}
                </span>
              )
              return (
                <div key={banner.id} className="min-w-0 shrink-0 grow-0 basis-[calc(100%-28px)] pl-3">
                  {couponCode ? (
                    <button
                      type="button"
                      onClick={() => handleBannerClick(banner)}
                      aria-label={`Banner com cupom ${couponCode}. Toque para aplicar`}
                      className="b-press block w-full cursor-pointer rounded-b-pill focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-b-red"
                    >
                      {frame}
                    </button>
                  ) : (
                    frame
                  )}
                </div>
              )
            })}
          </div>
        </div>

        {total > 1 && (
          <div className="flex items-center justify-center gap-[5px]">
            {validBanners.map((banner, idx) => (
              <button
                key={`dot-${banner.id}`}
                type="button"
                onClick={() => scrollTo(idx)}
                className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                  idx === selectedIndex ? "w-[18px] bg-b-red" : "w-1.5 bg-b-cream-dark"
                }`}
                aria-label={`Ir para banner ${idx + 1}`}
                aria-current={idx === selectedIndex ? "true" : undefined}
              />
            ))}
          </div>
        )}
      </section>
    )
  }

  // Skeleton loading responsivo sem layout shift
  if (loading) {
    return (
      <div className="w-full bg-[#F7F5F0] py-2 sm:py-3 select-none">
        <div className="w-[88%] sm:w-[82%] md:w-[76%] lg:w-[70%] max-w-[760px] mx-auto rounded-2xl sm:rounded-3xl bg-stone-200/80 animate-pulse" style={{ aspectRatio: `${aspectRatio}` }} />
      </div>
    )
  }

  if (total === 0) return null

  // Quando só tem 1 banner, renderiza estático centralizado
  if (total === 1) {
    const single = validBanners[0]
    const couponCode = single.coupon?.code
    const badgeText = single.coupon?.badge_label

    return (
      <>
        <section aria-label="Banner Promocional" className="w-full bg-[#F7F5F0] py-2 sm:py-3 select-none">
          <div className="w-[88%] sm:w-[82%] md:w-[76%] lg:w-[70%] max-w-[760px] mx-auto">
            <div
              onClick={() => handleBannerClick(single)}
              className={`relative w-full transition-all duration-300 rounded-2xl sm:rounded-3xl overflow-hidden shadow-sm bg-stone-200/50 ${
                couponCode ? "cursor-pointer active:scale-[0.99] transition-transform" : ""
              }`}
            >
              <img
                src={single.image_url}
                alt={single.title || "Banner promocional"}
                className="w-full h-full object-cover object-center select-none pointer-events-none"
                loading="eager"
                onError={() => setImgErrorMap((prev) => ({ ...prev, [single.id]: true }))}
              />
              {badgeText && (
                <div className="absolute top-2.5 left-2.5 sm:top-3.5 sm:left-3.5 z-20 bg-[#C1440E] text-white text-[10px] sm:text-xs font-black uppercase tracking-wider px-2.5 py-1 rounded-lg shadow-md">
                  {badgeText}
                </div>
              )}
            </div>
            {couponCode && (
              <button
                type="button"
                onClick={() => handleBannerClick(single)}
                className="mt-1.5 w-full min-h-11 flex items-center justify-center gap-1.5 rounded-xl bg-white border border-[#FCE8C3] text-[#1F1B16] text-xs sm:text-sm font-bold px-3 py-2 shadow-2xs active:scale-[0.98] transition-all cursor-pointer"
              >
                <Tag className="w-4 h-4 text-[#E3A008] shrink-0" aria-hidden="true" />
                <span className="truncate">
                  Cupom <strong className="text-[#C1440E] font-black">{couponCode}</strong>
                  <span className="text-[#717171] font-medium"> · Toque para aplicar</span>
                </span>
              </button>
            )}
          </div>
        </section>
      </>
    )
  }

  return (
    <>
      <section
        aria-label="Campanhas e Banners Promocionais"
        className="w-full bg-[#F7F5F0] py-2 sm:py-3 select-none overflow-hidden"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onTouchStart={() => setIsPaused(true)}
        onTouchEnd={() => setIsPaused(false)}
      >
        <div className="relative w-full max-w-5xl mx-auto group">
          {/* Viewport do Embla Carousel com Espiada Lateral Bilateral */}
          <div className="w-full overflow-hidden" ref={emblaRef}>
            <div className="flex -ml-3 sm:-ml-4">
              {validBanners.map((banner, idx) => {
                const isActive = idx === selectedIndex
                const couponCode = banner.coupon?.code
                const badgeText = banner.coupon?.badge_label

                return (
                  <div
                    key={banner.id}
                    className="min-w-0 shrink-0 grow-0 pl-3 sm:pl-4 basis-[88%] sm:basis-[82%] md:basis-[76%] lg:basis-[70%] max-w-[760px]"
                  >
                    <div
                      onClick={() => handleBannerClick(banner)}
                      className={`relative w-full transition-all duration-300 rounded-2xl sm:rounded-3xl overflow-hidden shadow-sm bg-stone-200/50 transition-all duration-300 ${
                        isActive ? "opacity-100 scale-100" : "opacity-80 scale-[0.98]"
                      } ${couponCode ? "cursor-pointer active:scale-[0.97]" : ""}`}
                    >
                      <img
                        src={banner.image_url}
                        alt={banner.title || "Banner promocional"}
                        className="w-full h-full object-cover object-center select-none pointer-events-none"
                        loading={idx === 0 ? "eager" : "lazy"}
                        onError={() => setImgErrorMap((prev) => ({ ...prev, [banner.id]: true }))}
                      />

                      {/* Badge / Selo Promocional */}
                      {badgeText && (
                        <div className="absolute top-2.5 left-2.5 sm:top-3.5 sm:left-3.5 z-20 bg-[#C1440E] text-white text-[10px] sm:text-xs font-black uppercase tracking-wider px-2.5 py-1 rounded-lg shadow-md">
                          {badgeText}
                        </div>
                      )}

                    </div>
                    {couponCode && (
                      <button
                        type="button"
                        onClick={() => handleBannerClick(banner)}
                        className="mt-1.5 w-full min-h-11 flex items-center justify-center gap-1.5 rounded-xl bg-white border border-[#FCE8C3] text-[#1F1B16] text-xs sm:text-sm font-bold px-3 py-2 shadow-2xs active:scale-[0.98] transition-all cursor-pointer"
                      >
                        <Tag className="w-4 h-4 text-[#E3A008] shrink-0" aria-hidden="true" />
                        <span className="truncate">
                          Cupom <strong className="text-[#C1440E] font-black">{couponCode}</strong>
                          <span className="text-[#717171] font-medium"> · Toque para aplicar</span>
                        </span>
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          {/* Botões de Navegação Lateral (Desktop) */}
          <button
            onClick={(e) => {
              e.stopPropagation()
              handlePrev()
            }}
            className="hidden md:flex absolute left-4 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/95 border border-stone-200 text-stone-800 items-center justify-center shadow-md opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white active:scale-95 cursor-pointer z-30"
            aria-label="Banner anterior"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <button
            onClick={(e) => {
              e.stopPropagation()
              handleNext()
            }}
            className="hidden md:flex absolute right-4 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/95 border border-stone-200 text-stone-800 items-center justify-center shadow-md opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white active:scale-95 cursor-pointer z-30"
            aria-label="Próximo banner"
          >
            <ChevronRight className="w-5 h-5" />
          </button>

          {/* Paginação por Pontos Sincronizada */}
          <div className="flex justify-center items-center gap-1.5 mt-2.5">
            {validBanners.map((_, idx) => (
              <button
                key={idx}
                onClick={() => scrollTo(idx)}
                className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                  idx === selectedIndex ? "w-5 bg-[#E3A008]" : "w-1.5 bg-stone-300 hover:bg-stone-400"
                }`}
                aria-label={`Ir para banner ${idx + 1}`}
                aria-current={idx === selectedIndex ? "true" : undefined}
              />
            ))}
          </div>
        </div>
      </section>
    </>
  )
}
