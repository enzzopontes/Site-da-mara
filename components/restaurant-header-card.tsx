"use client"

import { useState, useEffect, type ReactNode } from "react"
import Link from "next/link"
import * as DialogPrimitive from "@radix-ui/react-dialog"
import {
  Star,
  Clock,
  MapPin,
  Bike,
  Sparkles,
  ChevronRight,
  X,
  CookingPot,
  MessageSquare,
  Loader2,
} from "lucide-react"
import { storeStatusManager, type StoreStatus } from "@/lib/store-status-manager"
import {
  buildLoyaltySegments,
  formatMoneyBR,
  formatRating,
  formatReviewsCount,
  formatStoreHoursHint,
} from "@/lib/b-home"
import { useLoyalty } from "@/hooks/use-loyalty"
import { useAuth } from "@/lib/auth-context"
import { useCart } from "@/lib/cart-context"
import { loyaltyManager } from "@/lib/loyalty-manager"
import { triggerPixConfettiCannons } from "@/lib/pix-confetti"
import { appToast } from "@/lib/app-toast"
import { ResponsiveBranch } from "@/components/responsive-branch"

export interface CustomerReview {
  id: string
  customer_name: string
  rating: number
  comment: string | null
  created_at: string
}

interface RestaurantHeaderCardProps {
  isOpen?: boolean
  waitTimeMin?: number
  waitTimeMax?: number
  isDeliveryFeeEnabled?: boolean
  deliveryFee?: number
  totalOrders?: number
  onOpenReviews?: () => void
  /** "b" = redesign B (mobile < 1024px): números da loja + children + cartela. */
  /** "responsive" = instância única: B (< 1024px) e card padrão (>= 1024px) alternados por CSS,
   *  para não duplicar o fetch de avaliações nem o useLoyalty. */
  variant?: "default" | "b" | "responsive"
  /** store_status real, usado na dica de horário do redesign B. */
  storeStatus?: StoreStatus | null
  /** Conteúdo entre os números e a cartela (categorias, banners) no redesign B. */
  children?: ReactNode
  /** Redesign B desktop (>= 1024px): recebe os números da loja e a cartela já prontos
   *  (mesmos dados, modais e resgate) e devolve o layout no lugar do card padrão. */
  renderDesktopB?: (parts: { stats: ReactNode; loyalty: ReactNode }) => ReactNode
}

export function RestaurantHeaderCard({
  isOpen = true,
  waitTimeMin = 30,
  waitTimeMax = 45,
  isDeliveryFeeEnabled = false,
  deliveryFee = 0,
  totalOrders = 0,
  onOpenReviews,
  variant = "default",
  storeStatus = null,
  children,
  renderDesktopB,
}: RestaurantHeaderCardProps) {
  const { user, openAuthModal, loading: authLoading } = useAuth()
  const cart = useCart()
  const {
    ordersCount,
    targetOrders,
    remainingOrders,
    hasRewardAvailable,
    isRedeeming: isHookRedeeming,
  } = useLoyalty()

  const [showReviewsModal, setShowReviewsModal] = useState(false)
  const [showRewardModal, setShowRewardModal] = useState(false)
  const [isRedeemingReward, setIsRedeemingReward] = useState(false)
  const isRedeeming = isRedeemingReward || isHookRedeeming

  const handleOpenRewardModal = () => {
    if (!user?.id) {
      appToast.info(
        "Faça login para resgatar",
        "Entre na sua conta para resgatar sua batata grátis do Programa de Fidelidade."
      )
      openAuthModal()
      return
    }
    setShowRewardModal(true)
  }

  const handleRedeemReward = async () => {
    if (!user?.id) {
      setShowRewardModal(false)
      appToast.info(
        "Faça login para resgatar",
        "Entre na sua conta para resgatar sua batata grátis do Programa de Fidelidade."
      )
      openAuthModal()
      return
    }

    setIsRedeemingReward(true)
    try {
      const { couponCode } = await loyaltyManager.redeemReward(user.id)

      triggerPixConfettiCannons()

      if (cart?.setCoupon) {
        cart.setCoupon({
          code: couponCode,
          title: "Batata Grátis Fidelidade 🥔",
          description: "100% de desconto na sua batata pelo Programa de Fidelidade!",
          discount: 100,
          discountValue: 100,
          discount_value: 100,
          type: "percentage",
          discountType: "percentage",
          discount_type: "percentage",
          minOrderValue: 0,
          min_order_value: 0,
          restrictedCategories: ["batata"],
          restricted_categories: ["batata"],
          badgeLabel: "100% OFF",
        })
      }

      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(couponCode).catch(() => {})
      }

      appToast.success(
        "🎉 Batata Grátis Resgatada!",
        `Cupom ${couponCode} aplicado na sua sacola e copiado. Escolha sua batata favorita!`
      )
      setShowRewardModal(false)
    } catch (err: any) {
      console.error("[RestaurantHeaderCard] Erro no resgate:", err)
      appToast.error(
        "Erro no resgate",
        "Não foi possível resgatar sua batata grátis. Tente novamente."
      )
    } finally {
      setIsRedeemingReward(false)
    }
  }

  // Dados reais sincronizados com o Supabase
  const [realOrdersCount, setRealOrdersCount] = useState<number>(totalOrders)
  const [realRating, setRealRating] = useState<number | null>(null)
  const [realReviewsCount, setRealReviewsCount] = useState<number>(0)
  const [reviewsList, setReviewsList] = useState<CustomerReview[]>([])
  const [isLoadingReviews, setIsLoadingReviews] = useState<boolean>(false)
  const [reviewsError, setReviewsError] = useState<boolean>(false)

  // Busca dados reais de pedidos e avaliações do Supabase
  useEffect(() => {
    let mounted = true
    const loadRealStats = async () => {
      try {
        const res = await fetch("/api/feedbacks/public")
        if (!res.ok) return
        const data = await res.json()
        if (mounted && data?.success) {
          if (typeof data.totalOrders === "number") {
            setRealOrdersCount(Math.max(totalOrders, data.totalOrders))
          }
          const reviewsCount = typeof data.totalReviews === "number" ? data.totalReviews : 0
          if (typeof data.totalReviews === "number") {
            setRealReviewsCount(reviewsCount)
          }
          if (reviewsCount > 0 && typeof data.averageRating === "number") {
            setRealRating(data.averageRating)
          } else if (typeof data.totalReviews === "number" && reviewsCount === 0) {
            setRealRating(null)
          }
          if (Array.isArray(data.reviews)) {
            setReviewsList(data.reviews)
          }
        }
      } catch (err) {
        console.warn("Erro ao buscar métricas reais do restaurante:", err)
      }
    }

    loadRealStats()
    return () => {
      mounted = false
    }
  }, [totalOrders])

  const fetchPublicReviews = async () => {
    setIsLoadingReviews(true)
    setReviewsError(false)
    try {
      const res = await fetch("/api/feedbacks/public")
      if (!res.ok) throw new Error("reviews_fetch_failed")
      const data = await res.json()
      if (!data?.success || !Array.isArray(data.reviews)) {
        throw new Error("reviews_fetch_failed")
      }
      setReviewsList(data.reviews)
      const reviewsCount = typeof data.totalReviews === "number" ? data.totalReviews : 0
      if (typeof data.totalReviews === "number") setRealReviewsCount(reviewsCount)
      if (reviewsCount > 0 && typeof data.averageRating === "number") {
        setRealRating(data.averageRating)
      } else if (typeof data.totalReviews === "number" && reviewsCount === 0) {
        setRealRating(null)
      }
    } catch (err) {
      console.error("[RestaurantHeaderCard] Erro ao carregar avaliações:", err)
      setReviewsError(true)
    } finally {
      setIsLoadingReviews(false)
    }
  }

  // Abre modal e garante lista atualizada
  const handleOpenReviewsModal = async () => {
    if (onOpenReviews) {
      onOpenReviews()
      return
    }
    setShowReviewsModal(true)
    if (reviewsList.length === 0) {
      await fetchPublicReviews()
    }
  }

  const validReviews = reviewsList.filter((review) => {
    const rating = Number(review.rating)
    return !Number.isNaN(rating) && rating >= 1 && rating <= 5
  })
  const recommendedPercent =
    realReviewsCount > 0 && realRating !== null && validReviews.length > 0
      ? Math.round(
          (validReviews.filter((review) => Number(review.rating) >= 4).length / validReviews.length) *
            100
        )
      : null

  const showRating = realReviewsCount >= 5 && realRating !== null

  const progressPercent = Math.min(100, Math.max(0, (ordersCount / targetOrders) * 100))

  // ── Redesign B ──
  const ratingLabel = showRating ? formatRating(realRating) : null
  const scheduledOpen = storeStatus ? storeStatusManager.shouldBeOpenBySchedule(storeStatus) : undefined
  const hoursHint = formatStoreHoursHint(storeStatus, isOpen, scheduledOpen)
  const deliveryValue = isDeliveryFeeEnabled && deliveryFee > 0 ? formatMoneyBR(deliveryFee) : "Grátis"
  const loyaltySegments = buildLoyaltySegments(ordersCount, targetOrders)

  const bMarkup = (
    <div className="font-b-body">
      {/* NÚMEROS DA LOJA: status, nota, tempo e entrega (tudo real) */}
      <div className="flex items-start justify-between gap-2 px-5 pt-3.5">
        <div
          className="min-w-0 shrink"
          aria-label={`Loja ${isOpen ? "aberta" : "fechada"}${hoursHint ? `, ${hoursHint}` : ""}`}
          role="group"
        >
          <p
            className={`font-b-display text-xl leading-6 tracking-[-0.2px] truncate ${
              isOpen ? "text-b-green" : "text-b-red"
            }`}
          >
            {isOpen ? "Aberto" : "Fechado"}
          </p>
          {hoursHint && (
            <p className="mt-0.5 text-[11px] leading-[14px] font-semibold text-b-ink-muted truncate">{hoursHint}</p>
          )}
        </div>

        {ratingLabel && (
          <button
            type="button"
            onClick={handleOpenReviewsModal}
            aria-label={`Nota ${ratingLabel}, ${formatReviewsCount(realReviewsCount)}. Ver avaliações`}
            className="min-w-0 shrink text-left active:opacity-60 transition-opacity cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-b-red rounded"
          >
            <span className="flex items-center gap-[3px]">
              <span className="font-b-display text-xl leading-6 tracking-[-0.2px] text-b-ink">{ratingLabel}</span>
              <Star className="w-[15px] h-[15px] fill-b-ink text-b-ink" aria-hidden="true" />
            </span>
            <span className="mt-0.5 block text-[11px] leading-[14px] font-semibold text-b-ink-muted underline truncate">
              {formatReviewsCount(realReviewsCount)}
            </span>
          </button>
        )}
        {!ratingLabel && (
          /* Sem amostra mínima para a nota: mantém o acesso às avaliações (como no main) */
          <button
            type="button"
            onClick={handleOpenReviewsModal}
            className="min-w-0 shrink-0 text-left active:opacity-60 transition-opacity cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-b-red rounded"
          >
            <span className="block font-b-display text-xl leading-6 text-b-ink" aria-hidden="true">★</span>
            <span className="mt-0.5 block text-[11px] leading-[14px] font-semibold text-b-ink-muted underline">
              Ver avaliações
            </span>
          </button>
        )}

        <div
          className="min-w-0 shrink"
          role="group"
          aria-label={`Tempo de preparo de ${waitTimeMin} a ${waitTimeMax} minutos`}
        >
          <p className="font-b-display text-xl leading-6 tracking-[-0.2px] text-b-ink truncate">
            {`${waitTimeMin}–${waitTimeMax}`}
          </p>
          <p className="mt-0.5 text-[11px] leading-[14px] font-semibold text-b-ink-muted truncate">minutos</p>
        </div>

        <div className="min-w-0 shrink" role="group" aria-label={`Entrega ${deliveryValue}`}>
          <p className="font-b-display text-xl leading-6 tracking-[-0.2px] text-b-ink truncate">{deliveryValue}</p>
          <p className="mt-0.5 text-[11px] leading-[14px] font-semibold text-b-ink-muted truncate">entrega</p>
        </div>
      </div>

      {/* Conteúdo da Início entre os números e a cartela (categorias, banners) */}
      {children}

      {/* CARTELA DE FIDELIDADE */}
      <div className="px-5 pt-6">
        {authLoading ? (
          <div className="h-[76px] rounded-[20px] skeleton-shimmer" aria-hidden="true" />
        ) : (
          <div
            className={`flex items-center gap-3 rounded-[20px] p-3.5 shadow-b-card ${
              user?.id && hasRewardAvailable ? "bg-[#FFF1C2] border border-b-yellow" : "bg-white"
            }`}
          >
            <img
              src="/assets/icones3d/icone batata.png"
              alt=""
              aria-hidden="true"
              width={48}
              height={48}
              className="w-12 h-12 shrink-0 object-contain scale-[1.35]"
            />
            <div className="flex-1 min-w-0 flex flex-col gap-2">
              {!user?.id ? (
                /* VISITANTE: convite em vez de 0/10 */
                <>
                  <p className="text-xs leading-4 font-semibold text-b-ink-secondary">
                    Ganhe <span className="font-extrabold text-b-red">1 Batata Grátis</span> a cada 10 pedidos.
                  </p>
                  <Link
                    href="/login"
                    className="b-press self-start inline-flex items-center min-h-9 px-3.5 rounded-full bg-b-red text-white text-[13px] leading-4 font-black"
                  >
                    Entrar e participar
                  </Link>
                </>
              ) : hasRewardAvailable ? (
                <>
                  <p className="text-xs leading-4 font-bold text-b-ink-secondary">
                    Parabéns! Você completou <strong className="font-black text-b-ink">10 pedidos</strong> e ganhou{" "}
                    <strong className="font-black text-b-red">1 Batata Grátis!</strong>
                  </p>
                  <button
                    type="button"
                    onClick={handleOpenRewardModal}
                    disabled={isRedeeming}
                    className="b-press self-start inline-flex items-center gap-1.5 min-h-9 px-3.5 rounded-full bg-b-red text-white text-[13px] leading-4 font-black disabled:opacity-75 cursor-pointer"
                  >
                    {isRedeeming ? (
                      <Loader2 className="w-[15px] h-[15px] animate-spin" aria-hidden="true" />
                    ) : (
                      <img src="/assets/icones3d/icone batata.png" alt="" aria-hidden="true" width={20} height={20} className="w-5 h-5 shrink-0 object-contain scale-[1.3]" />
                    )}
                    Resgatar Batata Grátis
                  </button>
                </>
              ) : (
                <>
                  <div className="flex items-center gap-2.5">
                    <div
                      className="flex-1 flex gap-1"
                      role="progressbar"
                      aria-label={`${ordersCount} de ${targetOrders} pedidos`}
                      aria-valuenow={ordersCount}
                      aria-valuemin={0}
                      aria-valuemax={targetOrders}
                    >
                      {loyaltySegments.map((on, i) => (
                        <span key={i} className={`flex-1 h-2 rounded ${on ? "bg-b-yellow" : "bg-b-cream-dark"}`} />
                      ))}
                    </div>
                    <span className="text-[13px] leading-4 font-black text-b-red tabular-nums">
                      {ordersCount}/{targetOrders}
                    </span>
                  </div>
                  <p className="text-xs leading-4 font-semibold text-b-ink-secondary">
                    Faltam{" "}
                    <span className="font-extrabold text-b-ink">
                      {remainingOrders} {remainingOrders === 1 ? "pedido" : "pedidos"}
                    </span>{" "}
                    para você ganhar <span className="font-extrabold text-b-red">1 Batata Grátis!</span>
                  </p>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )

  // ── Redesign B desktop (>= 1024px), fiel ao Figma "Desktop · Início" ──
  const desktopStatValue = "font-b-display text-[30px] leading-[38px] tracking-[-0.3px]"
  const desktopStatLabel = "text-sm leading-[19px] font-bold text-b-ink-secondary"
  const desktopStats = (
    <div className="flex flex-wrap items-start gap-x-10 gap-y-4 pt-5 font-b-body">
      <div role="group" aria-label={`Loja ${isOpen ? "aberta" : "fechada"}${hoursHint ? `, ${hoursHint}` : ""}`} className="flex flex-col gap-0.5">
        <p className={`${desktopStatValue} ${isOpen ? "text-b-green" : "text-b-red"}`}>{isOpen ? "Aberto" : "Fechado"}</p>
        {hoursHint && <p className={desktopStatLabel}>{hoursHint}</p>}
      </div>
      {ratingLabel ? (
        <button
          type="button"
          onClick={handleOpenReviewsModal}
          aria-label={`Nota ${ratingLabel}, ${formatReviewsCount(realReviewsCount)}. Ver avaliações`}
          className="flex flex-col gap-0.5 rounded-[8px] text-left cursor-pointer transition-opacity hover:opacity-75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-b-red focus-visible:ring-offset-4 focus-visible:ring-offset-b-cream"
        >
          <span className={`${desktopStatValue} text-b-ink`}>{ratingLabel} ★</span>
          <span className={`${desktopStatLabel} underline underline-offset-2`}>{formatReviewsCount(realReviewsCount)}</span>
        </button>
      ) : (
        /* Sem amostra mínima para a nota: mantém o acesso às avaliações (como no HEAD) */
        <button
          type="button"
          onClick={handleOpenReviewsModal}
          className="flex flex-col gap-0.5 rounded-[8px] text-left cursor-pointer transition-opacity hover:opacity-75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-b-red focus-visible:ring-offset-4 focus-visible:ring-offset-b-cream"
        >
          <span className={`${desktopStatValue} text-b-ink`} aria-hidden="true">★</span>
          <span className={`${desktopStatLabel} underline underline-offset-2`}>Ver avaliações</span>
        </button>
      )}
      <div role="group" aria-label={`Tempo de preparo de ${waitTimeMin} a ${waitTimeMax} minutos`} className="flex flex-col gap-0.5">
        <p className={`${desktopStatValue} text-b-ink`}>{`${waitTimeMin}–${waitTimeMax}`}</p>
        <p className={desktopStatLabel}>minutos</p>
      </div>
      <div role="group" aria-label={`Entrega ${deliveryValue}`} className="flex flex-col gap-0.5">
        <p className={`${desktopStatValue} text-b-ink`}>{deliveryValue}</p>
        <p className={desktopStatLabel}>entrega</p>
      </div>
    </div>
  )
  const desktopLoyalty = authLoading ? (
    <div className="h-full min-h-[200px] w-full rounded-[32px] skeleton-shimmer" aria-hidden="true" />
  ) : (
    <section
      aria-label="Programa de Fidelidade"
      className={`flex h-full w-full flex-col justify-center gap-4 rounded-[32px] p-7 font-b-body shadow-[0_6px_9px_rgb(36_18_10/0.09)] ${
        user?.id && hasRewardAvailable ? "bg-[#FFF1C2] border border-b-yellow" : "bg-white"
      }`}
    >
      <div className="flex items-center gap-3.5">
        <img
          src="/assets/icones3d/icone batata.png"
          alt=""
          aria-hidden="true"
          width={56}
          height={56}
          className="h-14 w-14 shrink-0 object-contain scale-[1.2]"
        />
        <div className="min-w-0 flex-1">
          <h2 className="font-b-display text-2xl leading-[30px] text-b-ink">Programa de Fidelidade</h2>
          <p className="text-[13px] leading-[18px] font-bold text-b-ink-secondary">Batata Top</p>
        </div>
        {user?.id && !hasRewardAvailable && (
          <span className="shrink-0 text-[15px] leading-5 font-black text-b-red tabular-nums">
            {ordersCount}/{targetOrders}
          </span>
        )}
      </div>
      {!user?.id ? (
        <>
          <p className="text-[15px] leading-5 font-bold text-b-ink-secondary">
            Ganhe <span className="font-black text-b-red">1 Batata Grátis</span> a cada 10 pedidos.
          </p>
          <Link
            href="/login"
            className="inline-flex min-h-10 items-center self-start rounded-full bg-b-red px-5 text-sm leading-[18px] font-black text-white transition-transform hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-b-red focus-visible:ring-offset-2 motion-reduce:transition-none"
          >
            Entrar e participar
          </Link>
        </>
      ) : hasRewardAvailable ? (
        <>
          <p className="text-[15px] leading-5 font-bold text-b-ink-secondary">
            Parabéns! Você completou <strong className="font-black text-b-ink">10 pedidos</strong> e ganhou{" "}
            <strong className="font-black text-b-red">1 Batata Grátis!</strong>
          </p>
          <button
            type="button"
            onClick={handleOpenRewardModal}
            disabled={isRedeeming}
            className="inline-flex min-h-10 items-center gap-1.5 self-start rounded-full bg-b-red px-5 text-sm leading-[18px] font-black text-white disabled:opacity-75 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-b-red focus-visible:ring-offset-2"
          >
            {isRedeeming ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <img src="/assets/icones3d/icone batata.png" alt="" aria-hidden="true" width={20} height={20} className="w-5 h-5 shrink-0 object-contain scale-[1.3]" />
            )}
            Resgatar Batata Grátis
          </button>
        </>
      ) : (
        <>
          <div
            className="flex gap-1.5"
            role="progressbar"
            aria-label={`${ordersCount} de ${targetOrders} pedidos`}
            aria-valuenow={ordersCount}
            aria-valuemin={0}
            aria-valuemax={targetOrders}
          >
            {loyaltySegments.map((on, i) => (
              <span key={i} className={`h-3 flex-1 rounded-[6px] ${on ? "bg-b-yellow" : "bg-(--b-border)"}`} />
            ))}
          </div>
          <p className="text-[15px] leading-5 font-bold text-b-ink-secondary">
            Faltam{" "}
            <span className="font-black text-b-ink">
              {remainingOrders} {remainingOrders === 1 ? "pedido" : "pedidos"}
            </span>{" "}
            para você ganhar <span className="font-black text-b-red">1 Batata Grátis!</span>
          </p>
        </>
      )}
    </section>
  )

  return (
    <>
      {/* Com renderDesktopB só o ramo do breakpoint atual fica montado após a hidratação (sem textos duplicados no DOM). */}
      {variant === "responsive" && !renderDesktopB && <div className="lg:hidden">{bMarkup}</div>}
      {variant === "responsive" && renderDesktopB ? (
        <ResponsiveBranch
          mobile={<div className="lg:hidden">{bMarkup}</div>}
          desktop={<div className="max-lg:hidden">{renderDesktopB({ stats: desktopStats, loyalty: desktopLoyalty })}</div>}
        />
      ) : variant === "b" ? bMarkup : (
      /* CARD FLUTUANTE BRANCO ESTILO IFOOD */
      <div className={`${variant === "responsive" ? "max-lg:hidden " : ""}relative -mt-4 sm:-mt-12 md:-mt-16 bg-white rounded-2xl sm:rounded-3xl p-3 sm:p-5 md:p-6 shadow-md border border-[#ECE7E0] mb-3 sm:mb-6 z-10 w-full transition-all`}>
        
        {/* PARTE SUPERIOR */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 sm:gap-4">
          
          {/* IDENTIDADE E METADADOS */}
          <div className="flex items-start sm:items-center gap-3 sm:gap-5 min-w-0 w-full">
            
            {/* Logo Circular Oficial - Aumentada e sem anel/borda externa */}
            <div className="relative shrink-0">
              <div className="w-18 h-18 sm:w-24 sm:h-24 md:w-26 md:h-26 rounded-full overflow-hidden shadow-md flex items-center justify-center">
                <img
                  src="/brand/logo.png"
                  alt="Batata Top Logo"
                  className="w-full h-full object-cover rounded-full"
                />
              </div>
            </div>

            {/* Informações Principais */}
            <div className="flex-1 min-w-0">
              {/* Linha 1: Nome + Avaliação com Pedidos Feitos Reais + Super Restaurante / Status */}
              <div className="flex items-start justify-between gap-2 mb-1">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                    <h1 className="text-lg sm:text-2xl font-black text-[#1F1B16] tracking-tight truncate">
                      Batata Top
                    </h1>

                    {/* Nota só com amostra mínima (>= 5 avaliações reais); pedidos separados */}
                    {showRating && realRating !== null && (
                      <div className="inline-flex items-center gap-1 text-xs sm:text-sm shrink-0">
                        <Star className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-[#FCBB00] text-[#FCBB00]" aria-hidden="true" />
                        <span className="font-bold text-[#1F1B16]">{realRating.toFixed(1)}</span>
                        <span className="text-[#717171] font-normal text-xs sm:text-sm">
                          ({realReviewsCount} avaliações)
                        </span>
                      </div>
                    )}
                    {realOrdersCount > 0 && (
                      <span className="text-[#717171] font-normal text-xs sm:text-sm shrink-0">
                        {showRating ? "· " : ""}
                        {realOrdersCount} {realOrdersCount === 1 ? "pedido" : "pedidos"}
                      </span>
                    )}
                  </div>

                  {/* Linha 2: Categorias */}
                  <p className="text-xs sm:text-sm text-[#717171] font-medium mt-0.5 line-clamp-3 text-balance leading-snug">
                    {/* Separadores via CSS: o texto contínuo fica só no topo B (< 1024px), sem duplicar no DOM. */}
                    {["Batatas", "Massas", "Omeletes", "Saladas", "Bebidas"].map((categoria, i) => (
                      <span key={categoria} className={i > 0 ? "before:content-['_•_']" : undefined}>
                        {categoria}
                      </span>
                    ))}
                  </p>
                </div>

                {/* Coluna Direita: Selo Super Restaurante */}
                <div className="flex flex-col items-end justify-center shrink-0">
                  <span className="inline-flex items-center gap-1 bg-[#FEF8EC] text-[#8A6100] border border-[#FCE8C3] text-[10px] sm:text-xs font-bold px-2 sm:px-2.5 py-0.5 rounded-full shrink-0 shadow-2xs">
                    <Sparkles className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-[#E3A008]" />
                    <span>Super Restaurante</span>
                  </span>
                </div>
              </div>

              {/* Linha 3: Chips Informativos - Quebra limpa no mobile sem corte lateral */}
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 py-0.5 mt-1.5 text-xs text-[#525252] w-full">
                {/* Tempo de Preparo */}
                <div className="inline-flex items-center gap-1 bg-[#F9F7F2] px-2.5 py-0.5 sm:py-1 rounded-full text-[11px] sm:text-xs font-semibold text-[#1F1B16] border border-[#EFECE6] shrink-0">
                  <Clock className="w-3.5 h-3.5 text-[#E3A008]" />
                  <span>{waitTimeMin}-{waitTimeMax} min</span>
                </div>

                {/* Taxa de Entrega */}
                <div className="inline-flex items-center gap-1 bg-[#F9F7F2] px-2.5 py-0.5 sm:py-1 rounded-full text-[11px] sm:text-xs font-bold border border-[#EFECE6] shrink-0">
                  <Bike className="w-3.5 h-3.5 text-[#27AE60]" />
                  {isDeliveryFeeEnabled && deliveryFee > 0 ? (
                    <span className="text-[#1F1B16]">Entrega R$ {deliveryFee.toFixed(2).replace(".", ",")}</span>
                  ) : (
                    <span className="text-[#27AE60]">Entrega Grátis</span>
                  )}
                </div>

                {/* Tag Preparo Artesanal */}
                <div className="inline-flex items-center gap-1 bg-[#F9F7F2] px-2.5 py-0.5 sm:py-1 rounded-full text-[11px] sm:text-xs font-semibold text-[#1F1B16] border border-[#EFECE6] shrink-0">
                  <CookingPot className="w-3.5 h-3.5 text-[#E3A008]" />
                  <span>Preparo Artesanal</span>
                </div>

                {/* Localização */}
                <div className="inline-flex items-center gap-1 bg-[#F9F7F2] px-2.5 py-0.5 sm:py-1 rounded-full text-[11px] sm:text-xs font-medium text-[#717171] border border-[#EFECE6] shrink-0">
                  <MapPin className="w-3.5 h-3.5 text-[#C1440E]" />
                  <span>Iacanga - SP</span>
                </div>
              </div>
            </div>
          </div>

          {/* BOTÕES DE AÇÃO */}
          <div className="flex sm:flex-col sm:items-end justify-end gap-2 shrink-0 pt-1.5 sm:pt-0 border-t sm:border-t-0 border-[#F0EDE6] w-full sm:w-auto">
            {/* Botão Primário Âmbar/Laranja Quente */}
            <Link
              href="/cardapio"
              className="flex-1 sm:flex-none w-full sm:w-auto h-9 sm:h-11 bg-[#E3A008] hover:bg-[#C1440E] text-white font-bold text-xs sm:text-sm px-4 sm:px-5 rounded-xl shadow-xs hover:shadow-md active:scale-95 transition-all flex items-center justify-center gap-1.5"
            >
              <span>Fazer pedido</span>
              <ChevronRight className="w-4 h-4 stroke-[2.5]" />
            </Link>

            {/* Botão Secundário Outline/Ghost */}
            <button
              type="button"
              onClick={handleOpenReviewsModal}
              className="flex-1 sm:flex-none w-full sm:w-auto h-9 sm:h-10 bg-white hover:bg-neutral-50 text-[#525252] hover:text-[#1F1B16] font-semibold text-xs rounded-xl border border-neutral-200 hover:border-neutral-300 px-3 sm:px-4 transition-all flex items-center justify-center gap-1.5 shadow-2xs"
            >
              <Star className="w-3.5 h-3.5 text-[#FCBB00] fill-[#FCBB00]" />
              <span>Ver avaliações</span>
            </button>
          </div>
        </div>

        {/* BARRA DE FIDELIDADE INTEGRADA NO RODAPÉ DO CARD */}
        <div className="mt-2.5 sm:mt-4 pt-2.5 sm:pt-3.5 border-t border-[#F0EDE6] transition-all">
          {authLoading ? (
            /* Auth carregando: reserva a altura e evita piscar */
            <div className="h-9 rounded-xl bg-[#F3EFE8] animate-pulse" aria-hidden="true" />
          ) : !user?.id ? (
            /* VISITANTE: convite em vez de 0/10 */
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs sm:text-[13px]">
              <p className="text-neutral-700 font-medium leading-snug">
                Ganhe <span className="font-bold text-[#C1440E]">1 Batata Grátis</span> a cada 10 pedidos.
              </p>
              <Link
                href="/login"
                className="min-h-11 sm:min-h-0 inline-flex items-center justify-center rounded-xl border border-[#FCE8C3] bg-[#FEF8EC] px-4 py-2 font-bold text-[#8A6100] hover:bg-[#FCE8C3] active:scale-95 transition-all"
              >
                Entrar e participar
              </Link>
            </div>
          ) : hasRewardAvailable ? (
            /* ESTADO 10/10 RECOMPENSA (IMAGEM 2) */
            <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5 bg-gradient-to-r from-[#FEF8EC] via-[#FFF3D6] to-[#FEF8EC] p-2.5 sm:px-4 sm:py-2.5 rounded-xl border border-[#FCE8C3] shadow-xs">
              <div className="flex items-center gap-2 text-center sm:text-left">
                <span className="text-xl sm:text-2xl animate-bounce">🎉</span>
                <p className="text-xs sm:text-sm text-[#1F1B16] font-medium leading-tight">
                  Parabéns! Você completou <strong className="font-black text-[#1F1B16]">10 pedidos</strong> e ganhou{" "}
                  <strong className="font-black text-[#C1440E]">1 Batata Grátis!</strong> 🎉
                </p>
              </div>

              <button
                type="button"
                onClick={handleOpenRewardModal}
                disabled={isRedeeming}
                className="w-full sm:w-auto shrink-0 bg-gradient-to-r from-[#C1440E] to-[#E3A008] hover:from-[#A83709] hover:to-[#C98A00] text-white font-bold text-xs sm:text-sm px-4 py-2 sm:py-2.5 rounded-xl shadow-md hover:shadow-lg active:scale-95 transition-all flex items-center justify-center gap-2 animate-pulse"
              >
                <span>Resgatar Batata Grátis</span>
                <span className="text-base">🥔</span>
              </button>
            </div>
          ) : (
            /* ESTADO NORMAL: PROGRESSO DE PEDIDOS */
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 w-full text-xs">
              {/* Texto de Motivação */}
              <div className="text-neutral-700 text-xs sm:text-[13px] font-medium leading-tight shrink-0">
                Faltam{" "}
                <span className="font-bold text-[#1F1B16]">
                  {remainingOrders} {remainingOrders === 1 ? "pedido" : "pedidos"}
                </span>{" "}
                para você ganhar{" "}
                <span className="font-bold text-[#C1440E]">1 Batata Grátis!</span>
              </div>

              {/* Barra que vai desde '1 Batata Grátis' até o outro lado ocupando todo o espaço */}
              <div className="flex-1 flex items-center gap-2.5 min-w-0 w-full">
                <div className="flex-1 h-2 bg-[#EAE7E1] rounded-full overflow-hidden p-0.5">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#C1440E] via-[#E3A008] to-[#27AE60] transition-all duration-700 ease-out"
                    style={{ width: `${progressPercent}%` }}
                    role="progressbar"
                    aria-valuenow={ordersCount}
                    aria-valuemin={0}
                    aria-valuemax={targetOrders}
                  />
                </div>

                {/* Indicador Numérico à Direita em tom dourado */}
                <span className="text-xs sm:text-sm font-black text-[#D97706] shrink-0 font-sans tabular-nums tracking-tight">
                  {ordersCount}/{targetOrders}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
      )}

      {/* MODAL DE RESGATE DA BATATA GRÁTIS */}
      {showRewardModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          {/* Redesign B (Figma 88:3544): cartão branco, selo amarelo, batata 3D e título Fraunces com folga */}
          <div className="relative flex w-full max-w-[380px] flex-col items-center gap-3.5 rounded-[28px] bg-white px-8 pt-8 pb-8 text-center font-b-body shadow-[0_12px_32px_rgb(43_26_15/0.18)]">
            <button
              type="button"
              onClick={() => setShowRewardModal(false)}
              aria-label="Fechar"
              className="absolute top-4 right-4 flex h-[34px] w-[34px] items-center justify-center rounded-full bg-b-cream text-b-ink transition-colors hover:bg-b-cream-dark cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-b-red"
            >
              <X className="w-4 h-4" strokeWidth={2.5} />
            </button>

            <span className="inline-flex items-center rounded-full bg-b-yellow px-[11px] py-[5px] text-[11.5px] leading-[normal] font-black text-b-ink">
              Fidelidade Batata Top 10/10
            </span>

            <img
              src="/assets/icones3d/icone batata.png"
              alt=""
              aria-hidden="true"
              width={96}
              height={96}
              className="h-24 w-24 shrink-0 object-contain"
            />

            <h3 className="w-full px-1 font-b-display text-[26px] leading-[32px] font-black text-b-ink text-balance">
              Você Ganhou 1 Batata Grátis!
            </h3>

            <span className="inline-flex items-center rounded-full bg-[#e3f3e8] px-[11px] py-[5px] text-[11.5px] leading-[normal] font-black text-[#1f9d55]">
              100% de desconto
            </span>

            <p className="w-full text-[13.5px] leading-[18px] font-semibold text-b-ink-secondary">
              Obrigado pela preferência! Disponibilizaremos um cupom de{" "}
              <strong className="font-black text-b-red">100% de desconto</strong> para usar no seu próximo
              pedido e seu ciclo de fidelidade reiniciará.
            </p>

            <button
              type="button"
              onClick={handleRedeemReward}
              disabled={isRedeeming}
              className="mt-0.5 flex w-full items-center justify-center gap-2 rounded-full bg-b-red px-6 py-[13px] text-sm font-extrabold text-white transition-all hover:bg-b-red-dark active:scale-95 disabled:opacity-75 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-b-red focus-visible:ring-offset-2"
            >
              {isRedeeming && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
              <span>{isRedeeming ? "Aplicando..." : "Confirmar e Resgatar Agora"}</span>
            </button>
          </div>
        </div>
      )}

      {/* MODAL DE AVALIAÇÕES DOS CLIENTES (COM DADOS REAIS DO SUPABASE) */}
      <DialogPrimitive.Root open={showReviewsModal} onOpenChange={setShowReviewsModal}>
        <DialogPrimitive.Portal>
        {/* z-[80]: acima da MobileNavbar (z-50) e da etiqueta da sacola (z-51) */}
        <DialogPrimitive.Overlay className="fixed inset-0 z-[80] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200 lg:bg-[rgba(36,18,10,0.5)]">
          <DialogPrimitive.Content aria-modal="true" className="bg-white rounded-3xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-neutral-200 relative max-h-[90vh] flex flex-col lg:max-w-[440px] lg:rounded-[28px] lg:border-0 lg:p-8 lg:font-b-body">
            <button
              type="button"
              aria-label="Fechar avaliações"
              onClick={() => setShowReviewsModal(false)}
              className="absolute top-4 right-4 text-neutral-500 hover:text-neutral-700 p-1 rounded-full hover:bg-neutral-100 transition-colors lg:top-6 lg:right-6 lg:p-2 lg:bg-b-cream lg:text-b-ink lg:hover:bg-b-cream-dark"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Cabeçalho do Modal */}
            <div className="flex items-center gap-3 mb-4 shrink-0">
              <div className="w-12 h-12 rounded-full bg-[#FEF8EC] border border-[#FCE8C3] flex items-center justify-center lg:hidden">
                <Star className="w-6 h-6 fill-[#FCBB00] text-[#FCBB00]" />
              </div>
              <div>
                <DialogPrimitive.Title className="text-lg font-black text-[#1F1B16] pr-8 lg:pr-12 lg:font-b-display lg:text-[28px] lg:leading-8 lg:text-b-ink">Avaliações dos Clientes</DialogPrimitive.Title>
                <DialogPrimitive.Description className="text-xs text-neutral-500 lg:mt-2 lg:text-b-ink-secondary lg:font-semibold">Batata Top • Sincronizado em tempo real</DialogPrimitive.Description>
              </div>
            </div>

            {/* Estatísticas Consolidadas */}
            {realReviewsCount > 0 && realRating !== null && (
              <div className="bg-[#FAF8F5] p-3.5 sm:p-4 rounded-2xl border border-[#ECE7E0] flex items-center justify-around mb-4 shrink-0 lg:justify-start lg:gap-3 lg:p-0 lg:bg-transparent lg:border-0 lg:rounded-none lg:[&>div.h-10]:hidden lg:[&>div.text-center]:flex-1 lg:[&>div.text-center]:rounded-[20px] lg:[&>div.text-center]:px-3 lg:[&>div.text-center]:py-4 lg:[&>div.text-center]:bg-b-cream lg:[&>div.text-center:first-child]:bg-b-yellow lg:[&>div:nth-child(5)]:bg-[#E3F4E8]">
                <div className="text-center">
                  <span className="text-2xl sm:text-3xl font-black text-[#1F1B16] lg:font-b-display lg:text-[32px] lg:text-b-ink">{realRating.toFixed(1)}</span>
                  <div className="flex items-center justify-center gap-0.5 my-1">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`w-3.5 h-3.5 ${
                          i < Math.round(realRating) ? "fill-[#FCBB00] text-[#FCBB00]" : "text-neutral-300"
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-[11px] text-neutral-600 lg:text-b-ink">Média geral</span>
                </div>
                <div className="h-10 w-px bg-neutral-200" />
                <div className="text-center">
                  <span className="text-2xl sm:text-3xl font-black text-[#1F1B16] lg:font-b-display lg:text-[32px] lg:text-b-ink">{realReviewsCount}</span>
                  <p className="text-[11px] text-neutral-600 mt-1 lg:text-b-ink-secondary">
                    {realReviewsCount === 1 ? "Avaliação" : "Avaliações"}
                  </p>
                </div>
                {recommendedPercent !== null && (
                  <>
                    <div className="h-10 w-px bg-neutral-200" />
                    <div className="text-center">
                      <span className="text-2xl sm:text-3xl font-black text-[#1F7A3C] lg:font-b-display lg:text-[32px] lg:text-b-green">
                        {recommendedPercent}%
                      </span>
                      <p className="text-[11px] text-neutral-600 mt-1 lg:text-b-ink-secondary">Recomendam</p>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Lista Real de Feedbacks dos Clientes */}
            <div className="space-y-2.5 overflow-y-auto pr-1 flex-1 text-xs lg:space-y-3 lg:text-[13px]">
              {isLoadingReviews ? (
                <div className="py-8 flex flex-col items-center justify-center gap-2 text-neutral-500">
                  <Loader2 className="w-6 h-6 animate-spin text-[#E3A008] lg:text-b-red" />
                  <span>Carregando avaliações...</span>
                </div>
              ) : reviewsError ? (
                <div className="py-8 px-4 text-center text-neutral-500 bg-neutral-50 rounded-2xl border border-dashed border-neutral-200 lg:bg-transparent lg:border-0 lg:text-b-ink-secondary">
                  <MessageSquare className="w-8 h-8 text-neutral-300 mx-auto mb-2 lg:box-content lg:p-4 lg:rounded-full lg:bg-[#FDE3E1] lg:text-b-red lg:mb-3" />
                  <p className="font-semibold text-neutral-700 lg:font-extrabold lg:text-[15px] lg:text-b-ink">Não foi possível carregar as avaliações</p>
                  <p className="text-[11px] text-neutral-500 mt-0.5 lg:text-b-ink-secondary">
                    Verifique sua conexão e tente novamente.
                  </p>
                  <button
                    type="button"
                    onClick={fetchPublicReviews}
                    className="mt-3 px-4 py-2 bg-[#E3A008] hover:opacity-95 text-[#1F1B16] font-bold text-xs rounded-xl transition-colors lg:mt-4 lg:min-h-11 lg:px-6 lg:rounded-full lg:bg-b-red lg:hover:bg-b-red-dark lg:text-white lg:text-sm lg:font-extrabold"
                  >
                    Tentar novamente
                  </button>
                </div>
              ) : reviewsList.length > 0 ? (
                reviewsList.map((review) => (
                  <div
                    key={review.id}
                    className="p-3 rounded-xl bg-neutral-50 border border-neutral-100 hover:border-neutral-200 transition-colors lg:p-4 lg:rounded-[18px] lg:bg-white lg:border-(--b-border)"
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="font-bold text-[#1F1B16] truncate max-w-[200px] lg:font-extrabold lg:text-b-ink">
                        {review.customer_name || "Cliente"}
                      </span>
                      <div className="flex gap-0.5">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            className={`w-3 h-3 lg:w-4 lg:h-4 ${
                              i < (review.rating || 5)
                                ? "fill-[#FCBB00] text-[#FCBB00]"
                                : "text-neutral-300"
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                    {review.comment ? (
                      <p className="text-neutral-600 leading-relaxed lg:text-b-ink-secondary">&ldquo;{review.comment}&rdquo;</p>
                    ) : (
                      <p className="text-neutral-500 italic lg:text-b-ink-secondary">Avaliou com {review.rating} estrelas</p>
                    )}
                    <span className="text-[10px] text-neutral-500 mt-1.5 block lg:text-b-ink-secondary">
                      {new Date(review.created_at).toLocaleDateString("pt-BR", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                  </div>
                ))
              ) : (
                <div className="py-8 text-center text-neutral-500 bg-neutral-50 rounded-2xl border border-dashed border-neutral-200 lg:bg-transparent lg:border-0 lg:text-b-ink-secondary lg:[&>svg]:box-content lg:[&>svg]:p-4 lg:[&>svg]:rounded-full lg:[&>svg]:bg-b-yellow lg:[&>svg]:text-b-ink lg:[&>svg]:mb-3">
                  <MessageSquare className="w-8 h-8 text-neutral-300 mx-auto mb-2" />
                  <p className="font-semibold text-neutral-700 lg:font-extrabold lg:text-[15px] lg:text-b-ink">Ainda não há avaliações registradas</p>
                  <p className="text-[11px] text-neutral-500 mt-0.5 lg:text-b-ink-secondary">
                    Faça seu pedido e seja o primeiro a avaliar!
                  </p>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowReviewsModal(false)}
              className="mt-4 w-full py-2.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 font-bold text-xs rounded-xl transition-colors shrink-0 lg:mt-5 lg:min-h-12 lg:rounded-full lg:bg-white lg:border lg:border-(--b-border) lg:hover:bg-b-cream lg:text-b-ink lg:text-sm lg:font-extrabold"
            >
              Fechar
            </button>
          </DialogPrimitive.Content>
        </DialogPrimitive.Overlay>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </>
  )
}
