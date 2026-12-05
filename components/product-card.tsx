"use client"

import { useState, useEffect } from "react"
import { Plus, Flame, Sparkles } from "lucide-react"
import { AddToCartDialog } from "@/components/add-to-cart-dialog"
import { useCart } from "@/lib/cart-context"
import { useAuth } from "@/lib/auth-context"
import { appToast } from "@/lib/app-toast"
import { trackViewContent } from "@/lib/meta-pixel"
import { storeStatusManager, type StoreStatus } from "@/lib/store-status-manager"
import { Skeleton } from "@/components/ui/skeleton"

export interface ProductCardItem {
  id: string
  name: string
  description: string
  price: number
  originalPrice?: number | null
  original_price?: number | null
  discountPercentage?: number | null
  discount_percentage?: number | null
  badgeText?: string | null
  badge_text?: string | null
  isFeatured?: boolean
  is_featured?: boolean
  image: string
  category?: string
  categoryId?: string | null
  category_id?: string | null
  available?: boolean
  adicionais?: any[]
}

export interface ProductCardProps {
  product: ProductCardItem
  rank?: 1 | 2 | 3 | null
  isMostRequested?: boolean
  /** "b-mini", "b-row" e "b-menu" = redesign B (mobile < 1024px), mesmas regras de preço e diálogo.
   *  "b-desk-*" = redesign B no desktop (>= 1024px): tile (Destaques), menu (Cardápio), row (listas) e float (foto da Início). */
  layout?:
    | "vertical"
    | "horizontal"
    | "b-mini"
    | "b-row"
    | "b-menu"
    | "b-desk-tile"
    | "b-desk-menu"
    | "b-desk-row"
    | "b-desk-float"
  className?: string
  categoryRules?: { allowsAddons?: boolean; allowsNotes?: boolean }
}

const STORE_STATUS_CACHE_TTL_MS = 20_000
let cachedStoreStatus: { data: StoreStatus; expiresAt: number } | null = null
let inFlightStoreStatusPromise: Promise<StoreStatus> | null = null

if (typeof window !== "undefined") {
  window.addEventListener("store-status-changed", () => {
    cachedStoreStatus = null
    inFlightStoreStatusPromise = null
  })
}

function getCachedStoreStatus(): Promise<StoreStatus> {
  const now = Date.now()
  if (cachedStoreStatus && cachedStoreStatus.expiresAt > now) {
    return Promise.resolve(cachedStoreStatus.data)
  }
  if (!inFlightStoreStatusPromise) {
    const requestPromise = storeStatusManager
      .getStatus()
      .then((status) => {
        if (inFlightStoreStatusPromise === requestPromise) {
          cachedStoreStatus = {
            data: status,
            expiresAt: Date.now() + STORE_STATUS_CACHE_TTL_MS,
          }
        }
        return status
      })
      .finally(() => {
        if (inFlightStoreStatusPromise === requestPromise) {
          inFlightStoreStatusPromise = null
        }
      })
    inFlightStoreStatusPromise = requestPromise
  }
  return inFlightStoreStatusPromise
}

export function ProductCard({
  product,
  rank = null,
  isMostRequested = false,
  layout = "vertical",
  className = "",
  categoryRules,
}: ProductCardProps) {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [imageError, setImageError] = useState(false)
  const [imageLoaded, setImageLoaded] = useState(false)
  const [, setIsPromoActive] = useState(false)
  const [promoPrice, setPromoPrice] = useState<number | null>(null)
  const { addItem } = useCart()
  const { user } = useAuth()

  useEffect(() => {
    let active = true
    const checkPromo = async () => {
      try {
        const status = await getCachedStoreStatus()
        if (!active) return
        setIsPromoActive(status.isPromoActive ?? false)

        let finalPromoPrice: number | null = null

        if (status.itemPromo?.isActive) {
          const itemPromo = status.promoProducts?.find((p) => p.productId === product.id)
          if (itemPromo) {
            finalPromoPrice = itemPromo.promoPrice
          }
        }

        if (finalPromoPrice === null && status.superPromo?.isActive && product.category === "batata") {
          finalPromoPrice = status.superPromo.price
        }

        if (finalPromoPrice === null && status.isPromoActive) {
          const specificPromo = status.promoProducts?.find((p) => p.productId === product.id)
          if (specificPromo) {
            finalPromoPrice = specificPromo.promoPrice
          } else if (product.category === "batata") {
            finalPromoPrice = status.promoPrice ?? 24.99
          }
        }

        setPromoPrice(finalPromoPrice)
      } catch (err) {
        console.error("Erro ao verificar promoção do produto:", err)
      }
    }
    checkPromo()
    const handleStatusChange = () => {
      checkPromo()
    }
    window.addEventListener("store-status-changed", handleStatusChange)
    return () => {
      active = false
      window.removeEventListener("store-status-changed", handleStatusChange)
    }
  }, [product.id, product.category])

  // Preço de venda final (cobrança estrita no checkout)
  const currentPrice = promoPrice !== null ? promoPrice : product.price

  // Preço original informado no banco (ancoragem visual)
  const rawOriginalPrice = product.originalPrice ?? product.original_price ?? null

  // Preço original efetivo: só válido se for estritamente MAIOR que o preço de venda
  const effectiveOriginalPrice =
    promoPrice !== null && product.price > promoPrice
      ? product.price
      : rawOriginalPrice !== null && rawOriginalPrice > currentPrice
      ? rawOriginalPrice
      : null

  const hasDiscount = effectiveOriginalPrice !== null && effectiveOriginalPrice > currentPrice

  // Porcentagem de desconto (usando o salvo ou recalculado)
  const discountPercentage = hasDiscount
    ? product.discountPercentage ??
      product.discount_percentage ??
      Math.round(((effectiveOriginalPrice - currentPrice) / effectiveOriginalPrice) * 100)
    : null

  // Texto da badge opcional do card
  const customBadgeText = product.badgeText ?? product.badge_text ?? null
  const badgeLabel =
    customBadgeText ||
    (isMostRequested ? "Mais pedido" : rank === 1 ? "Nº 1 da casa" : hasDiscount ? "Promoção" : null)

  const handleAddClick = () => {
    // Checkout e carrinho utilizam EXCLUSIVAMENTE o preço final de venda (currentPrice)
    const isBebida = (product.category || "").toLowerCase().startsWith("bebida")
    const allowsAddons = categoryRules?.allowsAddons ?? !isBebida
    const allowsNotes = categoryRules?.allowsNotes ?? !isBebida

    if (user && !allowsAddons && !allowsNotes) {
      const quickCategory = product.category || "bebida"
      trackViewContent({
        id: product.id,
        name: product.name,
        category: quickCategory,
        value: currentPrice,
      })
      addItem({
        id: product.id,
        name: product.name,
        price: currentPrice,
        image: product.image,
        quantity: 1,
        category: quickCategory as any,
        adicionais: [],
      })
      appToast.success(
        "Adicionado ao carrinho!",
        `${product.name} foi adicionado ao seu carrinho.`
      )
    } else {
      setDialogOpen(true)
    }
  }

  const getImageUrl = () => {
    if (!product.image) return ""
    if (product.image.startsWith("http")) return product.image
    if (product.image.startsWith("/")) return product.image
    return `/${product.image}`
  }

  const imageUrl = imageError ? "" : getImageUrl()

  const formatBRL = (value: number | string | null | undefined) => {
    const n = Number(value)
    const safe = Number.isFinite(n) ? n : 0
    return `R$ ${safe.toFixed(2).replace(".", ",")}`
  }

  const addDialog = (
    <AddToCartDialog
      product={{
        ...product,
        price: currentPrice,
        adicionais: product.adicionais || [],
        category: product.category || "batata",
      } as any}
      open={dialogOpen}
      onOpenChange={setDialogOpen}
      categoryRules={categoryRules}
    />
  )

  // =========================================================================
  // REDESIGN B · Card mini (Destaques) e linha (listas por categoria)
  // Port de Batatop-app/app/index.js (DestaqueMiniCard / ProdutoCard)
  // =========================================================================
  if (layout === "b-mini" || layout === "b-row") {
    const isMini = layout === "b-mini"
    const image = (
      <span
        className={`relative block shrink-0 overflow-hidden rounded-[14px] bg-b-cream-dark ${
          isMini ? "h-[104px] w-full" : "h-[76px] w-[76px]"
        }`}
      >
        {imageUrl ? (
          <>
            {!imageLoaded && !imageError && <Skeleton className="absolute inset-0 w-full h-full rounded-none" />}
            <img
              src={imageUrl}
              alt=""
              loading="lazy"
              decoding="async"
              onLoad={() => setImageLoaded(true)}
              onError={() => setImageError(true)}
              className={`h-full w-full object-cover ${!imageLoaded ? "opacity-0" : "opacity-100 transition-opacity duration-300"}`}
            />
          </>
        ) : (
          <img src="/ui/placeholder.jpg" alt="" className="h-full w-full object-cover" />
        )}
      </span>
    )

    return (
      <>
        <button
          type="button"
          onClick={handleAddClick}
          aria-label={`${product.name}, ${formatBRL(currentPrice)}`}
          className={`b-press group text-left font-b-body cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-b-red ${
            isMini
              ? "flex h-full w-[156px] flex-col rounded-[20px] border border-(--b-border) bg-white p-2 shadow-b-card"
              : "flex w-full items-center gap-3 rounded-[20px] bg-white p-2.5 shadow-b-card"
          } ${className}`}
        >
          {image}
          {isMini ? (
            <span className="flex flex-1 flex-col justify-between gap-2 px-0.5 pt-2.5">
              <span className="truncate text-sm leading-[18px] font-extrabold text-b-ink">{product.name}</span>
              <span className="flex items-center justify-between gap-1.5">
                <span className="truncate text-[15px] leading-[19px] font-black text-b-red">{formatBRL(currentPrice)}</span>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-b-red text-white" aria-hidden="true">
                  <Plus className="h-5 w-5" />
                </span>
              </span>
            </span>
          ) : (
            <>
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="truncate text-[15px] leading-[19px] font-extrabold text-b-ink">{product.name}</span>
                {product.description?.trim() ? (
                  <span className="truncate text-xs leading-4 font-semibold text-b-ink-secondary">
                    {product.description.trim()}
                  </span>
                ) : null}
                <span className="mt-0.5 truncate text-[15px] leading-[19px] font-black text-b-red">{formatBRL(currentPrice)}</span>
              </span>
              <span className="mr-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-b-red text-white" aria-hidden="true">
                <Plus className="h-[22px] w-[22px]" />
              </span>
            </>
          )}
        </button>
        {addDialog}
      </>
    )
  }

  // =========================================================================
  // REDESIGN B · DESKTOP (>= 1024px), fiel ao Figma "Site desktop · B".
  // Mesmas regras de preço, promoção e diálogo dos outros layouts.
  // =========================================================================
  if (layout === "b-desk-tile" || layout === "b-desk-menu" || layout === "b-desk-row" || layout === "b-desk-float") {
    const description = product.description?.trim() ?? ""
    const photo = (sizeClass: string) =>
      imageUrl ? (
        <>
          {!imageLoaded && !imageError && <Skeleton className="absolute inset-0 h-full w-full rounded-none" />}
          <img
            src={imageUrl}
            alt=""
            loading="lazy"
            decoding="async"
            onLoad={() => setImageLoaded(true)}
            onError={() => setImageError(true)}
            className={`${sizeClass} object-cover ${!imageLoaded ? "opacity-0" : "opacity-100 transition-opacity duration-300"}`}
          />
        </>
      ) : (
        <img src="/ui/placeholder.jpg" alt="" className={`${sizeClass} object-cover`} />
      )
    const plusButton = (size: "sm" | "md" | "lg") => (
      <span
        aria-hidden="true"
        className={`flex shrink-0 items-center justify-center rounded-full bg-b-red text-white transition-transform duration-150 group-hover:scale-105 motion-reduce:transition-none ${
          size === "sm" ? "h-10 w-10" : size === "md" ? "h-[42px] w-[42px]" : "h-11 w-11"
        }`}
      >
        <Plus className={size === "lg" ? "h-[22px] w-[22px]" : size === "md" ? "h-[21px] w-[21px]" : "h-5 w-5"} strokeWidth={2.5} />
      </span>
    )
    const priceBlock = (sizeClass: string) => (
      <span className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
        <span className={`${sizeClass} font-black text-b-red`}>{formatBRL(currentPrice)}</span>
        {hasDiscount && (
          <span className="text-[13px] leading-4 font-bold text-b-ink-muted line-through">
            {formatBRL(effectiveOriginalPrice)}
          </span>
        )}
        {hasDiscount && discountPercentage && discountPercentage > 0 ? (
          <span className="self-center rounded-full bg-b-green px-1.5 py-0.5 text-[11px] leading-[13px] font-black text-white">
            -{discountPercentage}%
          </span>
        ) : null}
      </span>
    )
    const badge = badgeLabel ? (
      <span className="absolute top-3 left-3 z-[1] inline-flex items-center gap-1 rounded-full bg-b-yellow px-2.5 py-1 text-[11px] leading-[13px] font-black text-b-ink shadow-b-card">
        {badgeLabel === "Mais pedido" || rank === 1 ? (
          <Flame className="h-3 w-3 fill-current" aria-hidden="true" />
        ) : (
          <Sparkles className="h-3 w-3" aria-hidden="true" />
        )}
        {badgeLabel}
      </span>
    ) : null
    const cardBase = `group relative w-full text-left font-b-body cursor-pointer bg-white shadow-[0_6px_9px_rgb(36_18_10/0.09)] transition-shadow duration-200 hover:shadow-[0_12px_22px_rgb(36_18_10/0.14)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-b-red focus-visible:ring-offset-2 focus-visible:ring-offset-b-cream motion-reduce:transition-none`

    if (layout === "b-desk-float") {
      // Cartão flutuante sobre a foto em destaque da Início (nome, preço e "+").
      return (
        <>
          <button
            type="button"
            onClick={handleAddClick}
            aria-label={`Adicionar ${product.name}, ${formatBRL(currentPrice)}`}
            className={`${cardBase} flex w-auto max-w-[300px] items-center gap-3.5 rounded-[22px] py-3 pl-4 pr-3 shadow-[0_18px_24px_rgb(36_18_10/0.22)] hover:shadow-[0_22px_30px_rgb(36_18_10/0.26)] ${className}`}
          >
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="truncate font-b-display text-lg leading-[22px] text-b-ink">{product.name}</span>
              {priceBlock("text-base leading-5")}
            </span>
            {plusButton("sm")}
          </button>
          {addDialog}
        </>
      )
    }

    if (layout === "b-desk-row") {
      // Linha das listas "mais pedidos" da Início: foto 104px, nome, descrição e preço.
      return (
        <>
          <button
            type="button"
            onClick={handleAddClick}
            aria-label={`${product.name}, ${formatBRL(currentPrice)}`}
            className={`${cardBase} flex items-center gap-[18px] rounded-[24px] p-3.5 ${className}`}
          >
            <span className="relative block h-[104px] w-[104px] shrink-0 overflow-hidden rounded-[18px] bg-b-cream-dark">
              {photo("h-full w-full")}
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-[5px]">
              {badgeLabel && (
                <span className="inline-flex w-fit items-center gap-1 rounded-full bg-b-yellow px-2 py-0.5 text-[11px] leading-[13px] font-black text-b-ink">
                  {badgeLabel}
                </span>
              )}
              <span className="truncate font-b-display text-xl leading-6 text-b-ink">{product.name}</span>
              {description ? (
                <span className="truncate text-sm leading-[19px] font-semibold text-b-ink-secondary">{description}</span>
              ) : null}
              {priceBlock("text-[17px] leading-[23px]")}
            </span>
            {plusButton("lg")}
          </button>
          {addDialog}
        </>
      )
    }

    const isMenu = layout === "b-desk-menu"
    // Tile dos Destaques (Início) e card do Cardápio: foto em cima, texto e "+" embaixo.
    return (
      <>
        <button
          type="button"
          onClick={handleAddClick}
          aria-label={`${product.name}, ${formatBRL(currentPrice)}`}
          className={`${cardBase} flex h-full flex-col rounded-[26px] px-3 pt-3 ${isMenu ? "gap-3 pb-4" : "gap-3.5 pb-[18px]"} ${className}`}
        >
          <span
            className={`relative block w-full shrink-0 overflow-hidden rounded-[18px] bg-b-cream-dark ${
              isMenu ? "h-[180px]" : "h-[190px]"
            }`}
          >
            {badge}
            {photo("h-full w-full transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100")}
          </span>
          {isMenu ? (
            <>
              <span className="flex min-w-0 flex-col gap-1 px-1.5">
                <span className="line-clamp-2 font-b-display text-xl leading-[25px] text-b-ink">{product.name}</span>
                {description ? (
                  <span className="line-clamp-2 text-sm leading-[19px] font-semibold text-b-ink-secondary">{description}</span>
                ) : null}
              </span>
              <span className="mt-auto flex items-center justify-between gap-3 pl-1.5 pr-1.5">
                {priceBlock("text-lg leading-[25px]")}
                {plusButton("md")}
              </span>
            </>
          ) : (
            <span className="mt-auto flex items-center justify-between gap-3 px-1.5">
              <span className="flex min-w-0 flex-col gap-1">
                <span className="truncate font-b-display text-[19px] leading-6 text-b-ink">{product.name}</span>
                {priceBlock("text-base leading-[22px]")}
              </span>
              {plusButton("md")}
            </span>
          )}
        </button>
        {addDialog}
      </>
    )
  }

  // =========================================================================
  // REDESIGN B · Card em linha do Cardápio (texto à esquerda, foto 96px à direita
  // com o "+" sobreposto). Port de Batatop-app/app/cardapio.js (ProdutoCard).
  // =========================================================================
  if (layout === "b-menu") {
    const description = product.description?.trim() ?? ""
    return (
      <>
        <article
          className={`relative flex w-full items-center gap-3 rounded-[20px] bg-white py-3 pl-3.5 pr-3 font-b-body shadow-b-card transition-opacity active:opacity-85 focus-within:ring-2 focus-within:ring-b-red focus-within:ring-offset-1 ${className}`}
        >
          <div className="flex min-w-0 flex-1 flex-col gap-[3px]">
            {badgeLabel && (
              <span className="mb-0.5 inline-flex w-fit items-center gap-1 rounded-full bg-b-yellow px-2 py-0.5 text-[10px] leading-[13px] font-black text-b-ink">
                {badgeLabel === "Mais pedido" || rank === 1 ? (
                  <Flame className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
                ) : (
                  <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                )}
                {badgeLabel}
              </span>
            )}
            <h3 className="line-clamp-2 font-b-display text-[17px] leading-[21px] text-b-ink">{product.name}</h3>
            {description ? (
              <p className="line-clamp-2 text-xs leading-4 font-semibold text-b-ink-secondary">{description}</p>
            ) : null}
            <div className="mt-[3px] flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="text-base leading-5 font-black text-b-red">{formatBRL(currentPrice)}</span>
              {hasDiscount && (
                <span className="text-xs leading-4 font-bold text-b-ink-muted line-through">
                  {formatBRL(effectiveOriginalPrice)}
                </span>
              )}
              {hasDiscount && discountPercentage && discountPercentage > 0 && (
                <span className="inline-flex items-center rounded-full bg-b-green px-1.5 py-0.5 text-[10px] leading-[13px] font-black text-white">
                  -{discountPercentage}%
                </span>
              )}
            </div>
          </div>

          <div className="relative h-24 w-24 shrink-0">
            <div className="h-24 w-24 overflow-hidden rounded-[14px] bg-b-cream-dark">
              {imageUrl ? (
                <>
                  {!imageLoaded && !imageError && <Skeleton className="absolute inset-0 h-24 w-24 rounded-[14px]" />}
                  <img
                    src={imageUrl}
                    alt={product.name}
                    loading="lazy"
                    decoding="async"
                    onLoad={() => setImageLoaded(true)}
                    onError={() => setImageError(true)}
                    className={`h-full w-full object-cover ${!imageLoaded ? "opacity-0" : "opacity-100 transition-opacity duration-300"}`}
                  />
                </>
              ) : (
                <img src="/ui/placeholder.jpg" alt="" className="h-full w-full object-cover" />
              )}
            </div>
            <span
              aria-hidden="true"
              className="absolute -right-1.5 -bottom-1.5 flex h-[34px] w-[34px] items-center justify-center rounded-full border-2 border-white bg-b-red text-white"
            >
              <Plus className="h-[22px] w-[22px]" />
            </span>
          </div>

          <button
            type="button"
            onClick={handleAddClick}
            aria-label={`Ver detalhes e adicionar ${product.name} ao pedido`}
            className="absolute inset-0 z-10 rounded-[20px] cursor-pointer focus-visible:outline-none"
          />
        </article>
        {addDialog}
      </>
    )
  }

  // =========================================================================
  // LAYOUT HORIZONTAL (Item de Lista com foto à direita - Estilo Promoções iFood)
  // =========================================================================
  if (layout === "horizontal") {
    return (
      <>
        <article
          className={`relative bg-white rounded-2xl p-3.5 sm:p-4 border border-[#ECE7E0] hover:border-[#E3A008]/60 focus-within:ring-2 focus-within:ring-[#E3A008] focus-within:ring-offset-1 transition-all duration-200 cursor-pointer group flex items-stretch justify-between gap-3 sm:gap-4 shadow-2xs hover:shadow-md ${className}`}
        >
          {/* Lado Esquerdo: Textos, Badges e Preços */}
          <div className="flex-1 min-w-0 flex flex-col justify-between">
            <div>
              {/* Badges superiores (Tag de Destaque / Mais Pedido) */}
              {badgeLabel && (
                <div className="mb-1.5 flex items-center gap-1.5 flex-wrap">
                  <span className="inline-flex items-center gap-1 bg-[#FEF8EC] text-[#8A6100] border border-[#FCE8C3] text-[10px] font-black px-2 py-0.5 rounded-full shadow-2xs">
                    {badgeLabel === "Mais pedido" || rank === 1 ? (
                      <Flame className="w-2.5 h-2.5 text-[#E3A008] fill-[#E3A008]" />
                    ) : (
                      <Sparkles className="w-2.5 h-2.5 text-[#E3A008]" />
                    )}
                    {badgeLabel}
                  </span>
                </div>
              )}

              <h3 className="font-bold text-sm sm:text-base text-[#1F1B16] leading-snug line-clamp-2 group-hover:text-[#C1440E] transition-colors">
                {product.name}
              </h3>

              <p className="text-[11px] sm:text-xs text-[#6B6157] line-clamp-2 leading-relaxed mt-1">
                {product.description}
              </p>
            </div>

            {/* Bloco de Preço com Ancoragem Psicológica e Badge Verde */}
            <div className="mt-3 flex items-center gap-2 flex-wrap">
              {hasDiscount && (
                <span className="text-xs sm:text-sm text-[#9C9188] line-through font-medium">
                  {formatBRL(effectiveOriginalPrice)}
                </span>
              )}

              <span className="text-sm sm:text-base font-extrabold text-[#1F1B16]">
                {formatBRL(currentPrice)}
              </span>

              {hasDiscount && discountPercentage && discountPercentage > 0 && (
                <span className="inline-flex items-center bg-[#008941] text-white text-[10px] sm:text-[11px] font-black px-1.5 py-0.5 rounded-full shadow-2xs">
                  -{discountPercentage}%
                </span>
              )}
            </div>
          </div>

          {/* Lado Direito: Imagem Padronizada com Botão de Adição Rápida */}
          <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-xl overflow-hidden bg-[#F7F4EF] shrink-0 self-center">
            {imageUrl ? (
              <>
                {!imageLoaded && !imageError && (
                  <Skeleton className="absolute inset-0 w-full h-full rounded-none" />
                )}
                <img
                  src={imageUrl}
                  alt={product.name}
                  loading="lazy"
                  decoding="async"
                  onLoad={() => setImageLoaded(true)}
                  onError={() => setImageError(true)}
                  className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 ${
                    !imageLoaded ? "opacity-0" : "opacity-100 transition-opacity duration-300"
                  }`}
                />
              </>
            ) : (
              <div className="w-full h-full flex items-center justify-center text-stone-300 text-xs">
                Batata Top
              </div>
            )}

            <span
              aria-hidden="true"
              className="absolute bottom-1.5 right-1.5 h-7 w-7 rounded-full bg-[#C1440E] text-white flex items-center justify-center shadow-md group-hover:bg-[#9E350A] transition-transform group-active:scale-90 pointer-events-none"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
            </span>
          </div>

          <button
            type="button"
            onClick={handleAddClick}
            aria-label={`Ver detalhes e adicionar ${product.name} ao pedido`}
            className="absolute inset-0 z-10 rounded-2xl cursor-pointer focus-visible:outline-none"
          />
        </article>

        <AddToCartDialog
          product={{
            ...product,
            price: currentPrice,
            adicionais: product.adicionais || [],
            category: product.category || "batata",
          } as any}
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          categoryRules={categoryRules}
        />
      </>
    )
  }

  // =========================================================================
  // LAYOUT VERTICAL (Card Padrão / Destaques em Carrossel e Grid)
  // =========================================================================
  return (
    <>
      <article
        className={`relative bg-white rounded-2xl overflow-hidden border border-[#ECE7E0] hover:border-[#E3A008]/60 focus-within:ring-2 focus-within:ring-[#E3A008] focus-within:ring-offset-1 transition-all duration-200 cursor-pointer group flex flex-col justify-between shadow-2xs hover:shadow-md ${className}`}
      >
        <div>
          {/* Imagem do Produto com Aspect Ratio 16/10 Padronizado */}
          <div className="relative aspect-[16/10] overflow-hidden bg-[#F7F4EF]">
            {imageUrl ? (
              <>
                {!imageLoaded && !imageError && (
                  <Skeleton className="absolute inset-0 w-full h-full rounded-none" />
                )}
                <img
                  src={imageUrl}
                  alt={product.name}
                  loading="lazy"
                  decoding="async"
                  onLoad={() => setImageLoaded(true)}
                  onError={() => setImageError(true)}
                  className={`w-full h-full object-cover group-hover:scale-102 transition-transform duration-300 ${
                    !imageLoaded ? "opacity-0" : "opacity-100 transition-opacity duration-300"
                  }`}
                />
              </>
            ) : (
              <div className="w-full h-full flex items-center justify-center text-stone-300 text-sm">
                Batata Top
              </div>
            )}

            {/* Tag Superior Esquerda: Destaque / Ranking / Mais Pedido */}
            {badgeLabel && (
              <div className="absolute top-2 left-2 sm:top-2.5 sm:left-2.5 z-10 pointer-events-none">
                <span className="inline-flex items-center gap-0.5 sm:gap-1 bg-[#FEF8EC]/95 backdrop-blur-xs text-[#8A6100] border border-[#FCE8C3] text-[9px] sm:text-[10px] font-black px-1.5 sm:px-2 py-0.5 rounded-full shadow-2xs">
                  {badgeLabel === "Mais pedido" || rank === 1 ? (
                    <Flame className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-[#E3A008] fill-[#E3A008]" />
                  ) : (
                    <Sparkles className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-[#E3A008]" />
                  )}
                  {badgeLabel}
                </span>
              </div>
            )}

            {/* Badge de Desconto no Canto Superior Direito (se houver) */}
            {hasDiscount && discountPercentage && discountPercentage > 0 && (
              <div className="absolute top-2 right-2 sm:top-2.5 sm:right-2.5 z-10 pointer-events-none">
                <span className="inline-flex items-center gap-0.5 bg-[#008941] text-white text-[9px] sm:text-[10px] font-black px-1.5 sm:px-2 py-0.5 rounded-full shadow-2xs">
                  -{discountPercentage}%
                </span>
              </div>
            )}
          </div>

          {/* Conteúdo do Card */}
          <div className="p-3 sm:p-4">
            <h3 className="font-bold text-xs sm:text-base text-[#1F1B16] mb-1 line-clamp-2 leading-snug group-hover:text-[#C1440E] transition-colors">
              {product.name}
            </h3>

            <p className="text-[11px] sm:text-xs text-[#6B6157] line-clamp-2 leading-tight sm:leading-relaxed mb-2 sm:mb-3">
              {product.description}
            </p>
          </div>
        </div>

        {/* Rodapé: Preço com Ancoragem Psicológica e Botão Adicionar */}
        <div className="p-3 sm:p-4 pt-2.5 sm:pt-3 flex items-center justify-between gap-1 sm:gap-2 border-t border-[#ECE7E0]/70 mt-auto">
          <div className="min-w-0">
            {/* Preço Anterior Riscado em Cinza */}
            {hasDiscount && (
              <div className="text-[10px] sm:text-xs text-[#9C9188] line-through font-medium leading-none mb-1 truncate">
                {formatBRL(effectiveOriginalPrice)}
              </div>
            )}

            {/* Preço Atual em Destaque e Negrito */}
            <div className="flex items-center gap-1.5">
              <span className="text-xs sm:text-base font-extrabold text-[#1F1B16] truncate">
                {formatBRL(currentPrice)}
              </span>

              {hasDiscount && discountPercentage && discountPercentage > 0 && (
                <span className="inline-flex sm:hidden items-center bg-[#008941] text-white text-[9px] font-black px-1.5 py-0.5 rounded-full">
                  -{discountPercentage}%
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={handleAddClick}
            aria-label={`Ver detalhes e adicionar ${product.name} ao pedido`}
            className="shrink-0 h-8 w-8 sm:h-8 sm:w-auto sm:px-3 rounded-full sm:rounded-lg bg-[#C1440E] text-white sm:bg-[#FEF8EC] sm:border sm:border-[#E3A008] sm:text-[#8A4B00] hover:bg-[#9E350A] sm:hover:bg-[#E3A008] hover:text-white font-bold text-xs flex items-center justify-center gap-1 transition-all active:scale-95 shadow-sm focus-visible:outline-none after:absolute after:inset-0 after:z-10 after:content-[''] after:rounded-2xl"
          >
            <Plus className="w-4 h-4 sm:w-3.5 sm:h-3.5 stroke-[3] sm:stroke-[2.5]" />
            <span className="hidden sm:inline">Adicionar</span>
          </button>
        </div>
      </article>

      <AddToCartDialog
        product={{
          ...product,
          price: currentPrice,
          adicionais: product.adicionais || [],
          category: product.category || "batata",
        } as any}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        categoryRules={categoryRules}
      />
    </>
  )
}
