"use client"

import { appToast } from "@/lib/app-toast"
import { toast } from "sonner"

import type React from "react"
import { useEffect, useState, useMemo } from "react"
import { useAuth } from "@/lib/auth-context"
import { useRouter } from "next/navigation"
import { AdminScreenSkeleton } from "@/components/admin/admin-screen-skeleton"
import { useAdminIsDesktop } from "@/components/admin/admin-kit"
import { AdminSheet, AdminSheetBlock, AdminSheetButton } from "@/components/admin/admin-sheet"
import { AdicionalSheetForm, ProductSheetForm, ProdutosMobile } from "./produtos-mobile"
import {
  DesktopModal,
  DesktopModalButton,
  DesktopModalContent,
} from "@/components/admin/admin-desktop-kit"
import { AdicionalDesktopForm, ProductDesktopForm, ProdutosDesktop } from "./produtos-desktop"
import { Flame, Sparkles, Droplets, Layers } from "lucide-react"
import { useAdminHeaderSearch } from "@/components/admin/admin-header-search-context"
import { productsManager, type Product, type Adicional } from "@/lib/products-db"
import { adicionaisManager } from "@/lib/adicionais-manager"
import { fetchCategoriesFromDb, DEFAULT_CATEGORIES, type Category } from "@/lib/categories-db"
import { normalizeLegacyCategorySlug } from "@/lib/category-icons"
import { CategoryFormModal } from "@/components/admin/categories/category-form-modal"
import { isAdmin as checkIsAdminRole } from "@/lib/supabase/admin"

const DEFAULT_PRODUCT_CATEGORIES: Category[] = DEFAULT_CATEGORIES.filter(
  (c) => c.kind === "product_category",
).sort((a, b) => a.menu_order - b.menu_order)

type ProductWithCategoryId = Product & { category_id?: string | null; categoryId?: string | null }

const getProductCategoryId = (product: Product): string | null => {
  const extended = product as ProductWithCategoryId
  return extended.categoryId ?? extended.category_id ?? null
}

const getPersistedCategoryId = (category?: Category | null): string | null => {
  if (!category?.id || category.id.startsWith("default-")) return null
  return category.id
}

const ADICIONAL_CATEGORIAS = [
  { key: "proteinas", label: "Proteínas Extra", icon: Flame, color: "bg-red-50 text-red-700 border-red-200" },
  { key: "queijos", label: "Queijos e Recheios", icon: Sparkles, color: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  { key: "molhos", label: "Molhos e Cremes", icon: Droplets, color: "bg-amber-50 text-amber-700 border-amber-200" },
  { key: "complementos", label: "Complementos", icon: Layers, color: "bg-purple-50 text-purple-700 border-purple-200" },
]

import { getAdicionalCategory } from "./adicionalUtils"

export default function AdminProdutosPage() {
  const { user, loading } = useAuth()
  const router = useRouter()
  const isDesktop = useAdminIsDesktop()
  const [productsStatus, setProductsStatus] = useState<"loading" | "ready" | "error">("loading")
  const [isAdmin, setIsAdmin] = useState(false)
  const [products, setProducts] = useState<Product[]>([])
  const [adicionais, setAdicionais] = useState<Adicional[]>([])
  const [categories, setCategories] = useState<Category[]>(DEFAULT_PRODUCT_CATEGORIES)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [editingAdicional, setEditingAdicional] = useState<Adicional | null>(null)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isAdicionalDialogOpen, setIsAdicionalDialogOpen] = useState(false)
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false)
  const [isOffline, setIsOffline] = useState(false)
  const [pendingDelete, setPendingDelete] = useState<
    | { type: "product"; id: string }
    | { type: "adicional"; id: string }
    | null
  >(null)
  const [activeTab, setActiveTab] = useState<string>("todos")
  const { query: searchQuery, setQuery: setSearchQuery } = useAdminHeaderSearch({
    placeholder: "Buscar item...",
    ariaLabel: "Buscar produtos ou adicionais",
  })

  // Form states for products
  const [formName, setFormName] = useState("")
  const [formDescription, setFormDescription] = useState("")
  const [formPrice, setFormPrice] = useState("")
  const [formOriginalPrice, setFormOriginalPrice] = useState("")
  const [formDiscountPercentage, setFormDiscountPercentage] = useState("")
  const [formBadgeText, setFormBadgeText] = useState("")
  const [formIsFeatured, setFormIsFeatured] = useState(false)
  const [pricingWarning, setPricingWarning] = useState<string | null>(null)
  const [formImage, setFormImage] = useState("")
  const [formCategory, setFormCategory] = useState<string>(DEFAULT_PRODUCT_CATEGORIES[0]?.slug ?? "batata")
  const [formCategoryId, setFormCategoryId] = useState<string | null>(null)
  const [selectedAdicionais, setSelectedAdicionais] = useState<string[]>([])

  // Form states for adicionais
  const [formAdicionalName, setFormAdicionalName] = useState("")
  const [formAdicionalPrice, setFormAdicionalPrice] = useState("")
  const [formAdicionalCategoria, setFormAdicionalCategoria] = useState("proteinas")

  // Sincronização reativa bidirecional sem loop infinito
  const handleFinalPriceChange = (val: string) => {
    setFormPrice(val)
    const p = parseFloat(val.replace(",", "."))
    const o = parseFloat(formOriginalPrice.replace(",", "."))

    if (!isNaN(p) && p > 0 && !isNaN(o) && o > 0) {
      if (o > p) {
        setPricingWarning(null)
        const pct = Math.round(((o - p) / o) * 100)
        setFormDiscountPercentage(pct.toString())
      } else {
        setPricingWarning("O preço riscado (De) deve ser maior que o preço final.")
        setFormDiscountPercentage("")
      }
    } else if (isNaN(o) && formDiscountPercentage.trim()) {
      const pct = parseFloat(formDiscountPercentage.replace(",", "."))
      if (!isNaN(pct) && pct > 0 && pct < 100 && !isNaN(p) && p > 0) {
        const calculatedOriginal = p / (1 - pct / 100)
        setFormOriginalPrice(calculatedOriginal.toFixed(2))
        setPricingWarning(null)
      }
    }
  }

  const handleOriginalPriceChange = (val: string) => {
    setFormOriginalPrice(val)
    if (!val.trim()) {
      setFormDiscountPercentage("")
      setPricingWarning(null)
      return
    }

    const o = parseFloat(val.replace(",", "."))
    const p = parseFloat(formPrice.replace(",", "."))

    if (isNaN(o)) return

    if (!isNaN(p) && p > 0) {
      if (o > p) {
        setPricingWarning(null)
        const pct = Math.round(((o - p) / o) * 100)
        setFormDiscountPercentage(pct.toString())
      } else {
        setPricingWarning(
          `O preço riscado (De: R$ ${o.toFixed(2).replace(".", ",")}) deve ser maior que o preço final (Por: R$ ${p.toFixed(2).replace(".", ",")}).`,
        )
        setFormDiscountPercentage("")
      }
    } else {
      setPricingWarning(null)
    }
  }

  const handleDiscountPercentageChange = (val: string) => {
    setFormDiscountPercentage(val)
    if (!val.trim()) {
      setFormOriginalPrice("")
      setPricingWarning(null)
      return
    }

    const pct = parseFloat(val.replace(",", "."))
    const p = parseFloat(formPrice.replace(",", "."))

    if (isNaN(pct) || pct <= 0) {
      setFormOriginalPrice("")
      setPricingWarning(null)
      return
    }

    if (pct >= 100) {
      setPricingWarning("O desconto percentual deve ser menor que 100%.")
      return
    }

    if (!isNaN(p) && p > 0) {
      const calculatedOriginal = p / (1 - pct / 100)
      setFormOriginalPrice(calculatedOriginal.toFixed(2))
      setPricingWarning(null)
    }
  }

  useEffect(() => {
    const syncOnlineStatus = () => {
      setIsOffline(typeof navigator !== "undefined" && !navigator.onLine)
    }
    syncOnlineStatus()
    window.addEventListener("online", syncOnlineStatus)
    window.addEventListener("offline", syncOnlineStatus)
    return () => {
      window.removeEventListener("online", syncOnlineStatus)
      window.removeEventListener("offline", syncOnlineStatus)
    }
  }, [])

  useEffect(() => {
    let active = true
    if (!loading) {
      if (!user) {
        router.push("/login")
      } else {
        checkIsAdminRole(user.id)
          .then((allowed) => {
            if (!active) return
            if (allowed) {
              setIsAdmin(true)
              loadCategories()
              loadProducts()
              loadAdicionais()
            } else {
              router.push("/")
            }
          })
          .catch(() => {
            if (active) router.push("/")
          })
      }
    }
    return () => {
      active = false
    }
  }, [user, loading, router])

  const loadCategories = async () => {
    try {
      const loaded = await fetchCategoriesFromDb({ kind: "product_category" })
      const source = loaded.length > 0 ? loaded : DEFAULT_PRODUCT_CATEGORIES
      setCategories([...source].sort((a, b) => a.menu_order - b.menu_order))
    } catch {
      setCategories(DEFAULT_PRODUCT_CATEGORIES)
    }
  }

  const nextCategoryOrders = useMemo(
    () => ({
      homeBar: categories.length ? Math.max(...categories.map((c) => c.home_bar_order ?? 0)) + 1 : 0,
      homeFeatured: categories.length ? Math.max(...categories.map((c) => c.home_featured_order ?? 0)) + 1 : 0,
      menu: categories.length ? Math.max(...categories.map((c) => c.menu_order ?? 0)) + 1 : 0,
    }),
    [categories]
  )

  const handleCategoryCreated = async (saved: Category) => {
    setCategories((prev) => {
      const filtered = prev.filter((c) => c.id !== saved.id && c.slug !== saved.slug)
      return [...filtered, saved].sort((a, b) => (a.menu_order ?? 0) - (b.menu_order ?? 0))
    })
    toast.success(`Categoria "${saved.name}" criada!`, {
      description: saved.show_on_home_bar
        ? saved.icon_url
          ? "Ícone 3D salvo! Já está ativada na Grade 3D da Home."
          : "Já está ativada na Grade 3D da Home. Adicione um ícone 3D em Categorias & Vitrine."
        : "Criada no Cardápio (fora da Home). Ative o botão do ícone em Categorias & Vitrine quando quiser destacar na Home.",
      action: {
        label: "Ir para Vitrine 3D",
        onClick: () => router.push("/admin/categorias"),
      },
    })
    await loadCategories()
  }

  const loadProducts = async () => {
    try {
      const allProducts = await productsManager.getProducts({ strict: true })
      setProducts(allProducts)
      setProductsStatus("ready")
    } catch (err) {
      setProductsStatus("error")
      console.error("Erro ao carregar produtos:", err)
      appToast.error(
        "Erro ao carregar produtos",
        "Não foi possível consultar o cardápio. Tente novamente."
      )
    }
  }

  const loadAdicionais = async () => {
    try {
      const allAdicionais = await adicionaisManager.getAllAdicionais()
      setAdicionais(allAdicionais)
    } catch (error) {
      console.error("Erro ao carregar adicionais:", error)
    }
  }

  const findProductCategory = (product: Product): Category | undefined => {
    const prodCatId = getProductCategoryId(product)
    if (prodCatId) {
      const byId = categories.find((c) => c.id === prodCatId)
      if (byId) return byId
    }
    const normSlug = normalizeLegacyCategorySlug(product.category)
    return categories.find((c) => normalizeLegacyCategorySlug(c.slug) === normSlug)
  }

  const productMatchesCategory = (product: Product, category: Category): boolean => {
    const prodCatId = getProductCategoryId(product)
    if (prodCatId) {
      const byId = categories.find((c) => c.id === prodCatId)
      if (byId) return byId.id === category.id
    }
    return normalizeLegacyCategorySlug(product.category) === normalizeLegacyCategorySlug(category.slug)
  }

  const selectedCategoryObj = useMemo(() => {
    if (formCategoryId) {
      const byId = categories.find((c) => c.id === formCategoryId)
      if (byId) return byId
    }
    const normSlug = normalizeLegacyCategorySlug(formCategory)
    return categories.find((c) => normalizeLegacyCategorySlug(c.slug) === normSlug)
  }, [categories, formCategoryId, formCategory])

  const allowsAddons = selectedCategoryObj
    ? selectedCategoryObj.allows_addons
    : normalizeLegacyCategorySlug(formCategory) !== "bebida"

  const allowsNotes = selectedCategoryObj
    ? selectedCategoryObj.allows_notes
    : normalizeLegacyCategorySlug(formCategory) !== "bebida"

  const handleFormCategoryChange = (slug: string) => {
    const matched = categories.find(
      (c) => c.slug === slug || normalizeLegacyCategorySlug(c.slug) === normalizeLegacyCategorySlug(slug),
    )
    const nextSlug = matched?.slug ?? slug
    setFormCategory(nextSlug)
    setFormCategoryId(getPersistedCategoryId(matched))
    const nextAllowsAddons = matched
      ? matched.allows_addons
      : normalizeLegacyCategorySlug(nextSlug) !== "bebida"
    if (!nextAllowsAddons) {
      setSelectedAdicionais([])
    }
  }

  const handleOpenDialog = (product?: Product) => {
    if (product) {
      const matchedCat = findProductCategory(product)
      const resolvedSlug =
        matchedCat?.slug ||
        normalizeLegacyCategorySlug(product.category) ||
        categories[0]?.slug ||
        "batata"
      const resolvedId = getPersistedCategoryId(matchedCat) ?? getProductCategoryId(product)
      const resolvedAllowsAddons = matchedCat
        ? matchedCat.allows_addons
        : normalizeLegacyCategorySlug(resolvedSlug) !== "bebida"

      setEditingProduct(product)
      setFormName(product.name)
      setFormDescription(product.description)
      setFormPrice(product.price.toString())
      setFormOriginalPrice((product.originalPrice ?? product.original_price)?.toString() || "")
      setFormDiscountPercentage((product.discountPercentage ?? product.discount_percentage)?.toString() || "")
      setFormBadgeText(product.badgeText ?? product.badge_text ?? "")
      setFormIsFeatured(Boolean(product.isFeatured ?? product.is_featured))
      setPricingWarning(null)
      setFormImage(product.image)
      setFormCategory(resolvedSlug)
      setFormCategoryId(resolvedId)
      setSelectedAdicionais(resolvedAllowsAddons ? product.adicionais?.map((a) => a.id) || [] : [])
    } else {
      const activeCat =
        activeTab !== "todos" && activeTab !== "adicionais"
          ? categories.find((c) => c.slug === activeTab)
          : undefined
      const defaultCat = activeCat ?? categories[0]

      setEditingProduct(null)
      setFormName("")
      setFormDescription("")
      setFormPrice("")
      setFormOriginalPrice("")
      setFormDiscountPercentage("")
      setFormBadgeText("")
      setFormIsFeatured(false)
      setPricingWarning(null)
      setFormImage("")
      setFormCategory(defaultCat?.slug ?? "batata")
      setFormCategoryId(getPersistedCategoryId(defaultCat))
      setSelectedAdicionais([])
    }
    setIsDialogOpen(true)
  }

  const handleOpenAdicionalDialog = (adicional?: Adicional) => {
    if (adicional) {
      setEditingAdicional(adicional)
      setFormAdicionalName(adicional.name)
      setFormAdicionalPrice(adicional.price.toString())
      setFormAdicionalCategoria((adicional as any).adicional_categoria || getAdicionalCategory(adicional))
    } else {
      setEditingAdicional(null)
      setFormAdicionalName("")
      setFormAdicionalPrice("")
      setFormAdicionalCategoria("proteinas")
    }
    setIsAdicionalDialogOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    const price = Number.parseFloat(formPrice.replace(",", "."))
    if (Number.isNaN(price) || price <= 0) {
      appToast.warning("Preço inválido", "Informe um preço válido.")
      return
    }

    let originalPrice: number | null = null
    let discountPercentage: number | null = null

    if (formOriginalPrice.trim()) {
      const parsedOriginal = Number.parseFloat(formOriginalPrice.replace(",", "."))
      if (!isNaN(parsedOriginal) && parsedOriginal > 0) {
        if (parsedOriginal <= price) {
          appToast.warning(
            "Preço Riscado Inválido",
            "O preço riscado ('De') deve ser estritamente maior que o preço final ('Por').",
          )
          return
        }
        originalPrice = parsedOriginal
        discountPercentage = Math.round(((originalPrice - price) / originalPrice) * 100)
      }
    }

    const badgeText = formBadgeText.trim() || null
    const isFeatured = formIsFeatured
    const trimmedImage = formImage.trim()

    if (trimmedImage) {
      const isValidImageUrl =
        !trimmedImage.includes("..") &&
        !/[\u0000-\u001F\u007F]/.test(trimmedImage) &&
        (/^https?:\/\//i.test(trimmedImage) ||
          (trimmedImage.startsWith("/") && !trimmedImage.startsWith("//")))
      if (!isValidImageUrl) {
        appToast.error(
          "URL de imagem inválida",
          "A URL da imagem deve começar com https://, http:// ou / (sem // ou ..).",
        )
        return
      }
    }

    const effectiveAdicionais = allowsAddons ? selectedAdicionais : []

    const productPayload = {
      name: formName.trim(),
      description: formDescription.trim(),
      price,
      originalPrice,
      original_price: originalPrice,
      discountPercentage,
      discount_percentage: discountPercentage,
      badgeText,
      badge_text: badgeText,
      isFeatured,
      is_featured: isFeatured,
      image: trimmedImage || "/placeholder.svg?height=300&width=300&query=" + encodeURIComponent(formName),
      category: formCategory as Product["category"],
      category_id: formCategoryId,
    }

    if (isSaving) return
    setIsSaving(true)
    try {
      if (editingProduct) {
        await productsManager.updateProduct(editingProduct.id, productPayload, effectiveAdicionais)
        appToast.success("Produto atualizado", `"${productPayload.name}" foi salvo com sucesso.`)
      } else {
        const createPayload = { ...productPayload, available: true }
        await productsManager.createProduct(createPayload, effectiveAdicionais)
        appToast.success("Produto criado", `"${productPayload.name}" foi cadastrado com sucesso.`)
      }
      await loadProducts()
      setIsDialogOpen(false)
    } catch (err) {
      // Modal permanece aberto para o admin corrigir e tentar de novo
      console.error("Erro ao salvar produto:", err)
      appToast.error(
        "Não foi possível salvar o produto",
        "Verifique os dados informados e tente novamente."
      )
    } finally {
      setIsSaving(false)
    }
  }

  const handleSaveAdicional = async () => {
    if (!formAdicionalName.trim() || !formAdicionalPrice) {
      appToast.warning("Campos obrigatórios", "Preencha todos os campos obrigatórios.")
      return
    }

    const price = Number.parseFloat(formAdicionalPrice.replace(",", "."))
    if (isNaN(price) || price <= 0) {
      appToast.warning("Preço inválido", "Informe um preço válido.")
      return
    }

    if (isSaving) return
    setIsSaving(true)
    try {
      let saved: Adicional | null = null
      if (editingAdicional) {
        saved = await adicionaisManager.updateAdicional(editingAdicional.id, {
          name: formAdicionalName.trim(),
          price,
          ...(formAdicionalCategoria ? { adicional_categoria: formAdicionalCategoria } : {}),
        })
      } else {
        saved = await adicionaisManager.addAdicional({
          name: formAdicionalName.trim(),
          price,
          ...(formAdicionalCategoria ? { adicional_categoria: formAdicionalCategoria } : {}),
        })
      }

      if (!saved) return

      appToast.success(
        editingAdicional ? "Adicional atualizado" : "Adicional criado",
        `"${formAdicionalName.trim()}" foi salvo com sucesso.`
      )
      await loadAdicionais()
      setIsAdicionalDialogOpen(false)
    } catch (err) {
      console.error("Erro ao salvar adicional:", err)
      appToast.error(
        "Erro ao salvar adicional",
        "Não foi possível salvar o adicional. Tente novamente."
      )
    } finally {
      setIsSaving(false)
    }
  }

  const handleDeleteProduct = (id: string) => {
    setPendingDelete({ type: "product", id })
  }

  const handleDeleteAdicional = (id: string) => {
    setPendingDelete({ type: "adicional", id })
  }

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return
    const target = pendingDelete
    setPendingDelete(null)

    if (target.type === "product") {
      try {
        await productsManager.deleteProduct(target.id)
        await loadProducts()
        appToast.success("Produto excluído", "O produto foi removido do cardápio.")
      } catch (err) {
        console.error("Erro ao excluir produto:", err)
        appToast.error("Não foi possível excluir o produto", "Tente novamente em instantes.")
      }
    } else {
      try {
        const deleted = await adicionaisManager.deleteAdicional(target.id)
        if (deleted) {
          await loadAdicionais()
          appToast.success("Adicional excluído", "O adicional foi removido com sucesso.")
        }
      } catch (err) {
        console.error("Erro ao excluir adicional:", err)
        appToast.error("Não foi possível excluir o adicional", "Tente novamente em instantes.")
      }
    }
  }

  // Fast stock pause toggle (iFood Standard)
  const handleToggleAvailability = async (product: Product) => {
    const previousStatus = product.available
    const newStatus = !previousStatus
    setProducts((prev) => prev.map((p) => (p.id === product.id ? { ...p, available: newStatus } : p)))
    try {
      await productsManager.updateProduct(product.id, {
        available: newStatus,
      })
      await loadProducts()
    } catch (err) {
      setProducts((prev) => prev.map((p) => (p.id === product.id ? { ...p, available: previousStatus } : p)))
      console.error("Erro ao alterar disponibilidade:", err)
      appToast.error(
        "Erro ao alterar disponibilidade",
        "Não foi possível atualizar o status do produto. Tente novamente."
      )
    }
  }

  const toggleAdicional = (adicionalId: string) => {
    setSelectedAdicionais((prev) =>
      prev.includes(adicionalId) ? prev.filter((id) => id !== adicionalId) : [...prev, adicionalId],
    )
  }

  const toggleAllCategoryAdicionais = (catKey: string) => {
    const catAdics = adicionais.filter((a) => getAdicionalCategory(a) === catKey)
    const catIds = catAdics.map((a) => a.id)
    const allSelected = catIds.every((id) => selectedAdicionais.includes(id))

    if (allSelected) {
      setSelectedAdicionais((prev) => prev.filter((id) => !catIds.includes(id)))
    } else {
      setSelectedAdicionais((prev) => Array.from(new Set([...prev, ...catIds])))
    }
  }

  const filteredProducts = useMemo(() => {
    const activeCategory =
      activeTab !== "todos" && activeTab !== "adicionais"
        ? categories.find((c) => c.slug === activeTab)
        : undefined

    return products.filter((p) => {
      if (activeTab !== "todos") {
        const matchCategory = activeCategory
          ? productMatchesCategory(p, activeCategory)
          : normalizeLegacyCategorySlug(p.category) === normalizeLegacyCategorySlug(activeTab)
        if (!matchCategory) return false
      }
      if (!searchQuery.trim()) return true
      const q = searchQuery.toLowerCase()
      return p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q)
    })
  }, [products, categories, activeTab, searchQuery])

  const filteredAdicionais = useMemo(() => {
    if (!searchQuery.trim()) return adicionais
    const q = searchQuery.toLowerCase()
    return adicionais.filter((a) => a.name.toLowerCase().includes(q))
  }, [adicionais, searchQuery])

  const categoryCounts = useMemo(() => {
    const countsBySlug: Record<string, number> = {}
    for (const cat of categories) {
      countsBySlug[cat.slug] = products.filter((p) => productMatchesCategory(p, cat)).length
    }
    return countsBySlug
  }, [products, categories])

  const usedImageUrls = useMemo(() => {
    return products
      .filter((p) => Boolean(p.image?.trim()) && p.id !== editingProduct?.id)
      .map((p) => p.image.trim())
  }, [products, editingProduct?.id])

  if (loading || !isAdmin) {
    return <AdminScreenSkeleton rows={8} />
  }

  return (
    <div className="flex flex-col">
      {!isDesktop ? (
        <ProdutosMobile
          products={products}
          filteredProducts={filteredProducts}
          adicionais={adicionais}
          filteredAdicionais={filteredAdicionais}
          categories={categories}
          categoryCounts={categoryCounts}
          groups={ADICIONAL_CATEGORIAS}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          search={searchQuery}
          onSearchChange={setSearchQuery}
          status={productsStatus}
          onRetry={() => {
            setProductsStatus("loading")
            loadCategories()
            loadProducts()
            loadAdicionais()
          }}
          isOffline={isOffline}
          findCategory={findProductCategory}
          onNewCategory={() => setIsCategoryModalOpen(true)}
          onNewProduct={() => handleOpenDialog()}
          onEditProduct={handleOpenDialog}
          onDeleteProduct={handleDeleteProduct}
          onToggle={handleToggleAvailability}
          onNewAdicional={() => handleOpenAdicionalDialog()}
          onEditAdicional={handleOpenAdicionalDialog}
          onDeleteAdicional={handleDeleteAdicional}
        />
      ) : (
        <ProdutosDesktop
          products={products}
          filteredProducts={filteredProducts}
          adicionais={adicionais}
          filteredAdicionais={filteredAdicionais}
          categories={categories}
          categoryCounts={categoryCounts}
          groups={ADICIONAL_CATEGORIAS}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          search={searchQuery}
          status={productsStatus}
          onRetry={() => {
            setProductsStatus("loading")
            loadCategories()
            loadProducts()
            loadAdicionais()
          }}
          isOffline={isOffline}
          findCategory={findProductCategory}
          onNewCategory={() => setIsCategoryModalOpen(true)}
          onNewProduct={() => handleOpenDialog()}
          onEditProduct={handleOpenDialog}
          onDeleteProduct={handleDeleteProduct}
          onToggle={handleToggleAvailability}
          onNewAdicional={() => handleOpenAdicionalDialog()}
          onEditAdicional={handleOpenAdicionalDialog}
          onDeleteAdicional={handleDeleteAdicional}
        />
      )}

      {/* Dialog para Produtos */}
      <AdminSheet
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        title={editingProduct ? "Editar produto" : "Novo produto"}
        subtitle="Cardápio"
        preventOutsideClose
        footer={
          <>
            <AdminSheetButton variant="ghost" onClick={() => setIsDialogOpen(false)} disabled={isSaving}>
              Cancelar
            </AdminSheetButton>
            <AdminSheetButton type="submit" form="mobile-product-form" disabled={isSaving}>
              {isSaving ? "Salvando..." : editingProduct ? "Salvar alterações" : "Criar produto"}
            </AdminSheetButton>
          </>
        }
        desktop={
          <DesktopModalContent
            preventOutsideClose
            title={editingProduct ? "Editar produto" : "Novo produto no cardápio"}
            subtitle="Preencha os dados e vincule os adicionais permitidos para este item."
            footer={
              <>
                <DesktopModalButton variant="ghost" onClick={() => setIsDialogOpen(false)} disabled={isSaving}>
                  Cancelar
                </DesktopModalButton>
                <DesktopModalButton type="submit" form="desktop-product-form" disabled={isSaving}>
                  {isSaving ? "Salvando..." : editingProduct ? "Salvar alterações" : "Criar produto"}
                </DesktopModalButton>
              </>
            }
          >
            <ProductDesktopForm
              formId="desktop-product-form"
              onSubmit={handleSubmit}
              values={{
                name: formName,
                description: formDescription,
                price: formPrice,
                originalPrice: formOriginalPrice,
                discountPercentage: formDiscountPercentage,
                badgeText: formBadgeText,
                isFeatured: formIsFeatured,
                image: formImage,
              }}
              onName={setFormName}
              onDescription={setFormDescription}
              onPrice={handleFinalPriceChange}
              onOriginalPrice={handleOriginalPriceChange}
              onDiscount={handleDiscountPercentageChange}
              onBadge={setFormBadgeText}
              onFeatured={setFormIsFeatured}
              onImage={setFormImage}
              pricingWarning={pricingWarning}
              categories={categories}
              selectedCategory={selectedCategoryObj}
              categorySlug={formCategory}
              onCategory={handleFormCategoryChange}
              allowsAddons={allowsAddons}
              allowsNotes={allowsNotes}
              adicionais={adicionais}
              groups={ADICIONAL_CATEGORIAS}
              selectedAdicionais={selectedAdicionais}
              onToggleAdicional={toggleAdicional}
              onToggleGroup={toggleAllCategoryAdicionais}
              usedUrls={usedImageUrls}
              isOffline={isOffline}
            />
          </DesktopModalContent>
        }
      >
        <ProductSheetForm
          formId="mobile-product-form"
          onSubmit={handleSubmit}
          values={{
            name: formName,
            description: formDescription,
            price: formPrice,
            originalPrice: formOriginalPrice,
            discountPercentage: formDiscountPercentage,
            badgeText: formBadgeText,
            isFeatured: formIsFeatured,
            image: formImage,
          }}
          onName={setFormName}
          onDescription={setFormDescription}
          onPrice={handleFinalPriceChange}
          onOriginalPrice={handleOriginalPriceChange}
          onDiscount={handleDiscountPercentageChange}
          onBadge={setFormBadgeText}
          onFeatured={setFormIsFeatured}
          onImage={setFormImage}
          pricingWarning={pricingWarning}
          categories={categories}
          selectedCategory={selectedCategoryObj}
          categorySlug={formCategory}
          onCategory={handleFormCategoryChange}
          allowsAddons={allowsAddons}
          allowsNotes={allowsNotes}
          adicionais={adicionais}
          groups={ADICIONAL_CATEGORIAS}
          selectedAdicionais={selectedAdicionais}
          onToggleAdicional={toggleAdicional}
          onToggleGroup={toggleAllCategoryAdicionais}
          usedUrls={usedImageUrls}
          isOffline={isOffline}
        />
      </AdminSheet>

      {/* Dialog para Adicionais */}
      <AdminSheet
        open={isAdicionalDialogOpen}
        onOpenChange={setIsAdicionalDialogOpen}
        title={editingAdicional ? "Editar adicional" : "Novo adicional"}
        subtitle="Cardápio"
        preventOutsideClose
        footer={
          <>
            <AdminSheetButton variant="ghost" onClick={() => setIsAdicionalDialogOpen(false)}>
              Cancelar
            </AdminSheetButton>
            <AdminSheetButton onClick={handleSaveAdicional} disabled={isSaving}>
              {isSaving ? "Salvando..." : editingAdicional ? "Salvar" : "Criar adicional"}
            </AdminSheetButton>
          </>
        }
        desktop={
          <DesktopModalContent
            width={560}
            preventOutsideClose
            title={editingAdicional ? "Editar adicional" : "Novo adicional"}
            subtitle="Defina o nome, preço e categoria para organizar seu cardápio."
            footer={
              <>
                <DesktopModalButton variant="ghost" onClick={() => setIsAdicionalDialogOpen(false)}>
                  Cancelar
                </DesktopModalButton>
                <DesktopModalButton onClick={handleSaveAdicional} disabled={isSaving}>
                  {isSaving ? "Salvando..." : editingAdicional ? "Salvar alterações" : "Criar adicional"}
                </DesktopModalButton>
              </>
            }
          >
            <AdicionalDesktopForm
              name={formAdicionalName}
              onName={setFormAdicionalName}
              price={formAdicionalPrice}
              onPrice={setFormAdicionalPrice}
              category={formAdicionalCategoria}
              onCategory={setFormAdicionalCategoria}
              groups={ADICIONAL_CATEGORIAS}
            />
          </DesktopModalContent>
        }
      >
        <AdicionalSheetForm
          name={formAdicionalName}
          onName={setFormAdicionalName}
          price={formAdicionalPrice}
          onPrice={setFormAdicionalPrice}
          category={formAdicionalCategoria}
          onCategory={setFormAdicionalCategoria}
          groups={ADICIONAL_CATEGORIAS}
        />
      </AdminSheet>

      {!isDesktop ? (
        <AdminSheet
          open={Boolean(pendingDelete)}
          onOpenChange={(open) => {
            if (!open) setPendingDelete(null)
          }}
          title={pendingDelete?.type === "adicional" ? "Excluir adicional?" : "Excluir produto?"}
          subtitle="Essa ação não pode ser desfeita."
          footer={
            <>
              <AdminSheetButton variant="ghost" onClick={() => setPendingDelete(null)}>
                Cancelar
              </AdminSheetButton>
              <AdminSheetButton variant="danger" onClick={handleConfirmDelete}>
                Excluir
              </AdminSheetButton>
            </>
          }
        >
          <AdminSheetBlock>
            <p className="break-words text-[14px] font-extrabold">
              {pendingDelete?.type === "product"
                ? products.find((p) => p.id === pendingDelete.id)?.name
                : adicionais.find((a) => a.id === pendingDelete?.id)?.name}
            </p>
            <p className="text-[12px] font-medium text-[#6B6157]">
              {pendingDelete?.type === "adicional"
                ? "Tem certeza que deseja excluir este adicional?"
                : "Tem certeza que deseja excluir este produto do cardápio?"}
            </p>
          </AdminSheetBlock>
        </AdminSheet>
      ) : (
      <DesktopModal
        open={Boolean(pendingDelete)}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null)
        }}
        width={520}
        title={pendingDelete?.type === "product" ? "Excluir produto?" : "Excluir adicional?"}
        subtitle="Essa ação não pode ser desfeita."
        footer={
          <>
            <DesktopModalButton variant="ghost" onClick={() => setPendingDelete(null)}>
              Cancelar
            </DesktopModalButton>
            <DesktopModalButton variant="danger" onClick={handleConfirmDelete}>
              Excluir
            </DesktopModalButton>
          </>
        }
      >
        <div className="flex flex-col gap-1 rounded-[18px] border border-[#ECE7E0] bg-white/80 p-4">
          <p className="break-words text-[15px] font-extrabold text-[#1F1B16]">
            {pendingDelete?.type === "product"
              ? products.find((p) => p.id === pendingDelete.id)?.name
              : adicionais.find((a) => a.id === pendingDelete?.id)?.name}
          </p>
          <p className="text-[13px] font-medium text-[#6B6157]">
            {pendingDelete?.type === "product"
              ? "Tem certeza que deseja excluir este produto do cardápio?"
              : "Tem certeza que deseja excluir este adicional?"}
          </p>
        </div>
      </DesktopModal>
      )}

      <CategoryFormModal
        open={isCategoryModalOpen}
        onOpenChange={setIsCategoryModalOpen}
        initialCategory={null}
        nextOrders={nextCategoryOrders}
        quickMenuCreate
        onSaved={handleCategoryCreated}
      />
    </div>
  )
}