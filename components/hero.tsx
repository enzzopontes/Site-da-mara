"use client"

import Link from "next/link"
import { useState, useEffect, type ReactNode } from "react"
import { Search } from "lucide-react"
import { storeStatusManager, type StoreStatus } from "@/lib/store-status-manager"
import { RestaurantHeaderCard } from "@/components/restaurant-header-card"
import { MeltDrips } from "@/components/melt-drips"
import { useAuth } from "@/lib/auth-context"
import { getFirstName, getGreeting } from "@/lib/b-home"

// Mesmo texto da busca do app (Batatop-app/components/home/HomeHero.js).
const SEARCH_PLACEHOLDER = "Buscar em Batata Top - Delivery"

interface Product {
  id: string
  name: string
  description: string
  price: number
  image: string
  category?: string
}

interface HeroProps {
  mostRequestedProduct?: Product
  totalOrders?: number
  customerPhotos?: string[]
  totalCustomers?: number
  /** Redesign B (< 1024px): categorias e banners dentro do card da loja. */
  mobileSlot?: ReactNode
}

export function Hero({
  mostRequestedProduct,
  totalOrders = 0,
  customerPhotos = [],
  totalCustomers = 0,
  mobileSlot,
}: HeroProps) {
  const { user } = useAuth()
  // Saudação depende do relógio do cliente: calcula só após montar (sem mismatch de SSR).
  const [timeGreeting, setTimeGreeting] = useState<string | null>(null)
  useEffect(() => {
    setTimeGreeting(getGreeting())
  }, [])
  const firstName = getFirstName(
    user?.user_metadata?.full_name || user?.email?.split("@")[0]?.replace(/[._-]+/g, " "),
  )
  const greeting = timeGreeting ? (firstName ? `${timeGreeting}, ${firstName}` : timeGreeting) : "Olá"

  const [storeStatus, setStoreStatus] = useState<StoreStatus | null>(null)
  const [isStoreOpen, setIsStoreOpen] = useState(true)
  const [waitTime, setWaitTime] = useState({ min: 30, max: 45 })
  const [deliveryFee, setDeliveryFee] = useState(0)
  const [isDeliveryFeeEnabled, setIsDeliveryFeeEnabled] = useState(false)

  const [superPromoActive, setSuperPromoActive] = useState(false)
  const [superPromoImage, setSuperPromoImage] = useState<string | undefined>()
  const [itemPromoActive, setItemPromoActive] = useState(false)
  const [itemPromoImage, setItemPromoImage] = useState<string | undefined>()

  useEffect(() => {
    async function loadStatus() {
      try {
        const status = await storeStatusManager.getStatus()
        setStoreStatus(status)
        setIsStoreOpen(status.isOpen ?? true)
        setWaitTime({ min: status.waitTimeMin || 30, max: status.waitTimeMax || 45 })
        setIsDeliveryFeeEnabled(status.isDeliveryFeeEnabled ?? false)
        setDeliveryFee(Number(status.deliveryFee) || 0)

        if (status.superPromo?.isActive) {
          setSuperPromoActive(true)
          const imgUrl =
            status.superPromo.useUrl && status.superPromo.imageUrl
              ? status.superPromo.imageUrl
              : status.superPromo.imageId
              ? `/api/images/${status.superPromo.imageId}`
              : undefined
          setSuperPromoImage(imgUrl)
        } else {
          setSuperPromoActive(false)
        }

        if (status.itemPromo?.isActive) {
          setItemPromoActive(true)
          const imgUrl =
            status.itemPromo.useUrl && status.itemPromo.imageUrl
              ? status.itemPromo.imageUrl
              : status.itemPromo.imageId
              ? `/api/images/${status.itemPromo.imageId}`
              : undefined
          setItemPromoImage(imgUrl)
        } else {
          setItemPromoActive(false)
        }
      } catch {}
    }

    loadStatus()
  }, [])

  const promoImage = superPromoImage || itemPromoImage
  const hasPromo = (superPromoActive || itemPromoActive) && !!promoImage

  // Seção única para os dois layouts: o RestaurantHeaderCard é montado UMA vez (variant "responsive"),
  // sem duplicar o fetch de /api/feedbacks/public nem o useLoyalty. Cada layout é alternado só por CSS.
  return (
    <section
      className="max-lg:font-b-body lg:bg-[#FAF8F5] lg:border-b lg:border-[#ECE7E0]"
      aria-label="Início"
    >
    {/* ── Redesign B (< 1024px): topo vermelho com saudação, busca e queijo escorrendo ── */}
    <div className="lg:hidden">
      <div id="b-home-hero" className="bg-b-red px-5 pt-1 pb-[22px]">
        {/* Título da página para leitores de tela (o h1 visível do card padrão só existe >= 1024px). */}
        <h1 className="sr-only">Batata Top</h1>
        <h2
          className={`font-b-display text-[30px] leading-9 tracking-[-0.4px] text-white line-clamp-2 transition-opacity duration-200 ${
            timeGreeting ? "opacity-100" : "opacity-0"
          }`}
        >
          {greeting}
        </h2>
        <p className="mt-1 text-[13px] leading-[18px] font-semibold text-white/85 text-balance">
          Batatas • Massas • Omeletes • Saladas • Bebidas
        </p>
        <Link
          href="/cardapio"
          aria-label="Buscar no cardápio"
          className="mt-4 flex h-12 items-center gap-2.5 rounded-b-pill bg-white px-[18px] active:opacity-85 transition-opacity"
        >
          <Search className="h-[18px] w-[18px] shrink-0 text-b-ink-muted" aria-hidden="true" />
          <span className="flex-1 truncate text-sm leading-[18px] font-semibold text-b-ink-muted">
            {SEARCH_PLACEHOLDER}
          </span>
        </Link>
      </div>
      <MeltDrips band={12} variant="hero" className="-mt-px" />
    </div>

      {/* Capa de Restaurante Estilo iFood (>= 1024px) */}
      <div className="max-lg:hidden relative h-36 sm:h-52 md:h-64 w-full bg-[#1F1B16] overflow-hidden">
        <img
          src="/products/costela.jpg"
          alt="Batata Top Capa"
          className="w-full h-full object-cover object-center opacity-95 scale-100"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
      </div>

      {/* < 1024px o contêiner é neutro; >= 1024px mantém o container do layout padrão. */}
      <div className="lg:container lg:mx-auto lg:px-4 lg:max-w-5xl">
        {/* Card de Identidade do Restaurante com Barra de Fidelidade e Métricas Reais
            (B < 1024px com categorias e banners dentro; card padrão >= 1024px) */}
        <RestaurantHeaderCard
          variant="responsive"
          storeStatus={storeStatus}
          isOpen={isStoreOpen}
          waitTimeMin={waitTime.min}
          waitTimeMax={waitTime.max}
          isDeliveryFeeEnabled={isDeliveryFeeEnabled}
          deliveryFee={deliveryFee}
          totalOrders={totalOrders}
        >
          {mobileSlot}

          {/* Banner de Oferta Especial (redesign B, < 1024px) */}
          {hasPromo && (
            <div className="px-5 pt-6">
              <Link
                href="/cardapio"
                className="b-press block overflow-hidden rounded-b-pill bg-white shadow-b-card aspect-[2.6/1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-b-red"
              >
                <img src={promoImage} alt="Promoção Batata Top" className="w-full h-full object-contain" />
              </Link>
            </div>
          )}
        </RestaurantHeaderCard>

        {/* Banner de Oferta Especial (>= 1024px) */}
        {hasPromo && (
          <div className="max-lg:hidden mb-3 sm:mb-6">
            <Link href="/cardapio">
              <div className="relative overflow-hidden rounded-xl sm:rounded-2xl border border-[#ECE7E0] shadow-xs cursor-pointer hover:opacity-95 transition-opacity aspect-[2.6/1] sm:aspect-[2.8/1]">
                <img
                  src={promoImage}
                  alt="Promoção Batata Top"
                  className="w-full h-full object-contain sm:object-cover"
                />
              </div>
            </Link>
          </div>
        )}
      </div>
    </section>
  )
}
