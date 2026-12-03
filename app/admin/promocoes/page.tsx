"use client"

import { appToast } from "@/lib/app-toast"

import type React from "react"
import { useEffect, useState, useMemo } from "react"
import { cn } from "@/lib/utils"
import { useAuth } from "@/lib/auth-context"
import { useRouter } from "next/navigation"

import { AdminHomeBannersSection } from "@/components/admin-home-banners-section"
import { 
  ArrowLeft, Megaphone, Zap, Tag, Image as ImageIcon, Save, AlertCircle, 
  Trash2, Plus, Sparkles, CheckCircle2, Sliders, ExternalLink, RefreshCw, 
  Search, Eye, Percent, Check, X, Flame, ShoppingBag
} from "lucide-react"
import { storeStatusManager } from "@/lib/store-status-manager"

import { productsManager, Product } from "@/lib/products-db"
import { fetchCategoriesFromDb, DEFAULT_CATEGORIES, matchProductToCategory, type Category } from "@/lib/categories-db"
import { normalizeLegacyCategorySlug } from "@/lib/category-icons"
import { imageUploadManager, UploadedImage } from "@/lib/image-upload-manager"
import {
  DesktopButton,
  DesktopCard,
  DesktopChips,
  DesktopEmptyState,
  DesktopIconChip,
  DesktopModalButton,
  DesktopModalContent,
  DesktopNotice,
  DesktopPage,
  DesktopPageHeader,
  DesktopPill,
  DesktopStatCard,
  desktopFocus,
  useAdminOffline,
} from "@/components/admin/admin-desktop-kit"
import {
  DesktopMarketingSkeleton,
  DesktopModalSectionLabel,
  DesktopSwitchRow,
} from "@/components/admin/marketing-desktop-kit"

import { isAdmin as checkIsAdminRole } from "@/lib/supabase/admin"
import {
  AdminButton,
  AdminChips,
  AdminEmptyState,
  AdminErrorBanner,
  AdminHeader,
  AdminHeaderAction,
  AdminPill,
  AdminScreen,
  AdminSearchField,
  AdminSkeleton,
  AdminStatCard,
  AdminSwitch,
  GlassCard,
  adminFocus,
  useAdminIsDesktop,
} from "@/components/admin/admin-kit"
import {
  AdminField,
  AdminImageArea,
  AdminSegmented,
  AdminSheet,
  AdminSheetBlock,
  AdminSheetButton,
  adminInputClass,
} from "@/components/admin/admin-sheet"
import { AdminMarketingSkeleton, AdminSwitchRow } from "@/components/admin/marketing-mobile-kit"
import { ADMIN_MORE_HREF } from "@/components/admin/admin-nav"

const DEFAULT_PRODUCT_CATEGORIES: Category[] = DEFAULT_CATEGORIES.filter(
  (c) => c.kind === "product_category",
).sort((a, b) => a.menu_order - b.menu_order)

interface PromoProduct {
  productId: string
  productName: string
  promoPrice: number
}

interface SuperPromo {
  isActive: boolean
  price: number
  imageId?: string
  imageUrl?: string
  useUrl?: boolean
}

interface ItemPromo {
  isActive: boolean
  imageId?: string
  imageUrl?: string
  useUrl?: boolean
}

export default function AdminPromocoesPage() {
  const { user, loading } = useAuth()
  const router = useRouter()
  const [isAdmin, setIsAdmin] = useState(false)
  const [allProducts, setAllProducts] = useState<Product[]>([])
  const [promoProducts, setPromoProducts] = useState<PromoProduct[]>([])
  const [loadingProducts, setLoadingProducts] = useState(true)
  const [isUpdatingPromo, setIsUpdatingPromo] = useState(false)
  
  // Super Promoção (todos os preços)
  const [superPromo, setSuperPromo] = useState<SuperPromo>({
    isActive: false,
    price: 26.00,
    imageId: undefined,
    imageUrl: undefined,
    useUrl: false
  })
  
  // Promoção de itens específicos
  const [itemPromo, setItemPromo] = useState<ItemPromo>({
    isActive: false,
    imageId: undefined,
    imageUrl: undefined,
    useUrl: false
  })
  
  // Imagens disponíveis
  const [promoImages, setPromoImages] = useState<UploadedImage[]>([])
  const [loadingImages, setLoadingImages] = useState(true)

  // Modais de Configuração no padrão iFood Marketing
  const [isSuperPromoModalOpen, setIsSuperPromoModalOpen] = useState(false)
  const [isItemPromoModalOpen, setIsItemPromoModalOpen] = useState(false)
  const [searchFilter, setSearchFilter] = useState("")
  const [categories, setCategories] = useState<Category[]>(DEFAULT_PRODUCT_CATEGORIES)
  const [categoryFilter, setCategoryFilter] = useState<string>("todos")
  const isDesktop = useAdminIsDesktop()
  const isOffline = useAdminOffline()
  const [loadError, setLoadError] = useState(false)
  const [bannerCreateSignal, setBannerCreateSignal] = useState(0)
  const [syncing, setSyncing] = useState(false)

  useEffect(() => {
    if (!loading) {
      if (!user) {
        router.push("/login")
      } else {
        let active = true
        checkIsAdminRole(user.id)
          .then((allowed) => {
            if (!active) return
            if (allowed) {
              setIsAdmin(true)
              Promise.all([loadPromoStatus(), loadCategories(), loadProducts(), loadImages()]).then(
                (results) => {
                  if (active) setLoadError(!results.every(Boolean))
                },
              )
            } else {
              appToast.error("Acesso negado", "Você não tem permissão para acessar esta página.")
              router.push("/")
            }
          })
          .catch(() => {
            if (active) router.push("/")
          })
        return () => {
          active = false
        }
      }
    }
  }, [user, loading, router])

  const loadCategories = async () => {
    try {
      const loaded = await fetchCategoriesFromDb({ kind: "product_category" })
      const source = loaded.length > 0 ? loaded : DEFAULT_PRODUCT_CATEGORIES
      setCategories([...source].sort((a, b) => a.menu_order - b.menu_order))
      return true
    } catch (error) {
      console.error("Erro ao carregar categorias:", error)
      setCategories(DEFAULT_PRODUCT_CATEGORIES)
      return false
    }
  }

  const loadProducts = async () => {
    try {
      setLoadingProducts(true)
      const products = await productsManager.getProducts({ strict: true })
      setAllProducts(products)
      
      const status = await storeStatusManager.getStatus({ strict: true })
      if (status.promoProducts) {
        setPromoProducts(status.promoProducts)
      }
      return true
    } catch (error) {
      console.error("Erro ao carregar produtos:", error)
      return false
    } finally {
      setLoadingProducts(false)
    }
  }

  const loadImages = async () => {
    try {
      setLoadingImages(true)
      const images = await imageUploadManager.getImagesByCategory("promo")
      setPromoImages(images)
      return true
    } catch (error) {
      console.error("Erro ao carregar imagens:", error)
      return false
    } finally {
      setLoadingImages(false)
    }
  }

  const loadPromoStatus = async () => {
    try {
      const status = await storeStatusManager.getStatus({ strict: true })
      if (status.superPromo) {
        setSuperPromo({
          ...status.superPromo,
          useUrl: status.superPromo.useUrl ?? false
        })
      }
      if (status.itemPromo) {
        setItemPromo({
          ...status.itemPromo,
          useUrl: status.itemPromo.useUrl ?? false
        })
      }
      return true
    } catch (error) {
      console.error("Erro ao carregar status de promoção:", error)
      return false
    }
  }

  const handleToggleSuperPromo = async () => {
    const newSuperPromo = { ...superPromo, isActive: !superPromo.isActive }
    setSuperPromo(newSuperPromo)
    
    setIsUpdatingPromo(true)
    try {
      await storeStatusManager.updateSuperPromo(newSuperPromo)
      appToast.success(newSuperPromo.isActive ? "Super Promoção ativada na loja!" : "Super Promoção desativada.")
    } catch (error) {
      console.error("Erro ao atualizar Super Promoção:", error)
      appToast.error("Erro", "Erro ao atualizar Super Promoção.")
    } finally {
      setIsUpdatingPromo(false)
    }
  }

  const handleToggleItemPromo = async () => {
    if (!itemPromo.isActive && promoProducts.length === 0) {
      setIsItemPromoModalOpen(true)
      return
    }

    const newItemPromo = { ...itemPromo, isActive: !itemPromo.isActive }
    setItemPromo(newItemPromo)
    
    setIsUpdatingPromo(true)
    try {
      await storeStatusManager.updateItemPromo(newItemPromo)
      await storeStatusManager.updatePromoProducts(promoProducts)
      appToast.success(newItemPromo.isActive ? "Promoção de Itens ativada!" : "Promoção de Itens pausada.")
    } catch (error) {
      console.error("Erro ao atualizar Promoção de Itens:", error)
      appToast.error("Erro", "Erro ao atualizar Promoção de Itens.")
    } finally {
      setIsUpdatingPromo(false)
    }
  }

  const handleSuperPromoPrice = async (newPrice: number) => {
    const newSuperPromo = { ...superPromo, price: newPrice }
    setSuperPromo(newSuperPromo)
    try {
      await storeStatusManager.updateSuperPromo(newSuperPromo)
    } catch (error) {
      console.error("Erro ao atualizar preço:", error)
    }
  }

  const handleSuperPromoImageUpload = async (imageId: string) => {
    const newSuperPromo = { 
      ...superPromo, 
      imageId, 
      imageUrl: undefined,
      useUrl: false
    }
    setSuperPromo(newSuperPromo)
    try {
      await storeStatusManager.updateSuperPromo(newSuperPromo)
      appToast.success("Banner da Super Promoção atualizado!")
    } catch (error) {
      console.error("Erro ao atualizar imagem:", error)
    }
  }

  const handleSuperPromoImageUrl = async (imageUrl: string) => {
    const newSuperPromo = { 
      ...superPromo, 
      imageUrl, 
      imageId: undefined,
      useUrl: true
    }
    setSuperPromo(newSuperPromo)
    try {
      await storeStatusManager.updateSuperPromo(newSuperPromo)
    } catch (error) {
      console.error("Erro ao atualizar URL:", error)
    }
  }

  const handleSuperPromoRemoveImage = async () => {
    const newSuperPromo = { 
      ...superPromo, 
      imageId: undefined, 
      imageUrl: undefined,
      useUrl: false
    }
    setSuperPromo(newSuperPromo)
    try {
      await storeStatusManager.updateSuperPromo(newSuperPromo)
      appToast.success("Banner removido!")
    } catch (error) {
      console.error("Erro ao remover imagem:", error)
    }
  }

  const handleItemPromoImageUpload = async (imageId: string) => {
    const newItemPromo = { 
      ...itemPromo, 
      imageId, 
      imageUrl: undefined,
      useUrl: false
    }
    setItemPromo(newItemPromo)
    try {
      await storeStatusManager.updateItemPromo(newItemPromo)
      appToast.success("Banner de Itens atualizado!")
    } catch (error) {
      console.error("Erro ao atualizar imagem:", error)
    }
  }

  const handleItemPromoImageUrl = async (imageUrl: string) => {
    const newItemPromo = { 
      ...itemPromo, 
      imageUrl, 
      imageId: undefined,
      useUrl: true
    }
    setItemPromo(newItemPromo)
    try {
      await storeStatusManager.updateItemPromo(newItemPromo)
    } catch (error) {
      console.error("Erro ao atualizar URL:", error)
    }
  }

  const handleItemPromoRemoveImage = async () => {
    const newItemPromo = { 
      ...itemPromo, 
      imageId: undefined, 
      imageUrl: undefined,
      useUrl: false
    }
    setItemPromo(newItemPromo)
    try {
      await storeStatusManager.updateItemPromo(newItemPromo)
      appToast.success("Banner removido!")
    } catch (error) {
      console.error("Erro ao remover imagem:", error)
    }
  }

  const handleAddProduct = (product: Product) => {
    const exists = promoProducts.some(p => p.productId === product.id)
    if (!exists) {
      setPromoProducts([
        ...promoProducts,
        {
          productId: product.id,
          productName: product.name,
          promoPrice: Math.max(0, product.price - 1.00)
        }
      ])
    }
  }

  const handleRemoveProduct = (productId: string) => {
    setPromoProducts(promoProducts.filter(p => p.productId !== productId))
  }

  const handleUpdatePromoPrice = (productId: string, newPrice: number) => {
    setPromoProducts(
      promoProducts.map(p =>
        p.productId === productId ? { ...p, promoPrice: newPrice } : p
      )
    )
  }

  const handleSaveItemPromo = async () => {
    setIsUpdatingPromo(true)
    try {
      await storeStatusManager.updatePromoProducts(promoProducts)
      await storeStatusManager.updateItemPromo(itemPromo)
      appToast.success("Configurações da Promoção salvas com sucesso!")
      setIsItemPromoModalOpen(false)
    } catch (error) {
      console.error("Erro ao salvar produtos:", error)
      appToast.error("Erro", "Erro ao salvar produtos da promoção.")
    } finally {
      setIsUpdatingPromo(false)
    }
  }

  const handleSaveSuperPromoModal = async () => {
    setIsUpdatingPromo(true)
    try {
      await storeStatusManager.updateSuperPromo(superPromo)
      appToast.success("Super Promoção configurada com sucesso!")
      setIsSuperPromoModalOpen(false)
    } catch (error) {
      console.error("Erro ao salvar Super Promoção:", error)
      appToast.error("Erro", "Erro ao salvar Super Promoção.")
    } finally {
      setIsUpdatingPromo(false)
    }
  }

  const getImageUrl = (imageId?: string) => {
    if (!imageId) return undefined
    const image = promoImages.find(img => img.id === imageId)
    if (!image) return undefined
    return `data:${image.mimeType};base64,${image.data}`
  }

  const getImagePreview = (imageId?: string, imageUrl?: string, useUrl?: boolean) => {
    if (useUrl && imageUrl) return imageUrl
    if (!useUrl && imageId) return getImageUrl(imageId) || null
    return imageUrl || getImageUrl(imageId) || null
  }

  const handleSyncAll = async () => {
    try {
      const results = await Promise.all([
        loadPromoStatus(),
        loadCategories(),
        loadProducts(),
        loadImages(),
      ])
      if (!results.every(Boolean)) {
        throw new Error("Falha ao sincronizar um ou mais dados")
      }
      setLoadError(false)
      appToast.success("Dados sincronizados com o servidor!")
    } catch (error) {
      console.error("Erro ao sincronizar dados:", error)
      appToast.error("Erro ao sincronizar", "Não foi possível atualizar os dados. Tente novamente.")
    }
  }

  // Filtro de produtos para o modal
  const eligibleProducts = useMemo(() => {
    const selectedCategory =
      categoryFilter !== "todos"
        ? categories.find((c) => c.slug === categoryFilter)
        : undefined

    return allProducts
      .filter((p) => {
        if (categoryFilter === "todos") return true
        if (selectedCategory) {
          return matchProductToCategory(
            p as Product & { category_id?: string | null; categoryId?: string | null },
            selectedCategory,
          )
        }
        return normalizeLegacyCategorySlug(p.category) === normalizeLegacyCategorySlug(categoryFilter)
      })
      .filter((p) => p.name.toLowerCase().includes(searchFilter.toLowerCase()))
  }, [allProducts, categories, categoryFilter, searchFilter])

  // Contadores para o dashboard iFood
  const totalActivePromos = (superPromo.isActive ? 1 : 0) + (itemPromo.isActive ? 1 : 0)

  if (loading || !isAdmin) {
    return isDesktop ? (
      <DesktopMarketingSkeleton stats={4} cards={2} />
    ) : (
      <>
        <div className="lg:hidden">
          <AdminMarketingSkeleton stats />
        </div>
        <div className="hidden lg:block">
          <DesktopMarketingSkeleton stats={4} cards={2} />
        </div>
      </>
    )
  }

  const superPromoPreview = getImagePreview(superPromo.imageId, superPromo.imageUrl, superPromo.useUrl)
  const itemPromoPreview = getImagePreview(itemPromo.imageId, itemPromo.imageUrl, itemPromo.useUrl)

  /* ---------------------------- Tela (< 1024px) ---------------------------- */

  const renderCampaignCard = (card: {
    title: string
    active: boolean
    onToggle: () => void
    value: string
    valueClass: string
    detail: string
    description: string
    preview: string | null | undefined
    buttonLabel: string
    onConfigure: () => void
  }) => (
    <GlassCard>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[16px] font-extrabold">{card.title}</h2>
        <AdminSwitch
          checked={card.active}
          onCheckedChange={card.onToggle}
          disabled={isUpdatingPromo}
          label={`${card.title} ativa`}
        />
      </div>
      {loadingProducts ? (
        <AdminSkeleton className="h-8 w-40" />
      ) : (
        <p className={`text-[28px] font-extrabold leading-tight ${card.valueClass}`}>{card.value}</p>
      )}
      <p className="text-[12px] font-medium text-[#6B6157]">{card.detail}</p>
      <p className="text-[12px] font-medium text-[#6B6157]">{card.description}</p>
      <div className="flex flex-wrap gap-1.5">
        <AdminPill tone={card.active ? "green" : "neutral"}>{card.active ? "Ativa na loja" : "Pausada"}</AdminPill>
        <AdminPill tone={card.preview ? "blue" : "neutral"}>{card.preview ? "Com banner" : "Sem imagem"}</AdminPill>
      </div>
      {card.preview && (
        <img
          src={card.preview}
          alt={`Banner de ${card.title}`}
          loading="lazy"
          decoding="async"
          onError={(e) => {
            e.currentTarget.style.display = "none"
          }}
          className="aspect-[16/7] w-full rounded-[14px] object-cover"
        />
      )}
      <AdminButton variant="ghost" onClick={card.onConfigure}>
        {card.buttonLabel}
      </AdminButton>
    </GlassCard>
  )

  const renderBannerPicker = <T extends SuperPromo | ItemPromo>(
    promo: T,
    setPromo: React.Dispatch<React.SetStateAction<T>>,
    preview: string | null | undefined,
    idPrefix: string,
  ) => (
    <>
      <AdminSegmented
        className="shrink-0"
        ariaLabel="Origem do banner"
        value={promo.useUrl ? "url" : "gallery"}
        onChange={(value) => setPromo((prev) => ({ ...prev, useUrl: value === "url" }))}
        options={[
          { value: "gallery", label: "Galeria" },
          { value: "url", label: "URL externa" },
        ]}
      />
      {promo.useUrl ? (
        <AdminField label="Link da imagem (JPG, PNG ou WebP)" htmlFor={`${idPrefix}-url`}>
          <input
            id={`${idPrefix}-url`}
            type="url"
            value={promo.imageUrl || ""}
            onChange={(e) => setPromo((prev) => ({ ...prev, imageUrl: e.target.value }))}
            placeholder="https://exemplo.com/banner.jpg"
            className={adminInputClass}
          />
        </AdminField>
      ) : loadingImages ? (
        <AdminSkeleton className="h-[72px] shrink-0" />
      ) : (
        <div className="grid shrink-0 grid-cols-3 gap-2">
          <button
            type="button"
            aria-pressed={!promo.imageId}
            onClick={() => setPromo((prev) => ({ ...prev, imageId: undefined }))}
            className={`flex aspect-[16/9] flex-col items-center justify-center rounded-[14px] border-2 bg-white text-[11px] font-bold ${
              !promo.imageId ? "border-[#E3A008]" : "border-[#ECE7E0] text-[#6B6157]"
            } ${adminFocus}`}
          >
            <X className="h-4 w-4" />
            Sem banner
          </button>
          {promoImages.map((img) => (
            <button
              key={img.id}
              type="button"
              aria-pressed={promo.imageId === img.id}
              aria-label={img.name}
              onClick={() => setPromo((prev) => ({ ...prev, imageId: img.id }))}
              className={`relative aspect-[16/9] overflow-hidden rounded-[14px] border-2 ${
                promo.imageId === img.id ? "border-[#E3A008]" : "border-[#ECE7E0]"
              } ${adminFocus}`}
            >
              <img
                src={`data:${img.mimeType};base64,${img.data}`}
                alt=""
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
              />
              {promo.imageId === img.id && (
                <span className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#E3A008] text-[#1F1B16]">
                  <Check className="h-3 w-3" />
                </span>
              )}
            </button>
          ))}
        </div>
      )}
      <AdminImageArea className="aspect-[16/9] w-full shrink-0">
        {preview ? (
          <img src={preview} alt="Prévia do banner" className="h-full w-full object-cover" />
        ) : (
          <span className="text-[13px] font-extrabold text-[#5A3A00]">Nenhum banner selecionado</span>
        )}
      </AdminImageArea>
    </>
  )

  /* ------------------------ Peças desktop (>= 1024px) ------------------------ */

  const formatPrice = (value: number) => `R$ ${value.toFixed(2).replace(".", ",")}`

  const renderDesktopBannerPicker = <T extends SuperPromo | ItemPromo>(
    promo: T,
    setPromo: React.Dispatch<React.SetStateAction<T>>,
    preview: string | null | undefined,
    idPrefix: string,
    urlPlaceholder: string,
  ) => (
    <div className="flex flex-col gap-3">
      <AdminSegmented
        ariaLabel="Origem do banner"
        value={promo.useUrl ? "url" : "gallery"}
        onChange={(value) => setPromo((prev) => ({ ...prev, useUrl: value === "url" }))}
        options={[
          { value: "gallery", label: "Galeria de banners" },
          { value: "url", label: "Link / URL externa" },
        ]}
      />
      {promo.useUrl ? (
        <AdminField
          label="Link da imagem"
          htmlFor={`${idPrefix}-durl`}
          hint="Insira um link direto de imagem (JPG, PNG ou WebP)."
        >
          <input
            id={`${idPrefix}-durl`}
            type="url"
            value={promo.imageUrl || ""}
            onChange={(e) => setPromo((prev) => ({ ...prev, imageUrl: e.target.value }))}
            placeholder={urlPlaceholder}
            className={adminInputClass}
          />
        </AdminField>
      ) : loadingImages ? (
        <div role="status" aria-label="Carregando galeria" className="grid grid-cols-3 gap-2.5">
          {[0, 1, 2].map((i) => (
            <AdminSkeleton key={i} className="aspect-[16/9] rounded-[14px]" />
          ))}
        </div>
      ) : (
        <div className="grid max-h-52 grid-cols-3 gap-2.5 overflow-y-auto p-0.5">
          <button
            type="button"
            aria-pressed={!promo.imageId}
            onClick={() => setPromo((prev) => ({ ...prev, imageId: undefined }))}
            className={cn(
              "flex aspect-[16/9] flex-col items-center justify-center gap-1 rounded-[14px] border-2 bg-white text-[11px] font-bold transition-colors",
              !promo.imageId ? "border-[#E3A008] bg-[#E3A008]/[0.08] text-[#A16207]" : "border-[#ECE7E0] text-[#6B6157] hover:border-[#E3A008]/50",
              desktopFocus,
            )}
          >
            <X aria-hidden className="h-4 w-4" />
            Sem banner
          </button>
          {promoImages.map((img) => (
            <button
              key={img.id}
              type="button"
              aria-pressed={promo.imageId === img.id}
              aria-label={img.name}
              title={img.name}
              onClick={() => setPromo((prev) => ({ ...prev, imageId: img.id }))}
              className={cn(
                "relative aspect-[16/9] overflow-hidden rounded-[14px] border-2 transition-colors",
                promo.imageId === img.id ? "border-[#E3A008]" : "border-[#ECE7E0] hover:border-[#E3A008]/50",
                desktopFocus,
              )}
            >
              <img
                src={`data:${img.mimeType};base64,${img.data}`}
                alt=""
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
              />
              {promo.imageId === img.id && (
                <span className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#E3A008] text-[#1F1B16]">
                  <Check aria-hidden className="h-3 w-3" />
                </span>
              )}
            </button>
          ))}
        </div>
      )}
      <div className="flex flex-col gap-1.5">
        <p className="text-[11px] font-bold text-[#6B6157]">Pré-visualização do banner</p>
        <AdminImageArea className="aspect-[16/7] w-full">
          {preview ? (
            <img src={preview} alt="Prévia do banner" className="h-full w-full object-cover" />
          ) : (
            <span className="flex flex-col items-center gap-1 text-[12px] font-extrabold text-[#5A3A00]">
              <ImageIcon aria-hidden className="h-6 w-6" />
              Nenhum banner selecionado
            </span>
          )}
        </AdminImageArea>
      </div>
    </div>
  )

  const renderDesktopCampaignCard = (card: {
    kicker: string
    badges: string[]
    title: string
    active: boolean
    onToggle: () => void
    description: React.ReactNode
    preview: string | null | undefined
    previewIcon: typeof Zap
    previewTitle: string
    previewHint: string
    previewLabel: string
    previewValue: string
    previewTag: string
    chips: { icon: typeof Zap; label: string }[]
    buttonLabel: string
    onConfigure: () => void
  }) => {
    const PreviewIcon = card.previewIcon
    return (
      <DesktopCard padded={false} className="flex min-w-0 flex-col overflow-hidden">
        <div className="relative aspect-[16/7] w-full overflow-hidden bg-gradient-to-br from-[#C1440E] to-[#E3A008]">
          {card.preview ? (
            <img
              src={card.preview}
              alt={`Banner de ${card.title}`}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover"
              onError={(e) => {
                e.currentTarget.style.display = "none"
              }}
            />
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center text-white/90">
              <PreviewIcon aria-hidden className="mb-2 h-9 w-9 text-white/80" />
              <p className="text-[17px] font-extrabold">{card.previewTitle}</p>
              <p className="mt-0.5 max-w-xs text-[12px] font-medium text-white/80">{card.previewHint}</p>
            </div>
          )}
          <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
          <div className="absolute inset-x-4 top-4 flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 rounded-full border border-white/20 bg-black/55 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wide text-white">
              <PreviewIcon aria-hidden className="h-3 w-3 text-[#FFC53D]" />
              {card.kicker}
            </span>
            <span
              className={cn(
                "rounded-full px-3 py-1 text-[11px] font-extrabold tracking-wide",
                card.active ? "bg-[#15803D] text-white" : "bg-black/60 text-white/80",
              )}
            >
              {card.active ? "ATIVA NA LOJA" : "PAUSADA"}
            </span>
          </div>
          <div className="absolute inset-x-4 bottom-3 flex items-end justify-between gap-3 text-white">
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wide text-[#FFE3B0]">{card.previewLabel}</p>
              <p className="truncate text-[24px] font-extrabold leading-tight tabular-nums">{card.previewValue}</p>
            </div>
            <span className="shrink-0 rounded-[10px] border border-white/15 bg-white/20 px-2.5 py-1 text-[11px] font-bold">
              {card.previewTag}
            </span>
          </div>
        </div>

        <div className="flex flex-1 flex-col gap-3 p-5">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="mb-1.5 flex flex-wrap gap-1.5">
                {card.badges.map((b, i) => (
                  <DesktopPill key={b} tone={i === 0 ? "amberText" : "neutral"}>
                    {b}
                  </DesktopPill>
                ))}
              </div>
              <h2 className="text-[20px] font-extrabold tracking-[-0.01em] text-[#1F1B16]">{card.title}</h2>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1">
              <AdminSwitch
                checked={card.active}
                onCheckedChange={card.onToggle}
                disabled={isUpdatingPromo}
                label={`${card.title} ativa`}
              />
              <span className="text-[11px] font-bold uppercase text-[#9C9188]">{card.active ? "Ativo" : "Inativo"}</span>
            </div>
          </div>

          <p className="text-[13px] font-medium leading-relaxed text-[#6B6157]">{card.description}</p>

          <div className="flex flex-wrap gap-2 border-t border-[#ECE7E0] pt-3">
            {card.chips.map((chip) => (
              <span
                key={chip.label}
                className="inline-flex items-center gap-1.5 rounded-[12px] bg-[#1F1B16]/[0.05] px-3 py-1.5 text-[12px] font-bold text-[#1F1B16]"
              >
                <chip.icon aria-hidden className="h-3.5 w-3.5 text-[#A16207]" />
                {chip.label}
              </span>
            ))}
          </div>

          <DesktopButton className="mt-auto w-full" onClick={card.onConfigure}>
            <Sliders aria-hidden className="h-4 w-4" /> {card.buttonLabel}
          </DesktopButton>
        </div>
      </DesktopCard>
    )
  }
  const mobileScreen = (
    <AdminScreen
      header={
        <AdminHeader
          variant="inner"
          backHref={ADMIN_MORE_HREF}
          backLabel="Voltar para Mais"
          kicker="Ofertas e banners"
          title="Promoções"
          action={
            <AdminHeaderAction
              icon={Plus}
              label="Novo banner"
              primary
              onClick={() => setBannerCreateSignal((n) => n + 1)}
            />
          }
        />
      }
    >
      {loadError && (
        <AdminErrorBanner
          title="Não foi possível carregar tudo"
          description="Verifique sua conexão antes de alterar as promoções."
          onRetry={handleSyncAll}
        />
      )}
      <div className="grid grid-cols-3 gap-2.5">
        <AdminStatCard
          compact
          label="Status"
          tone={totalActivePromos > 0 ? "green" : "neutral"}
          value={<span className="text-[18px]">{totalActivePromos > 0 ? `${totalActivePromos} ativa(s)` : "Pausadas"}</span>}
        />
        <AdminStatCard compact label="Campanhas" value={2} />
        <AdminStatCard
          compact
          label="Em oferta"
          tone="amberText"
          value={superPromo.isActive ? <span className="text-[18px]">Todas</span> : promoProducts.length}
          detail={superPromo.isActive ? "Batatas" : undefined}
        />
      </div>
      <p className="text-[11px] font-medium text-[#9C9188]">Conversão estimada: — (sem dados suficientes)</p>

      <AdminHomeBannersSection createSignal={bannerCreateSignal} />

      {renderCampaignCard({
        title: "Super promoção",
        active: superPromo.isActive,
        onToggle: handleToggleSuperPromo,
        value: `R$ ${superPromo.price.toFixed(2).replace(".", ",")}`,
        valueClass: "text-[#C1440E]",
        detail: "Preço único · Todas as Batatas Recheadas",
        description:
          "Aplica o preço promocional a todas as batatas recheadas da loja, sem selecionar produtos individuais.",
        preview: superPromoPreview,
        buttonLabel: "Configurar campanha e banner",
        onConfigure: () => setIsSuperPromoModalOpen(true),
      })}
      {renderCampaignCard({
        title: "Ofertas selecionadas",
        active: itemPromo.isActive,
        onToggle: handleToggleItemPromo,
        value: `${promoProducts.length} pratos`,
        valueClass: "text-[#1F1B16]",
        detail: "Descontos individuais",
        description: "Escolha produtos do cardápio e atribua um valor promocional para cada um.",
        preview: itemPromoPreview,
        buttonLabel: "Gerenciar produtos e banner",
        onConfigure: () => setIsItemPromoModalOpen(true),
      })}

      <GlassCard>
        <h3 className="text-[14px] font-extrabold">Como as promoções aparecem no site e app?</h3>
        <p className="text-[12px] font-medium leading-relaxed text-[#6B6157]">
          Quando ativadas, as campanhas exibem o banner correspondente na página inicial e atualizam as etiquetas de
          preço com o valor promocional e o preço original riscado.
        </p>
        <AdminButton variant="ghost" onClick={() => window.open("/", "_blank")}>
          <Eye className="h-4 w-4" /> Ver cardápio ao vivo
        </AdminButton>
      </GlassCard>

      <AdminButton onClick={handleSyncAll}>
        <RefreshCw className="h-4 w-4" /> Sincronizar todas as configurações
      </AdminButton>
    </AdminScreen>
  )

  return (
    <>
      {!isDesktop ? (
        mobileScreen
      ) : (
    <DesktopPage>
      <DesktopPageHeader
        kicker="Portal de Campanhas & Banners"
        title="Central de Promoções"
        subtitle="Atraia clientes e aumente o ticket médio com banners na página inicial e preços especiais."
        actions={
          <>
            <DesktopButton
              variant="ghost"
              disabled={syncing}
              onClick={async () => {
                setSyncing(true)
                await handleSyncAll()
                setSyncing(false)
              }}
            >
              <RefreshCw
                aria-hidden
                className={cn("h-4 w-4 text-[#A16207]", syncing && "animate-spin motion-reduce:animate-none")}
              />
              {syncing ? "Atualizando..." : "Atualizar dados"}
            </DesktopButton>
            <DesktopButton onClick={() => setBannerCreateSignal((n) => n + 1)}>
              <Plus aria-hidden className="h-4 w-4" /> Novo banner
            </DesktopButton>
          </>
        }
      />

      {/* Métricas rápidas */}
      <div className="grid grid-cols-4 gap-5">
        <DesktopStatCard label="Campanhas" value={2} detail="Super promoção e ofertas selecionadas" icon={Megaphone} />
        <DesktopStatCard
          label="Status geral"
          value={totalActivePromos > 0 ? `${totalActivePromos} ativa(s)` : "Pausadas"}
          valueTone={totalActivePromos > 0 ? "green" : "neutral"}
          detail={totalActivePromos > 0 ? "Promoções no ar agora" : "Nenhuma promoção no ar"}
          icon={CheckCircle2}
          iconTone={totalActivePromos > 0 ? "green" : "neutral"}
        />
        <DesktopStatCard
          label="Itens em oferta"
          value={loadingProducts ? "—" : superPromo.isActive ? "Todas Batatas" : promoProducts.length}
          valueTone="amber"
          detail={superPromo.isActive ? "Preço único ativo" : "Pratos com desconto individual"}
          icon={Tag}
          iconTone="amber"
        />
        <DesktopStatCard
          label="Conversão estimada"
          value="—"
          detail="Sem dados suficientes"
          icon={Percent}
          iconTone="blue"
        />
      </div>

      {isOffline && (
        <DesktopNotice
          tone="offline"
          title="Você está sem internet"
          description="As promoções podem estar desatualizadas e as alterações só serão salvas quando a conexão voltar."
        />
      )}
      {loadError && (
        <DesktopNotice
          tone="error"
          title="Não foi possível carregar tudo"
          description="Verifique sua conexão antes de alterar as promoções."
          onRetry={handleSyncAll}
        />
      )}

      {/* Cartões das campanhas */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        {renderDesktopCampaignCard({
          kicker: "Super Promoção",
          badges: ["CAMPANHA EM MASSA", "PREÇO FIXO"],
          title: "Super Promoção de Batatas",
          active: superPromo.isActive,
          onToggle: handleToggleSuperPromo,
          description: (
            <>
              Aplica o preço promocional de <strong className="text-[#1F1B16]">{formatPrice(superPromo.price)}</strong> a{" "}
              <strong className="text-[#1F1B16]">todas as batatas recheadas</strong> da loja simultaneamente, sem
              necessidade de selecionar produtos individuais.
            </>
          ),
          preview: superPromoPreview,
          previewIcon: Zap,
          previewTitle: "Banner da Super Promoção",
          previewHint: 'Nenhuma imagem definida. Clique em "Configurar" para adicionar um banner chamativo.',
          previewLabel: "Preço promocional único",
          previewValue: formatPrice(superPromo.price),
          previewTag: "Todas as Batatas",
          chips: [
            { icon: ShoppingBag, label: "Batatas Recheadas" },
            { icon: Tag, label: `${formatPrice(superPromo.price)} / unidade` },
            { icon: ImageIcon, label: superPromoPreview ? "Com banner ativo" : "Sem imagem" },
          ],
          buttonLabel: "Configurar campanha & banner",
          onConfigure: () => setIsSuperPromoModalOpen(true),
        })}
        {renderDesktopCampaignCard({
          kicker: "Ofertas Selecionadas",
          badges: ["DESCONTO INDIVIDUAL", "PRATOS SELECIONADOS"],
          title: "Promoção de Itens Específicos",
          active: itemPromo.isActive,
          onToggle: handleToggleItemPromo,
          description:
            "Escolha produtos do cardápio e atribua valores promocionais específicos para cada um. Ideal para ofertas de pratos favoritos e macarrões.",
          preview: itemPromoPreview,
          previewIcon: Tag,
          previewTitle: "Banner de Ofertas Selecionadas",
          previewHint: "Nenhuma imagem definida. Personalize o banner de destaque dos pratos em oferta.",
          previewLabel: "Produtos participantes",
          previewValue: `${promoProducts.length} itens com desconto`,
          previewTag: "Descontos individuais",
          chips: [
            { icon: Percent, label: `${promoProducts.length} pratos configurados` },
            { icon: ImageIcon, label: itemPromoPreview ? "Com banner ativo" : "Sem imagem" },
          ],
          buttonLabel: "Gerenciar produtos & banner",
          onConfigure: () => setIsItemPromoModalOpen(true),
        })}
      </div>

      {/* Como aparece no site e app */}
      <DesktopCard className="flex-row items-center gap-4">
        <DesktopIconChip icon={Sparkles} size={44} />
        <div className="min-w-0 flex-1">
          <h3 className="text-[15px] font-extrabold text-[#1F1B16]">Como as promoções aparecem no site e app?</h3>
          <p className="mt-0.5 text-[13px] font-medium leading-relaxed text-[#6B6157]">
            Quando ativadas, as campanhas exibem o banner correspondente na página inicial e atualizam as etiquetas de
            preço com o valor promocional e o preço original riscado.
          </p>
        </div>
        <DesktopButton variant="ghost" onClick={() => window.open("/", "_blank")}>
          <Eye aria-hidden className="h-4 w-4" /> Ver cardápio ao vivo
        </DesktopButton>
      </DesktopCard>

      {/* Banners promocionais da Home (sincronizado com o App) */}
      <AdminHomeBannersSection createSignal={bannerCreateSignal} />
    </DesktopPage>
      )}

      {/* ─────────────────────────────────────────────────────────────
          MODAL 1: CONFIGURAÇÃO DA SUPER PROMOÇÃO (iFood Portal Standard)
      ─────────────────────────────────────────────────────────────── */}
      <AdminSheet
        open={isSuperPromoModalOpen}
        onOpenChange={setIsSuperPromoModalOpen}
        title="Super promoção"
        subtitle="Preço único em todas as batatas"
        footer={
          <>
            <AdminSheetButton variant="ghost" onClick={() => setIsSuperPromoModalOpen(false)}>
              Cancelar
            </AdminSheetButton>
            <AdminSheetButton onClick={handleSaveSuperPromoModal} disabled={isUpdatingPromo}>
              {isUpdatingPromo ? "Salvando..." : "Salvar"}
            </AdminSheetButton>
          </>
        }
        desktop={
          <DesktopModalContent
            title="Configurar Super Promoção"
            subtitle="Preço fixo aplicado automaticamente a todas as batatas recheadas do cardápio"
            footer={
              <>
                <DesktopModalButton variant="ghost" onClick={() => setIsSuperPromoModalOpen(false)}>
                  Cancelar
                </DesktopModalButton>
                <DesktopModalButton onClick={handleSaveSuperPromoModal} disabled={isUpdatingPromo}>
                  <Save aria-hidden className="h-4 w-4" />
                  {isUpdatingPromo ? "Salvando..." : "Salvar alterações"}
                </DesktopModalButton>
              </>
            }
          >
            <div className="grid grid-cols-2 gap-6">
              <div className="flex min-w-0 flex-col gap-4">
                <DesktopModalSectionLabel>Campanha</DesktopModalSectionLabel>
                <DesktopSwitchRow
                  label="Status da campanha"
                  hint="Ativa ou pausa a promoção na loja"
                  checked={superPromo.isActive}
                  onCheckedChange={(val) => setSuperPromo((prev) => ({ ...prev, isActive: val }))}
                />
                <AdminField label="Preço promocional único (R$)" htmlFor="sp-dprice">
                  <div className="relative">
                    <span
                      aria-hidden
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[15px] font-extrabold text-[#9C9188]"
                    >
                      R$
                    </span>
                    <input
                      id="sp-dprice"
                      type="number"
                      inputMode="decimal"
                      step="0.01"
                      min="0"
                      value={superPromo.price}
                      onChange={(e) => setSuperPromo((prev) => ({ ...prev, price: parseFloat(e.target.value) || 0 }))}
                      className={`${adminInputClass} min-h-14 pl-11 text-[20px] font-extrabold tabular-nums`}
                    />
                  </div>
                </AdminField>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-bold text-[#9C9188]">Sugestões:</span>
                  {[23.9, 24.9, 26.0, 27.9].map((p) => (
                    <button
                      key={p}
                      type="button"
                      aria-pressed={superPromo.price === p}
                      onClick={() => setSuperPromo((prev) => ({ ...prev, price: p }))}
                      className={cn(
                        "h-9 rounded-full px-3.5 text-[12px] font-bold tabular-nums transition-colors",
                        superPromo.price === p
                          ? "bg-[#1F1B16] text-white"
                          : "border border-[#ECE7E0] bg-white text-[#6B6157] hover:text-[#1F1B16]",
                        desktopFocus,
                      )}
                    >
                      {formatPrice(p)}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex min-w-0 flex-col gap-4">
                <DesktopModalSectionLabel>Banner de destaque</DesktopModalSectionLabel>
                {renderDesktopBannerPicker(
                  superPromo,
                  setSuperPromo,
                  superPromoPreview,
                  "sp",
                  "https://exemplo.com/banner-promocao.jpg",
                )}
              </div>
            </div>
          </DesktopModalContent>
        }
      >
        <AdminSwitchRow
          label="Ativar na loja"
          checked={superPromo.isActive}
          onCheckedChange={(val) => setSuperPromo((prev) => ({ ...prev, isActive: val }))}
        />
        <AdminField label="Preço promocional (R$)" htmlFor="sp-price">
          <input
            id="sp-price"
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0"
            value={superPromo.price}
            onChange={(e) => setSuperPromo((prev) => ({ ...prev, price: parseFloat(e.target.value) || 0 }))}
            className={adminInputClass}
          />
        </AdminField>
        <AdminSegmented
          className="shrink-0"
          ariaLabel="Sugestões de preço"
          value={String(superPromo.price)}
          onChange={(value) => setSuperPromo((prev) => ({ ...prev, price: Number(value) }))}
          options={[23.9, 24.9, 26, 27.9].map((p) => ({ value: String(p), label: p.toFixed(2).replace(".", ",") }))}
        />
        {renderBannerPicker(superPromo, setSuperPromo, superPromoPreview, "sp")}
      </AdminSheet>

      {/* ─────────────────────────────────────────────────────────────
          MODAL 2: CONFIGURAÇÃO DA PROMOÇÃO DE ITENS (iFood Portal Standard)
      ─────────────────────────────────────────────────────────────── */}
      <AdminSheet
        open={isItemPromoModalOpen}
        onOpenChange={setIsItemPromoModalOpen}
        title="Ofertas em pratos"
        subtitle="Descontos individuais"
        footer={
          <>
            <AdminSheetButton variant="ghost" onClick={() => setIsItemPromoModalOpen(false)}>
              Cancelar
            </AdminSheetButton>
            <AdminSheetButton onClick={handleSaveItemPromo} disabled={isUpdatingPromo}>
              {isUpdatingPromo ? "Salvando..." : "Salvar produtos e banner"}
            </AdminSheetButton>
          </>
        }
        desktop={
          <DesktopModalContent
            title="Gerenciar ofertas em pratos selecionados"
            subtitle="Selecione os produtos e defina os preços promocionais individuais"
            footer={
              <>
                <DesktopModalButton variant="ghost" onClick={() => setIsItemPromoModalOpen(false)}>
                  Cancelar
                </DesktopModalButton>
                <DesktopModalButton onClick={handleSaveItemPromo} disabled={isUpdatingPromo}>
                  <Save aria-hidden className="h-4 w-4" />
                  {isUpdatingPromo ? "Salvando..." : "Salvar produtos e banner"}
                </DesktopModalButton>
              </>
            }
          >
            <div className="grid grid-cols-2 gap-6">
              <div className="flex min-w-0 flex-col gap-4">
                <DesktopModalSectionLabel>Promoção</DesktopModalSectionLabel>
                <DesktopSwitchRow
                  label="Status da promoção de itens"
                  hint="Ativa ou pausa o desconto dos itens selecionados"
                  checked={itemPromo.isActive}
                  onCheckedChange={(val) => setItemPromo((prev) => ({ ...prev, isActive: val }))}
                />
              </div>
              <div className="flex min-w-0 flex-col gap-4">
                <DesktopModalSectionLabel>Banner da promoção de itens</DesktopModalSectionLabel>
                {renderDesktopBannerPicker(
                  itemPromo,
                  setItemPromo,
                  itemPromoPreview,
                  "ip",
                  "https://exemplo.com/banner-itens.jpg",
                )}
              </div>
            </div>

            {/* Seletor de produtos com busca e filtro */}
            <div className="flex flex-col gap-3 border-t border-[#ECE7E0] pt-4">
              <DesktopModalSectionLabel aside="Marque os pratos e ajuste o preço promocional">
                Produtos e preços ({promoProducts.length} selecionados)
              </DesktopModalSectionLabel>
              <div className="flex items-center gap-3">
                <DesktopChips
                  className="min-w-0 flex-1"
                  ariaLabel="Categoria dos pratos"
                  value={categoryFilter}
                  onChange={setCategoryFilter}
                  options={[{ value: "todos", label: "Todos" }, ...categories.map((c) => ({ value: c.slug, label: c.name }))]}
                />
                <AdminSearchField
                  className="w-[280px] shrink-0"
                  value={searchFilter}
                  onChange={setSearchFilter}
                  placeholder="Buscar prato por nome..."
                />
              </div>

              {loadingProducts ? (
                <div role="status" aria-label="Carregando pratos" className="grid grid-cols-2 gap-2.5">
                  {[0, 1, 2, 3].map((i) => (
                    <AdminSkeleton key={i} className="h-[68px] rounded-[18px]" />
                  ))}
                </div>
              ) : eligibleProducts.length === 0 ? (
                <DesktopEmptyState
                  icon={Search}
                  title="Nenhum prato encontrado"
                  description="Ajuste a busca ou a categoria."
                  action={
                    <DesktopButton
                      variant="ghost"
                      onClick={() => {
                        setSearchFilter("")
                        setCategoryFilter("todos")
                      }}
                    >
                      Limpar filtros
                    </DesktopButton>
                  }
                />
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  {eligibleProducts.map((product) => {
                    const promoItem = promoProducts.find((p) => p.productId === product.id)
                    const isSelected = !!promoItem
                    const categoryName =
                      categories.find((c) =>
                        matchProductToCategory(
                          product as Product & { category_id?: string | null; categoryId?: string | null },
                          c,
                        ),
                      )?.name || product.category
                    return (
                      <div
                        key={product.id}
                        className={cn(
                          "flex min-h-[68px] items-center gap-3 rounded-[18px] border-[1.5px] p-3 transition-colors",
                          isSelected ? "border-[#E3A008] bg-[#E3A008]/[0.08]" : "border-[#ECE7E0] bg-white/80",
                        )}
                      >
                        <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => (isSelected ? handleRemoveProduct(product.id) : handleAddProduct(product))}
                            className="h-5 w-5 shrink-0 cursor-pointer accent-[#E3A008]"
                          />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[13px] font-extrabold text-[#1F1B16]">{product.name}</span>
                            <span className="mt-0.5 flex items-center gap-2">
                              <s className="text-[12px] font-medium tabular-nums text-[#9C9188]">
                                R$ {Number(product.price).toFixed(2).replace(".", ",")}
                              </s>
                              <DesktopPill tone="neutral" className="uppercase">
                                {categoryName}
                              </DesktopPill>
                            </span>
                          </span>
                        </label>
                        {promoItem && (
                          <div className="flex shrink-0 items-center gap-2">
                            <span className="text-[12px] font-bold text-[#A16207]">R$</span>
                            <input
                              type="number"
                              inputMode="decimal"
                              step="0.01"
                              min="0"
                              aria-label={`Preço promocional de ${product.name}`}
                              value={promoItem.promoPrice}
                              onChange={(e) => handleUpdatePromoPrice(product.id, parseFloat(e.target.value) || 0)}
                              className={`${adminInputClass} min-h-10 w-24 px-2 py-2 text-center font-extrabold tabular-nums`}
                            />
                            <DesktopButton
                              variant="danger"
                              icon
                              aria-label={`Remover ${product.name}`}
                              title="Remover da promoção"
                              onClick={() => handleRemoveProduct(product.id)}
                            >
                              <Trash2 aria-hidden className="h-4 w-4" />
                            </DesktopButton>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </DesktopModalContent>
        }
      >
        <AdminSwitchRow
          label="Ativar na loja"
          checked={itemPromo.isActive}
          onCheckedChange={(val) => setItemPromo((prev) => ({ ...prev, isActive: val }))}
        />
        {renderBannerPicker(itemPromo, setItemPromo, itemPromoPreview, "ip")}
        <p className="text-[11px] font-bold text-[#6B6157]">
          Produtos e preços ({promoProducts.length} selecionados)
        </p>
        <AdminChips
          ariaLabel="Categoria dos pratos"
          value={categoryFilter}
          onChange={setCategoryFilter}
          options={[{ value: "todos", label: "Todos" }, ...categories.map((c) => ({ value: c.slug, label: c.name }))]}
        />
        <AdminSearchField
          className="shrink-0"
          value={searchFilter}
          onChange={setSearchFilter}
          placeholder="Buscar prato por nome..."
        />
        {loadingProducts ? (
          <AdminSkeleton className="h-[60px] shrink-0" />
        ) : eligibleProducts.length === 0 ? (
          <AdminEmptyState
            icon={Search}
            title="Nenhum prato encontrado"
            description="Ajuste a busca ou a categoria."
            action={
              <AdminButton
                variant="ghost"
                onClick={() => {
                  setSearchFilter("")
                  setCategoryFilter("todos")
                }}
              >
                Limpar filtros
              </AdminButton>
            }
          />
        ) : (
          eligibleProducts.map((product) => {
            const promoItem = promoProducts.find((p) => p.productId === product.id)
            return (
              <AdminSheetBlock key={product.id} className="shrink-0">
                <label className="flex min-h-9 items-center gap-3">
                  <input
                    type="checkbox"
                    checked={!!promoItem}
                    onChange={() => (promoItem ? handleRemoveProduct(product.id) : handleAddProduct(product))}
                    className="h-5 w-5 shrink-0 accent-[#E3A008]"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-extrabold">{product.name}</span>
                    <span className="block text-[11px] font-medium text-[#9C9188]">
                      <s>R$ {Number(product.price).toFixed(2)}</s> ·{" "}
                      {categories.find((c) =>
                        matchProductToCategory(
                          product as Product & { category_id?: string | null; categoryId?: string | null },
                          c,
                        ),
                      )?.name || product.category}
                    </span>
                  </span>
                </label>
                {promoItem && (
                  <div className="flex items-center gap-2">
                    <span className="shrink-0 text-[12px] font-bold text-[#A16207]">Promo R$</span>
                    <input
                      type="number"
                      inputMode="decimal"
                      step="0.01"
                      min="0"
                      aria-label={`Preço promocional de ${product.name}`}
                      value={promoItem.promoPrice}
                      onChange={(e) => handleUpdatePromoPrice(product.id, parseFloat(e.target.value) || 0)}
                      className={adminInputClass}
                    />
                    <AdminButton
                      variant="danger"
                      className="shrink-0 px-3"
                      aria-label={`Remover ${product.name}`}
                      onClick={() => handleRemoveProduct(product.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </AdminButton>
                  </div>
                )}
              </AdminSheetBlock>
            )
          })
        )}
      </AdminSheet>
    </>
  )
}