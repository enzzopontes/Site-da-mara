"use client"

import { appToast } from "@/lib/app-toast"

import type React from "react"
import { useEffect, useState, useMemo, useCallback } from "react"
import { useAuth } from "@/lib/auth-context"
import { useRouter } from "next/navigation"
import { cn } from "@/lib/utils"
import { PhotoBankPicker } from "@/components/photo-bank-picker"
import {
  Ticket,
  Plus,
  Edit,
  Trash2,
  Calendar,
  Home,
  Power,
  Sparkles,
  Gift,
  Star,
  Flame,
  Sun,
  Heart,
  Bike,
  Moon,
  ChevronRight,
  Copy,
  Check,
  Image as ImageIcon,
  Users,
  ShoppingCart,
  X,
} from "lucide-react"
import { couponsManager, type Coupon } from "@/lib/cupons-manager"
import { isAdmin as checkIsAdmin } from "@/lib/supabase/admin"
import { getSupabaseBrowserClient } from "@/lib/supabase/client"
import {
  AdminButton,
  AdminChips,
  AdminEmptyState,
  AdminErrorBanner,
  AdminHeader,
  AdminHeaderAction,
  AdminIconChip,
  AdminPill,
  AdminScreen,
  AdminSectionTitle,
  AdminSkeleton,
  AdminSwitch,
  GlassCard,
  adminButtonClass,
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
import { AdminConfirmSheet, AdminMarketingSkeleton, AdminSwitchRow } from "@/components/admin/marketing-mobile-kit"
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
  DesktopSectionTitle,
  DesktopStatCard,
  desktopButtonClass,
  desktopFocus,
  useAdminOffline,
} from "@/components/admin/admin-desktop-kit"
import {
  DesktopConfirmModal,
  DesktopMarketingSkeleton,
  DesktopModalSectionLabel,
  DesktopSwitchRow,
} from "@/components/admin/marketing-desktop-kit"
import { ADMIN_MORE_HREF } from "@/components/admin/admin-nav"

function isSafeBannerUrl(url: string): boolean {
  const trimmed = url.trim()
  if (!trimmed) return false
  if (/[\u0000-\u001F\u007F]/.test(trimmed)) return false
  if (trimmed.includes("..")) return false
  if (/^https?:\/\//i.test(trimmed)) return true
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return true
  return false
}

// Helpers idênticos ao App Mobile (c:\Dev\batata-top\app\admin\cupons.js)
function formatBR(value: string | number): string {
  const n = Number(String(value).replace(",", "."))
  if (isNaN(n)) return "0"
  return n % 1 === 0 ? String(n) : n.toFixed(2).replace(".", ",")
}

function generateCode(value: number, type: "percentage" | "fixed"): string {
  if (!value || isNaN(value)) return ""
  const clean = String(value).replace(",", "").replace(".", "")
  return `DESCONTO${clean}${type === "fixed" ? "RS" : "PCT"}`
}

function generateTitle(
  value: number,
  type: "percentage" | "fixed",
  code: string,
  showCodeInTitle: boolean
): string {
  if (showCodeInTitle && code) return code
  if (!value || isNaN(value)) return ""
  return type === "fixed" ? `R$ ${formatBR(value)} OFF` : `${formatBR(value)}% OFF`
}

function generateDescription(
  value: number,
  type: "percentage" | "fixed",
  categories: string[]
): string {
  if (!value || isNaN(value)) return ""
  const symbol = type === "fixed" ? `R$ ${formatBR(value)}` : `${formatBR(value)}%`
  const alvo = categories?.length ? categories.join(", ") : "batatas selecionadas"
  return `${symbol} pra ${alvo}.`
}

function formatExpiryPTBR(dateStr: string): string {
  if (!dateStr) return "Sem expiração"
  const d = new Date(dateStr + "T23:59:00")
  if (isNaN(d.getTime())) return "Sem expiração"
  const dia = String(d.getDate()).padStart(2, "0")
  const mes = String(d.getMonth() + 1).padStart(2, "0")
  const ano = d.getFullYear()
  return `${dia}/${mes}/${ano} às 23h59`
}

function generateRulesText({
  minOrderValue,
  expiresAt,
  isPermanent,
  quantityAvailable,
  maxUsesPerUser,
}: {
  minOrderValue: number
  expiresAt: string
  isPermanent: boolean
  quantityAvailable: string
  maxUsesPerUser: string
}): string {
  const linhas: string[] = []
  if (minOrderValue > 0) {
    linhas.push(
      `Válido para pedidos acima de R$ ${formatBR(minOrderValue)} (sem considerar a taxa de entrega).`
    )
  }
  const qtdeTexto = quantityAvailable ? ` ou até atingir ${quantityAvailable} cupons` : ""
  if (!isPermanent && expiresAt) {
    linhas.push(
      `Data de validade: Somente até ${formatExpiryPTBR(expiresAt)} (horário de Brasília)${qtdeTexto}.`
    )
  } else {
    linhas.push(`Cupom permanente (sem data de expiração)${qtdeTexto}.`)
  }
  linhas.push("Forma de pagamento: pague pelo app/site ou na entrega.")
  linhas.push(
    maxUsesPerUser
      ? `Limite de uso: ${maxUsesPerUser}x por usuário.`
      : "Limite de uso: ilimitado por usuário."
  )
  linhas.push("Cupom válido apenas para batatas selecionadas.")
  return linhas.join("\n")
}

// Templates Estratégicos de Cupons (Padrão Oficial do App)
const COUPON_TEMPLATES = [
  {
    id: "primeira_compra",
    tag: "first_order",
    badge: "PRIMEIRO PEDIDO",
    icon: Sparkles,
    iconColor: "#E3A008",
    title: "Atrair Novos Clientes",
    subtitle: "Cupom de boas-vindas com foco em conversão imediata de novos cadastros.",
    suggestedCode: "BEMVINDO15",
    suggestedType: "percentage" as const,
    suggestedValue: "15",
    suggestedMinOrder: "35",
    suggestedDaysValid: 14,
    suggestedMaxUsesPerUser: "1",
    suggestedQuantity: "100",
    showOnHome: true,
    isBannerHighlight: true,
  },
  {
    id: "aniversario",
    tag: "aniversario",
    badge: "ANIVERSÁRIO",
    icon: Gift,
    iconColor: "#EC4899",
    title: "Aniversariante do Mês",
    subtitle: "Presente especial de aniversário exclusivo para clientes com conta.",
    suggestedCode: "NIVERTOP15",
    suggestedType: "fixed" as const,
    suggestedValue: "15",
    suggestedMinOrder: "45",
    suggestedDaysValid: 30,
    suggestedMaxUsesPerUser: "1",
    suggestedQuantity: "100",
    showOnHome: true,
    isBannerHighlight: true,
  },
  {
    id: "cadastrado_vip",
    tag: "registered_only",
    badge: "CLIENTE VIP",
    icon: Star,
    iconColor: "#3B82F6",
    title: "Exclusivo Cliente Cadastrado",
    subtitle: "Benefício que valoriza clientes com perfil ativo e fideliza a base.",
    suggestedCode: "CLIENTETOP10",
    suggestedType: "percentage" as const,
    suggestedValue: "10",
    suggestedMinOrder: "35",
    suggestedDaysValid: 10,
    suggestedMaxUsesPerUser: "2",
    suggestedQuantity: "80",
    showOnHome: true,
    isBannerHighlight: true,
  },
  {
    id: "clientes_sumidos",
    tag: "winback",
    badge: "QUE SAUDADE",
    icon: Heart,
    iconColor: "#C1440E",
    title: "Resgatar Clientes Sumidos",
    subtitle: "Desconto atrativo em reais para incentivar recompra de inativos.",
    suggestedCode: "VOLTAPRABATATA",
    suggestedType: "fixed" as const,
    suggestedValue: "10",
    suggestedMinOrder: "40",
    suggestedDaysValid: 7,
    suggestedMaxUsesPerUser: "1",
    suggestedQuantity: "50",
    showOnHome: true,
    isBannerHighlight: true,
  },
  {
    id: "frete_gratis",
    tag: "free_shipping",
    badge: "FRETE ZERO",
    icon: Bike,
    iconColor: "#27AE60",
    title: "Frete Grátis Batatop",
    subtitle: "Elimina a taxa de entrega para alavancar volume de vendas.",
    suggestedCode: "ENTREGATOP",
    suggestedType: "fixed" as const,
    suggestedValue: "8",
    suggestedMinOrder: "45",
    suggestedDaysValid: 5,
    suggestedMaxUsesPerUser: "2",
    suggestedQuantity: "80",
    showOnHome: true,
    isBannerHighlight: true,
  },
  {
    id: "terca_maluca",
    tag: "midweek",
    badge: "DIAS CALMOS",
    icon: Flame,
    iconColor: "#F59E0B",
    title: "Terça & Quarta da Batata",
    subtitle: "Impulsione as vendas no meio da semana com desconto estratégico.",
    suggestedCode: "TERCATOP",
    suggestedType: "fixed" as const,
    suggestedValue: "8",
    suggestedMinOrder: "38",
    suggestedDaysValid: 3,
    suggestedMaxUsesPerUser: "1",
    suggestedQuantity: "70",
    showOnHome: true,
    isBannerHighlight: true,
  },
  {
    id: "combo_familia",
    tag: "combo_family",
    badge: "FAMÍLIA TOP",
    icon: Users,
    iconColor: "#059669",
    title: "Combo Família / Ticket Alto",
    subtitle: "Alavanque pedidos grandes estimulando consumo coletivo na mesma casa.",
    suggestedCode: "FAMILIATOP20",
    suggestedType: "fixed" as const,
    suggestedValue: "20",
    suggestedMinOrder: "80",
    suggestedDaysValid: 7,
    suggestedMaxUsesPerUser: "2",
    suggestedQuantity: "50",
    showOnHome: true,
    isBannerHighlight: true,
  },
  {
    id: "combo_noite",
    tag: "peak_hours",
    badge: "NOITE DA BATATA",
    icon: Moon,
    iconColor: "#8E44AD",
    title: "Aumentar Ticket Noturno",
    subtitle: "Desconto maior condicionado a um pedido mínimo mais alto no jantar.",
    suggestedCode: "SEXTATOP",
    suggestedType: "fixed" as const,
    suggestedValue: "15",
    suggestedMinOrder: "70",
    suggestedDaysValid: 3,
    suggestedMaxUsesPerUser: "1",
    suggestedQuantity: "60",
    showOnHome: true,
    isBannerHighlight: true,
  },
  {
    id: "happy_hour",
    tag: "happy_hour",
    badge: "HORA DO RECHEIO",
    icon: Sun,
    iconColor: "#D97706",
    title: "Almoço & Happy Hour",
    subtitle: "Incentivo rápido para horários de entrada com pedido mínimo leve.",
    suggestedCode: "HAPPYTOP5",
    suggestedType: "fixed" as const,
    suggestedValue: "5",
    suggestedMinOrder: "30",
    suggestedDaysValid: 4,
    suggestedMaxUsesPerUser: "3",
    suggestedQuantity: "90",
    showOnHome: false,
    isBannerHighlight: false,
  },
]

interface LibraryImageItem {
  id: string
  name: string
  url: string
  previewUri: string
  category: "products" | "banners"
  categoryLabel: string
}

export default function AdminCuponsPage() {
  const { user, loading } = useAuth()
  const router = useRouter()
  const isDesktop = useAdminIsDesktop()
  const isOffline = useAdminOffline()
  // Passos do formulário no mobile e cartão inativo expandido
  const [formStep, setFormStep] = useState<1 | 2>(1)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [listLoaded, setListLoaded] = useState(false)

  const [isAdmin, setIsAdmin] = useState(false)
  const [checkingAuth, setCheckingAuth] = useState(true)
  const [coupons, setCoupons] = useState<Coupon[]>([])
  const [loadError, setLoadError] = useState(false)
  const [availableCategories, setAvailableCategories] = useState<string[]>([
    "Batatas",
    "Macarrão",
    "Bebidas",
  ])
  const [filterTab, setFilterTab] = useState<"all" | "banners" | "active">("all")
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingCoupon, setEditingCoupon] = useState<Coupon | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  // Biblioteca de imagens (idêntico ao App)
  const [libraryModalVisible, setLibraryModalVisible] = useState(false)
  const [libraryImages, setLibraryImages] = useState<LibraryImageItem[]>([])
  const [loadingLibrary, setLoadingLibrary] = useState(false)
  const [libraryCategory, setLibraryCategory] = useState<"all" | "products" | "banners">("all")

  // Form states sincronizados 100% com App
  const [code, setCode] = useState("")
  const [type, setType] = useState<"percentage" | "fixed">("percentage")
  const [discount, setDiscount] = useState("")
  const [minOrder, setMinOrder] = useState("")
  const [badgeLabel, setBadgeLabel] = useState("")
  const [showCodeInTitle, setShowCodeInTitle] = useState(false)
  const [maxUsagePerUser, setMaxUsagePerUser] = useState("1")
  const [maxUsage, setMaxUsage] = useState("")
  const [expiresAt, setExpiresAt] = useState("")
  const [isPermanent, setIsPermanent] = useState(false)
  const [showOnHome, setShowOnHome] = useState(false)
  const [homePriority, setHomePriority] = useState("0")
  const [bannerImageUrl, setBannerImageUrl] = useState("")
  const [bannerPreviewError, setBannerPreviewError] = useState(false)
  const [isBannerHighlight, setIsBannerHighlight] = useState(false)
  const [restrictedCategories, setRestrictedCategories] = useState<string[]>([])
  const [rulesText, setRulesText] = useState("")
  const [rulesEdited, setRulesEdited] = useState(false)
  const [templateOrigin, setTemplateOrigin] = useState("custom")
  const [couponToDelete, setCouponToDelete] = useState<Coupon | null>(null)

  const loadCoupons = useCallback(async () => {
    setLoadError(false)
    try {
      const list = await couponsManager.getCoupons({ strict: true })
      setCoupons(list)
    } catch (err) {
      console.error("Erro ao carregar cupons:", err)
      setLoadError(true)
    } finally {
      setListLoaded(true)
    }
  }, [])

  const loadCategories = useCallback(async () => {
    try {
      const supabase = getSupabaseBrowserClient()
      const { data, error } = await supabase.from("products").select("category")
      if (!error && data) {
        const unique = Array.from(
          new Set(data.map((p: any) => p.category).filter(Boolean))
        ).sort() as string[]
        if (unique.length > 0) {
          setAvailableCategories(unique)
        }
      }
    } catch {
      // mantém fallback padrão
    }
  }, [])

  const loadLibraryImages = useCallback(async () => {
    try {
      setLoadingLibrary(true)
      const supabase = getSupabaseBrowserClient()
      const list: LibraryImageItem[] = []

      // 1. Produtos do cardápio com imagem (bucket Products)
      const { data: dbProducts } = await supabase
        .from("products")
        .select("id, name, image_url, category")
        .not("image_url", "is", null)

      if (Array.isArray(dbProducts)) {
        dbProducts.forEach((p: any) => {
          if (!p.image_url) return
          const isFullUrl = /^https?:\/\//i.test(p.image_url) || p.image_url.startsWith("data:")
          const cleanName = String(p.image_url).replace(/^\/products\//, "")
          const pubUrl = isFullUrl
            ? p.image_url
            : `https://eucwoxjmjfqylyrqunwk.supabase.co/storage/v1/object/public/Products/${cleanName}`
          list.push({
            id: `prod-${p.id}`,
            name: p.name,
            url: pubUrl,
            previewUri: pubUrl,
            category: "products",
            categoryLabel: p.category ? String(p.category).toUpperCase() : "CARDÁPIO",
          })
        })
      }

      // 2. Imagens enviadas na galeria (uploaded_images)
      const { data: dbImages } = await supabase
        .from("uploaded_images")
        .select("id, name, mime_type, category, data, uploaded_at")
        .order("uploaded_at", { ascending: false })

      if (Array.isArray(dbImages)) {
        dbImages.forEach((img: any) => {
          const imageUrlPath = `/api/images/${img.id}`
          const previewUri = img.data
            ? `data:${img.mime_type || "image/jpeg"};base64,${img.data}`
            : imageUrlPath
          list.push({
            id: `upload-${img.id}`,
            name: img.name || "Galeria de Mídia",
            url: imageUrlPath,
            previewUri,
            category: "banners",
            categoryLabel: "GALERIA",
          })
        })
      }

      // 3. Cupons com banner_image_url existente
      const { data: bannerCoupons } = await supabase
        .from("coupons")
        .select("id, code, title, banner_image_url")
        .not("banner_image_url", "is", null)

      if (Array.isArray(bannerCoupons)) {
        bannerCoupons.forEach((c: any) => {
          if (!c.banner_image_url) return
          if (!list.some((item) => item.url === c.banner_image_url)) {
            list.push({
              id: `coupon-${c.id}`,
              name: c.title || c.code || "Banner Cadastrado",
              url: c.banner_image_url,
              previewUri: c.banner_image_url,
              category: "banners",
              categoryLabel: "BANNERS",
            })
          }
        })
      }

      setLibraryImages(list)
    } catch (err) {
      console.warn("Erro ao carregar biblioteca de imagens:", err)
    } finally {
      setLoadingLibrary(false)
    }
  }, [])

  useEffect(() => {
    if (loading) return
    if (!user) {
      router.push("/login")
      return
    }

    checkIsAdmin(user.id).then((allowed) => {
      setCheckingAuth(false)
      if (allowed) {
        setIsAdmin(true)
        loadCoupons()
        loadCategories()
      } else {
        appToast.error("Acesso restrito", "Acesso restrito a administradores.")
        router.push("/")
      }
    })
  }, [user, loading, router, loadCoupons, loadCategories])

  useEffect(() => {
    setBannerPreviewError(false)
  }, [bannerImageUrl])

  // Atualiza regras automaticamente se o admin não tiver editado manualmente
  useEffect(() => {
    if (!rulesEdited) {
      const minOrderVal = parseFloat(minOrder.replace(",", ".")) || 0
      setRulesText(
        generateRulesText({
          minOrderValue: minOrderVal,
          expiresAt,
          isPermanent,
          quantityAvailable: maxUsage,
          maxUsesPerUser: maxUsagePerUser,
        })
      )
    }
  }, [minOrder, expiresAt, isPermanent, maxUsage, maxUsagePerUser, rulesEdited])

  // Abre seletor de template (Igual ao App)
  const handleStartCreation = () => {
    setEditingCoupon(null)
    setIsTemplateModalOpen(true)
  }

  // Criação a partir de template
  const handleSelectTemplate = (tmpl: (typeof COUPON_TEMPLATES)[0]) => {
    setIsTemplateModalOpen(false)
    setEditingCoupon(null)

    const expDate = new Date()
    expDate.setDate(expDate.getDate() + tmpl.suggestedDaysValid)
    const expStr = expDate.toISOString().split("T")[0]

    setCode(tmpl.suggestedCode)
    setType(tmpl.suggestedType)
    setDiscount(tmpl.suggestedValue)
    setMinOrder(tmpl.suggestedMinOrder)
    setBadgeLabel(tmpl.badge)
    setShowCodeInTitle(false)
    setMaxUsagePerUser(tmpl.suggestedMaxUsesPerUser)
    setMaxUsage(tmpl.suggestedQuantity)
    setExpiresAt(expStr)
    setIsPermanent(false)
    setShowOnHome(tmpl.showOnHome)
    setIsBannerHighlight(tmpl.isBannerHighlight ?? true)
    setBannerImageUrl("")
    setHomePriority("1")
    setRestrictedCategories([])
    setRulesEdited(false)
    setRulesText(
      generateRulesText({
        minOrderValue: parseFloat(tmpl.suggestedMinOrder) || 0,
        expiresAt: expStr,
        isPermanent: false,
        quantityAvailable: tmpl.suggestedQuantity,
        maxUsesPerUser: tmpl.suggestedMaxUsesPerUser,
      })
    )
    setTemplateOrigin(tmpl.tag)
    setFormStep(1)
    setIsModalOpen(true)
  }

  // Criação do zero (scratch)
  const handleSelectScratch = () => {
    setIsTemplateModalOpen(false)
    setEditingCoupon(null)

    const expDate = new Date()
    expDate.setDate(expDate.getDate() + 7)
    const expStr = expDate.toISOString().split("T")[0]

    setCode("")
    setType("fixed")
    setDiscount("")
    setMinOrder("")
    setBadgeLabel("")
    setShowCodeInTitle(false)
    setMaxUsagePerUser("")
    setMaxUsage("")
    setExpiresAt(expStr)
    setIsPermanent(false)
    setShowOnHome(false)
    setIsBannerHighlight(false)
    setBannerImageUrl("")
    setHomePriority("0")
    setRestrictedCategories([])
    setRulesEdited(false)
    setRulesText(
      generateRulesText({
        minOrderValue: 0,
        expiresAt: expStr,
        isPermanent: false,
        quantityAvailable: "",
        maxUsesPerUser: "",
      })
    )
    setTemplateOrigin("custom")
    setFormStep(1)
    setIsModalOpen(true)
  }

  const handleOpenEdit = (coupon: Coupon) => {
    setEditingCoupon(coupon)
    setCode(coupon.code)
    setType(coupon.type)
    setDiscount(coupon.discount.toString())
    setMinOrder(coupon.minOrderValue != null ? coupon.minOrderValue.toString() : "")
    setBadgeLabel(coupon.badgeLabel || "")
    setShowCodeInTitle(!!coupon.showCodeInTitle)
    setMaxUsagePerUser(coupon.maxUsagePerUser != null ? coupon.maxUsagePerUser.toString() : "")
    setMaxUsage(coupon.maxUsage != null ? coupon.maxUsage.toString() : "")

    if (coupon.expiresAt) {
      setExpiresAt(new Date(coupon.expiresAt).toISOString().split("T")[0])
      setIsPermanent(false)
    } else {
      setExpiresAt("")
      setIsPermanent(true)
    }
    setShowOnHome(!!coupon.showOnHome)
    setHomePriority(String(coupon.homePriority ?? 0))
    setBannerImageUrl(coupon.bannerImageUrl || "")
    setIsBannerHighlight(!!coupon.isBannerHighlight)
    setRestrictedCategories(coupon.restrictedCategories || [])
    setRulesText(coupon.rulesText || "")
    setRulesEdited(Boolean(coupon.rulesText))
    setTemplateOrigin(coupon.templateOrigin || "custom")
    setFormStep(1)
    setIsModalOpen(true)
  }

  const toggleCategory = (cat: string) => {
    setRestrictedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    )
  }

  const handleCopyCode = async (couponCode: string, id: string) => {
    try {
      await navigator.clipboard.writeText(couponCode)
      setCopiedId(id)
      setTimeout(() => setCopiedId(null), 2000)
    } catch {
      // fallback silencioso
    }
  }

  const usedBannerUrls = useMemo(
    () =>
      coupons
        .filter((c) => c.id !== editingCoupon?.id && Boolean(c.bannerImageUrl))
        .map((c) => c.bannerImageUrl as string),
    [coupons, editingCoupon?.id]
  )

  // Preview em tempo real idêntico ao App
  const preview = useMemo(() => {
    const valNum = parseFloat(discount.replace(",", ".")) || 0
    const codeDisplay =
      code.trim().toUpperCase() ||
      (valNum > 0 ? generateCode(valNum, type) : "CUPOM")
    const discountLabel = showCodeInTitle
      ? codeDisplay
      : type === "percentage"
      ? `${formatBR(valNum)}% OFF`
      : `R$ ${formatBR(valNum)} OFF`

    const minOrderVal = parseFloat(minOrder.replace(",", ".")) || 0
    const minOrderText =
      minOrderVal > 0
        ? `Válido para pedidos acima de R$ ${formatBR(minOrderVal)}.`
        : generateDescription(valNum, type, restrictedCategories) ||
          "Válido para todo o cardápio"

    return {
      code: codeDisplay,
      title: generateTitle(valNum, type, codeDisplay, showCodeInTitle),
      description: generateDescription(valNum, type, restrictedCategories),
      discountLabel,
      minOrderText,
      badge: badgeLabel.trim(),
    }
  }, [discount, type, code, showCodeInTitle, minOrder, badgeLabel, restrictedCategories])

  // Validações dos campos de desconto e vitrine (passo 1 no mobile)
  const validateDiscountStep = (): { valNum: number; minOrderVal: number | null } | null => {
    if (isBannerHighlight && !bannerImageUrl.trim()) {
      appToast.warning("Imagem necessária", "Informe a URL da imagem ou escolha da Galeria.")
      return null
    }

    const valNum = parseFloat(discount.replace(",", "."))
    if (isNaN(valNum) || valNum <= 0) {
      appToast.warning("Valor inválido", "Informe um valor de desconto válido.")
      return null
    }

    if (type === "percentage" && (valNum <= 0 || valNum > 100)) {
      appToast.warning("Desconto inválido", "O desconto percentual deve estar entre 1% e 100%.")
      return null
    }

    let minOrderVal: number | null = null
    if (minOrder.trim() !== "") {
      minOrderVal = parseFloat(minOrder.replace(",", "."))
      if (isNaN(minOrderVal) || minOrderVal <= 0) {
        appToast.warning("Valor inválido", "Valor mínimo do pedido deve ser maior que zero.")
        return null
      }
    }

    return { valNum, minOrderVal }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()

    // No mobile, Enter no passo 1 só avança
    if (!isDesktop && formStep === 1) {
      if (validateDiscountStep()) setFormStep(2)
      return
    }

    const checked = validateDiscountStep()
    if (!checked) {
      setFormStep(1)
      return
    }
    const { valNum, minOrderVal } = checked

    const finalCode =
      code.trim().toUpperCase().replace(/\s+/g, "") || generateCode(valNum, type)

    const duplicate = coupons.find(
      (c) => c.code?.toUpperCase() === finalCode.toUpperCase() && c.id !== editingCoupon?.id
    )
    if (duplicate) {
      appToast.error("Cupom duplicado", "Já existe um cupom com esse código.")
      setFormStep(1)
      return
    }

    setIsSaving(true)
    try {
      const maxUsageVal = maxUsage.trim() ? parseInt(maxUsage, 10) : null
      const maxPerUserVal = maxUsagePerUser.trim() ? parseInt(maxUsagePerUser, 10) : null
      const cleanBannerUrl = bannerImageUrl.trim() || null
      if (cleanBannerUrl && !isSafeBannerUrl(cleanBannerUrl)) {
        appToast.error("Banner inválido", "Informe uma URL http(s) ou caminho interno válido para o banner.")
        setIsSaving(false)
        return
      }

      const payload: Partial<Coupon> = {
        code: finalCode,
        title: preview.title || preview.discountLabel,
        description:
          preview.description ||
          (minOrderVal
            ? `Válido em pedidos acima de R$ ${minOrderVal}`
            : "Válido para todo o cardápio"),
        rulesText: rulesText.trim() || null,
        discount: valNum,
        type,
        minOrderValue: minOrderVal,
        restrictedCategories: restrictedCategories.length > 0 ? restrictedCategories : null,
        maxUsagePerUser: maxPerUserVal as any,
        maxUsage: maxUsageVal as any,
        expiresAt: isPermanent ? null : expiresAt ? new Date(expiresAt + "T23:59:00") : null,
        showCodeInTitle,
        showOnHome,
        homePriority: parseInt(homePriority, 10) || 0,
        bannerImageUrl: cleanBannerUrl,
        badgeLabel: badgeLabel.trim() || null,
        isBannerHighlight,
        templateOrigin,
        isActive: editingCoupon ? editingCoupon.isActive : true,
      }

      if (editingCoupon) {
        const updated = await couponsManager.updateCoupon(editingCoupon.id, payload)
        if (!updated) throw new Error("Não foi possível atualizar o cupom.")
        appToast.success("Cupom atualizado com sucesso!")
      } else {
        const created = await couponsManager.addCoupon(payload as any)
        if (!created) throw new Error("Não foi possível criar o cupom.")
        appToast.success("Cupom criado com sucesso!")
      }

      setIsModalOpen(false)
      await loadCoupons()
    } catch (err: any) {
      appToast.error("Erro ao salvar", err.message || "Não foi possível salvar o cupom.")
    } finally {
      setIsSaving(false)
    }
  }

  const handleToggleHome = async (coupon: Coupon) => {
    try {
      const nextVal = !coupon.showOnHome
      const ok = await couponsManager.updateCoupon(coupon.id, { showOnHome: nextVal })
      if (!ok) throw new Error("Falha ao atualizar destaque na Home.")
      setCoupons((prev) =>
        prev.map((c) => (c.id === coupon.id ? { ...c, showOnHome: nextVal } : c))
      )
      appToast.success(nextVal ? "Cupom destacado na vitrine da Home!" : "Cupom removido da vitrine.")
    } catch (err: any) {
      appToast.error("Erro", err?.message || "Não foi possível atualizar o destaque na Home.")
    }
  }

  const handleToggleBannerHighlight = async (coupon: Coupon) => {
    if (!coupon.bannerImageUrl) {
      appToast.warning(
        "Sem imagem de banner",
        'Este cupom não possui imagem vinculada. Clique em "Editar" para adicionar a imagem do banner primeiro.'
      )
      return
    }
    try {
      const nextVal = !coupon.isBannerHighlight
      const ok = await couponsManager.updateCoupon(coupon.id, { isBannerHighlight: nextVal })
      if (!ok) throw new Error("Falha ao atualizar status do banner.")
      setCoupons((prev) =>
        prev.map((c) => (c.id === coupon.id ? { ...c, isBannerHighlight: nextVal } : c))
      )
      appToast.success(
        nextVal
          ? "Banner ativado no carrossel da Home!"
          : "Banner removido do carrossel da Home."
      )
    } catch (err: any) {
      appToast.error("Erro", err?.message || "Não foi possível atualizar o status do banner.")
    }
  }

  const handleToggleActive = async (coupon: Coupon) => {
    try {
      const nextVal = !coupon.isActive
      const ok = await couponsManager.updateCoupon(coupon.id, { isActive: nextVal })
      if (!ok) throw new Error("Falha ao alterar status do cupom.")
      setCoupons((prev) =>
        prev.map((c) => (c.id === coupon.id ? { ...c, isActive: nextVal } : c))
      )
    } catch (err: any) {
      appToast.error("Erro", err?.message || "Não foi possível alterar o status do cupom.")
    }
  }

  const handleDelete = (coupon: Coupon) => {
    setCouponToDelete(coupon)
  }

  const confirmDeleteCoupon = async () => {
    if (!couponToDelete) return
    const coupon = couponToDelete
    setCouponToDelete(null)
    try {
      const deleted = await couponsManager.deleteCoupon(coupon.id)
      if (!deleted) {
        throw new Error("Não foi possível excluir o cupom.")
      }
      await loadCoupons()
      appToast.success("Cupom excluído.")
    } catch (err: any) {
      appToast.error("Erro ao excluir cupom", err?.message || "Não foi possível excluir o cupom.")
    }
  }

  if (checkingAuth) {
    return isDesktop ? (
      <DesktopMarketingSkeleton stats={4} />
    ) : (
      <>
        <div className="lg:hidden">
          <AdminMarketingSkeleton />
        </div>
        <div className="hidden lg:block">
          <DesktopMarketingSkeleton stats={4} />
        </div>
      </>
    )
  }

  if (!isAdmin) return null

  const activeCoupons = coupons.filter((c) => c.isActive)
  const inactiveCoupons = coupons.filter((c) => !c.isActive)
  const bannerCoupons = coupons.filter((c) => Boolean(c.bannerImageUrl) || c.isBannerHighlight)
  const activeBannersCount = coupons.filter(
    (c) => c.isBannerHighlight && Boolean(c.bannerImageUrl)
  ).length

  /* --------------------------- Cartão (>= 1024px) --------------------------- */

  const desktopCount = (count: number) => <DesktopPill tone="neutral">{count}</DesktopPill>

  const renderTicketCard = (c: Coupon) => {
    const isExpired = Boolean(c.expiresAt && new Date(c.expiresAt) < new Date())
    const isCopied = copiedId === c.id
    const desktopToggleClass = (on: boolean) =>
      desktopButtonClass("ghost", {
        className: cn(
          "min-w-0 px-3.5",
          on && "border-[#E3A008]/40 bg-[#E3A008]/14 text-[#A16207] hover:bg-[#E3A008]/22",
        ),
      })

    return (
      <DesktopCard key={c.id} className={cn("min-w-0", !c.isActive && "opacity-80")}>
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[#E3A008]/14">
            <img src="/assets/cuponverde.png" alt="" className="h-7 w-7 object-contain" />
          </span>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleCopyCode(c.code, c.id)}
                aria-label={`Copiar código ${c.code}`}
                title="Clique para copiar o código"
                className={cn(
                  "inline-flex h-8 min-w-0 items-center gap-1.5 rounded-full bg-[#E3A008]/14 px-3 text-[12px] font-extrabold text-[#A16207] transition-colors hover:bg-[#E3A008]/22",
                  desktopFocus,
                )}
              >
                <Ticket aria-hidden className="h-3.5 w-3.5" />
                <span className="truncate">{c.code}</span>
                {isCopied ? (
                  <Check aria-hidden className="h-3.5 w-3.5 text-[#15803D]" />
                ) : (
                  <Copy aria-hidden className="h-3.5 w-3.5" />
                )}
              </button>
              <span className="text-[15px] font-extrabold tabular-nums text-[#1F1B16]">{discountText(c)}</span>
            </div>
            {c.title && c.title !== c.code && (
              <p className="mt-1.5 truncate text-[14px] font-bold text-[#1F1B16]">{c.title}</p>
            )}
          </div>

          <div className="flex shrink-0 flex-col items-end gap-1">
            <AdminSwitch
              checked={c.isActive}
              onCheckedChange={() => handleToggleActive(c)}
              label={`Cupom ${c.code} ativo`}
            />
            <span className="text-[11px] font-bold text-[#6B6157]">{c.isActive ? "Ativo" : "Pausado"}</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {c.badgeLabel && <DesktopPill>{c.badgeLabel}</DesktopPill>}
          {c.showOnHome && (
            <DesktopPill tone="amberText">
              <Home aria-hidden className="h-3 w-3" /> Vitrine
            </DesktopPill>
          )}
          {c.isBannerHighlight && (
            <DesktopPill tone="green">
              <ImageIcon aria-hidden className="h-3 w-3" /> Banner
            </DesktopPill>
          )}
          <DesktopPill tone={c.isActive ? "green" : "neutral"}>{c.isActive ? "Ativo" : "Pausado"}</DesktopPill>
          {isExpired && <DesktopPill tone="red">Expirado</DesktopPill>}
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] font-medium text-[#6B6157]">
          <span className="flex items-center gap-1.5">
            <ShoppingCart aria-hidden className="h-3.5 w-3.5 text-[#9C9188]" />
            {c.minOrderValue ? `Mínimo: R$ ${formatBR(c.minOrderValue)}` : "Sem mínimo"}
          </span>
          <span className="flex items-center gap-1.5 tabular-nums">
            <Users aria-hidden className="h-3.5 w-3.5 text-[#9C9188]" />
            Usos: {c.usageCount || 0}
            {c.maxUsage ? `/${c.maxUsage}` : " (ilimitado)"}
          </span>
          <span className="flex items-center gap-1.5">
            <Calendar aria-hidden className="h-3.5 w-3.5 text-[#9C9188]" />
            Validade: {c.expiresAt ? new Date(c.expiresAt).toLocaleDateString("pt-BR") : "Permanente"}
          </span>
        </div>

        {/* Banner anexado ao cupom (igual ao TicketCard do App) */}
        {c.bannerImageUrl && (
          <div className="flex items-center gap-3 rounded-[18px] border border-[#ECE7E0] bg-white/75 p-2.5">
            <img
              src={c.bannerImageUrl}
              alt={`Banner do cupom ${c.code}`}
              loading="lazy"
              decoding="async"
              className="aspect-[16/9] w-32 shrink-0 rounded-[12px] bg-[#1F1B16]/5 object-cover"
            />
            <div className="flex min-w-0 flex-col gap-1">
              <DesktopPill tone={c.isBannerHighlight ? "green" : "neutral"} className="self-start">
                <ImageIcon aria-hidden className="h-3 w-3" />
                {c.isBannerHighlight ? "No carrossel da Home" : "Fora do carrossel"}
              </DesktopPill>
              {c.badgeLabel && <p className="text-[11px] font-bold text-[#A16207]">Selo: {c.badgeLabel}</p>}
              <p className="text-[11px] font-medium text-[#6B6157]">Prioridade na Home: {c.homePriority ?? 0}</p>
            </div>
          </div>
        )}

        <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-[#ECE7E0] pt-3">
          <button
            type="button"
            aria-pressed={!!c.isBannerHighlight}
            onClick={() => handleToggleBannerHighlight(c)}
            title="Destacar ou remover do Carrossel de Banners da Home"
            className={desktopToggleClass(!!c.isBannerHighlight)}
          >
            <ImageIcon aria-hidden className="h-4 w-4" />
            {c.isBannerHighlight ? "Banner ON" : "Banner"}
          </button>
          <button
            type="button"
            aria-pressed={!!c.showOnHome}
            onClick={() => handleToggleHome(c)}
            title="Destacar ou remover da vitrine da Home"
            className={desktopToggleClass(!!c.showOnHome)}
          >
            <Home aria-hidden className="h-4 w-4" />
            {c.showOnHome ? "Vitrine ON" : "Vitrine"}
          </button>
          <DesktopButton variant="ghost" className="ml-auto min-w-0 px-3.5" onClick={() => handleOpenEdit(c)}>
            <Edit aria-hidden className="h-4 w-4" /> Editar
          </DesktopButton>
          <DesktopButton
            variant="danger"
            icon
            aria-label={`Excluir cupom ${c.code}`}
            title="Excluir cupom"
            onClick={() => handleDelete(c)}
          >
            <Trash2 aria-hidden className="h-4 w-4" />
          </DesktopButton>
        </div>
      </DesktopCard>
    )
  }

  /* ---------------------------- Lista (< 1024px) ---------------------------- */

  const discountText = (c: Coupon) =>
    c.type === "percentage" ? `${formatBR(c.discount)}% OFF` : `R$ ${formatBR(c.discount)} OFF`

  const carouselCoupons = coupons.filter((c) => c.isBannerHighlight && Boolean(c.bannerImageUrl))

  const toggleButtonClass = (on: boolean) =>
    adminButtonClass("ghost", `min-w-0 px-1 ${on ? "border-[#E3A008] bg-[#E3A008]/14 text-[#A16207]" : ""}`)

  const renderMobileCard = (c: Coupon) => {
    const isExpired = c.expiresAt && new Date(c.expiresAt) < new Date()
    const isCopied = copiedId === c.id

    return (
      <GlassCard key={c.id}>
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => handleCopyCode(c.code, c.id)}
            aria-label={`Copiar código ${c.code}`}
            className={`inline-flex min-h-9 min-w-0 items-center gap-1.5 rounded-full bg-[#E3A008]/14 px-3 text-[12px] font-extrabold text-[#A16207] ${adminFocus}`}
          >
            <span className="truncate">{c.code}</span>
            {isCopied ? <Check className="h-3.5 w-3.5 text-[#15803D]" /> : <Copy className="h-3.5 w-3.5" />}
          </button>
          <AdminSwitch
            checked={c.isActive}
            onCheckedChange={() => handleToggleActive(c)}
            label={`Cupom ${c.code} ativo`}
          />
        </div>

        <p className="text-[14px] font-extrabold text-[#1F1B16]">
          {c.title && c.title !== c.code ? c.title : discountText(c)}
        </p>
        <div className="flex flex-wrap gap-1.5">
          <AdminPill tone="red">{discountText(c)}</AdminPill>
          {c.badgeLabel && <AdminPill>{c.badgeLabel}</AdminPill>}
          <AdminPill tone={c.isActive ? "green" : "neutral"}>{c.isActive ? "Ativo" : "Pausado"}</AdminPill>
          {isExpired && <AdminPill tone="red">Expirado</AdminPill>}
        </div>
        <p className="text-[12px] font-medium text-[#6B6157]">
          {c.minOrderValue ? `Mínimo R$ ${formatBR(c.minOrderValue)}` : "Sem mínimo"}
          {" · "}Usos: {c.usageCount || 0}
          {c.maxUsage ? `/${c.maxUsage}` : " (ilimitado)"}
          {" · "}
          {c.expiresAt ? `até ${new Date(c.expiresAt).toLocaleDateString("pt-BR")}` : "Permanente"}
        </p>

        {c.bannerImageUrl && (
          <div className="flex items-center gap-3">
            <img
              src={c.bannerImageUrl}
              alt={`Banner do cupom ${c.code}`}
              loading="lazy"
              decoding="async"
              className="aspect-[16/9] w-24 shrink-0 rounded-[12px] bg-[#1F1B16]/5 object-cover"
            />
            <div className="min-w-0 text-[11px] font-medium text-[#6B6157]">
              <p className="font-bold">{c.isBannerHighlight ? "No carrossel da Home" : "Fora do carrossel"}</p>
              <p>Prioridade na Home: {c.homePriority ?? 0}</p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-[1fr_1fr_1fr_44px] gap-2">
          <button
            type="button"
            aria-pressed={!!c.showOnHome}
            onClick={() => handleToggleHome(c)}
            className={toggleButtonClass(!!c.showOnHome)}
          >
            {c.showOnHome && <Check className="h-3.5 w-3.5" />}
            Vitrine
          </button>
          <button
            type="button"
            aria-pressed={!!c.isBannerHighlight}
            onClick={() => handleToggleBannerHighlight(c)}
            className={toggleButtonClass(!!c.isBannerHighlight)}
          >
            {c.isBannerHighlight && <Check className="h-3.5 w-3.5" />}
            Banner
          </button>
          <AdminButton variant="ghost" className="min-w-0 px-1" onClick={() => handleOpenEdit(c)}>
            <Edit className="h-4 w-4" /> Editar
          </AdminButton>
          <AdminButton
            variant="danger"
            className="px-0"
            aria-label={`Excluir cupom ${c.code}`}
            onClick={() => handleDelete(c)}
          >
            <Trash2 className="h-4 w-4" />
          </AdminButton>
        </div>
      </GlassCard>
    )
  }

  const renderInactiveItem = (c: Coupon) => {
    const expanded = expandedId === c.id
    return (
      <div key={c.id} className="flex flex-col gap-2">
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpandedId(expanded ? null : c.id)}
          className={`flex w-full items-center gap-3 rounded-[22px] border-[1.5px] border-white/95 bg-white/64 p-3 text-left shadow-[0_10px_28px_rgba(122,90,32,0.08)] ${adminFocus}`}
        >
          <AdminIconChip icon={Ticket} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[14px] font-extrabold">{c.code}</span>
            <span className="block truncate text-[11px] font-medium text-[#6B6157]">
              {c.title && c.title !== c.code ? c.title : discountText(c)} · Pausado
            </span>
          </span>
          <ChevronRight
            aria-hidden
            className={`h-5 w-5 shrink-0 text-[#9C9188] transition-transform ${expanded ? "rotate-90" : ""}`}
          />
        </button>
        {expanded && renderMobileCard(c)}
      </div>
    )
  }

  const sectionTitle = (title: string, count: number) => (
    <div className="flex items-center justify-between gap-3">
      <AdminSectionTitle title={title} />
      <span className="text-[12px] font-bold text-[#A16207]">{count}</span>
    </div>
  )

  const emptyActive = (
    <GlassCard>
      <AdminEmptyState
        icon={Ticket}
        title="Nenhum cupom ativo no momento"
        description="Crie um cupom ou reative um pausado."
        action={<AdminButton onClick={handleStartCreation}>Novo cupom</AdminButton>}
      />
    </GlassCard>
  )

  const mobileList = (
    <AdminScreen
      header={
        <AdminHeader
          variant="inner"
          backHref={ADMIN_MORE_HREF}
          backLabel="Voltar para Mais"
          kicker={`${activeCoupons.length} ativo(s) · ${activeBannersCount} banner(s) no ar`}
          title="Cupons"
          action={<AdminHeaderAction icon={Plus} label="Novo cupom" primary onClick={handleStartCreation} />}
        />
      }
    >
      <AdminChips
        ariaLabel="Filtrar cupons"
        value={filterTab}
        onChange={setFilterTab}
        options={[
          { value: "all", label: "Todos", count: coupons.length },
          { value: "banners", label: "Banners Home", count: activeBannersCount },
          { value: "active", label: "Ativos", count: activeCoupons.length },
        ]}
      />

      {loadError && (
        <AdminErrorBanner
          title="Não foi possível carregar os cupons"
          description="Verifique sua conexão."
          onRetry={loadCoupons}
        />
      )}

      {!listLoaded ? (
        <>
          <AdminSkeleton className="h-[120px] rounded-[22px]" />
          <AdminSkeleton className="h-[200px] rounded-[22px]" />
          <AdminSkeleton className="h-[200px] rounded-[22px]" />
        </>
      ) : loadError && coupons.length === 0 ? null : filterTab === "banners" ? (
        <>
          {sectionTitle("Banners promocionais da home", bannerCoupons.length)}
          {bannerCoupons.length === 0 ? (
            <GlassCard>
              <AdminEmptyState
                icon={ImageIcon}
                title="Nenhum banner cadastrado"
                description={'Edite ou crie um cupom e ative a opção "Destacar como banner".'}
                action={<AdminButton onClick={handleStartCreation}>Novo cupom</AdminButton>}
              />
            </GlassCard>
          ) : (
            bannerCoupons.map(renderMobileCard)
          )}
        </>
      ) : (
        <>
          {filterTab === "all" && carouselCoupons.length > 0 && (
            <>
              {sectionTitle("Banners promocionais da home", carouselCoupons.length)}
              {carouselCoupons.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => handleOpenEdit(c)}
                  aria-label={`Editar banner do cupom ${c.code}`}
                  className={`relative flex min-h-[120px] flex-col items-start justify-end gap-1 overflow-hidden rounded-[28px] border-[1.5px] border-white/95 bg-gradient-to-br from-[#E0620F] to-[#C1440E] p-5 text-left text-white ${adminFocus}`}
                >
                  <img
                    src={c.bannerImageUrl as string}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                  <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/80 to-black/25" />
                  <span className="relative rounded-full bg-white/20 px-2.5 py-[5px] text-[11px] font-bold uppercase leading-none">
                    No carrossel
                  </span>
                  <span className="relative text-[20px] font-extrabold leading-tight">{c.title || c.code}</span>
                  <span className="relative text-[12px] font-medium text-white/85">
                    {c.minOrderValue ? `Pedido mínimo R$ ${formatBR(c.minOrderValue)}` : "Sem pedido mínimo"}
                  </span>
                </button>
              ))}
            </>
          )}

          {sectionTitle("Cupons ativos", activeCoupons.length)}
          {activeCoupons.length === 0 ? emptyActive : activeCoupons.map(renderMobileCard)}

          {filterTab === "all" && inactiveCoupons.length > 0 && (
            <>
              {sectionTitle("Cupons inativos", inactiveCoupons.length)}
              {inactiveCoupons.map(renderInactiveItem)}
            </>
          )}
        </>
      )}
    </AdminScreen>
  )

  return (
    <>
      {!isDesktop ? (
        mobileList
      ) : (
    <DesktopPage>
      <DesktopPageHeader
        kicker={`${activeCoupons.length} ativo(s) · ${activeBannersCount} banner(s) no ar`}
        title="Gestão de Cupons"
        subtitle="Crie cupons promocionais, vincule banners 16:9 no carrossel da Home e sincronize com o App e Site."
        actions={
          <DesktopButton onClick={handleStartCreation}>
            <Plus aria-hidden className="h-4 w-4" /> Novo cupom
          </DesktopButton>
        }
      />

      <div className="grid grid-cols-4 gap-5">
        <DesktopStatCard
          label="Cupons ativos"
          value={listLoaded ? activeCoupons.length : "—"}
          detail="Disponíveis para os clientes"
          icon={Ticket}
          iconTone="green"
          valueTone="green"
        />
        <DesktopStatCard
          label="Banners no ar"
          value={listLoaded ? activeBannersCount : "—"}
          detail="No carrossel da Home"
          icon={ImageIcon}
          valueTone="amber"
        />
        <DesktopStatCard
          label="Na vitrine"
          value={listLoaded ? coupons.filter((c) => c.showOnHome).length : "—"}
          detail="Destacados na tela inicial"
          icon={Home}
          iconTone="blue"
        />
        <DesktopStatCard
          label="Pausados"
          value={listLoaded ? inactiveCoupons.length : "—"}
          detail="Fora do ar para os clientes"
          icon={Power}
          iconTone="neutral"
        />
      </div>

      {/* Filtro (igual ao App: Todos / Banners Home / Ativos) */}
      <DesktopChips
        ariaLabel="Filtrar cupons"
        value={filterTab}
        onChange={setFilterTab}
        options={[
          { value: "all", label: "Todos", count: coupons.length },
          { value: "banners", label: "Banners Home", count: activeBannersCount },
          { value: "active", label: "Ativos", count: activeCoupons.length },
        ]}
      />

      {isOffline && (
        <DesktopNotice
          tone="offline"
          title="Você está sem internet"
          description="Os cupons podem estar desatualizados e as alterações só serão salvas quando a conexão voltar."
        />
      )}

      {loadError && (
        <DesktopNotice
          tone="error"
          title="Não foi possível carregar os cupons"
          description="Verifique sua conexão."
          onRetry={loadCoupons}
        />
      )}

      {!listLoaded ? (
        <div role="status" aria-busy="true" aria-label="Carregando cupons" className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <AdminSkeleton key={i} className="h-[232px] rounded-[22px]" />
          ))}
        </div>
      ) : loadError && coupons.length === 0 ? null : filterTab === "banners" ? (
        <section className="flex flex-col gap-3">
          <DesktopSectionTitle title="Banners promocionais da Home" aside={desktopCount(bannerCoupons.length)} />
          {bannerCoupons.length === 0 ? (
            <DesktopEmptyState
              icon={ImageIcon}
              title="Nenhum banner cadastrado"
              description={'Edite ou crie um cupom e ative a opção "Destacar como Banner no Carrossel".'}
              action={<DesktopButton onClick={handleStartCreation}>Novo cupom</DesktopButton>}
            />
          ) : (
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">{bannerCoupons.map(renderTicketCard)}</div>
          )}
        </section>
      ) : (
        <>
          {filterTab === "all" && carouselCoupons.length > 0 && (
            <section className="flex flex-col gap-3">
              <DesktopSectionTitle title="Banners promocionais da Home" aside={desktopCount(carouselCoupons.length)} />
              <div className="grid grid-cols-2 gap-5 xl:grid-cols-3">
                {carouselCoupons.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => handleOpenEdit(c)}
                    aria-label={`Editar banner do cupom ${c.code}`}
                    className={cn(
                      "relative flex aspect-[16/8] flex-col items-start justify-end gap-1 overflow-hidden rounded-[22px] border-[1.5px] border-white/95 bg-gradient-to-br from-[#E0620F] to-[#C1440E] p-5 text-left text-white shadow-[0_10px_28px_rgba(122,90,32,0.08)] transition-transform duration-150 hover:-translate-y-0.5 motion-reduce:transition-none",
                      desktopFocus,
                    )}
                  >
                    <img
                      src={c.bannerImageUrl as string}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                    <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/80 to-black/20" />
                    <span className="relative rounded-full bg-white/20 px-2.5 py-[5px] text-[11px] font-bold uppercase leading-none">
                      No carrossel · Prioridade {c.homePriority ?? 0}
                    </span>
                    <span className="relative truncate text-[20px] font-extrabold leading-tight">{c.title || c.code}</span>
                    <span className="relative text-[12px] font-medium text-white/85">
                      {c.code} · {c.minOrderValue ? `Pedido mínimo R$ ${formatBR(c.minOrderValue)}` : "Sem pedido mínimo"}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}

          <section className="flex flex-col gap-3">
            <DesktopSectionTitle title="Cupons ativos" aside={desktopCount(activeCoupons.length)} />
            {activeCoupons.length === 0 ? (
              <DesktopEmptyState
                icon={Ticket}
                title="Nenhum cupom ativo no momento"
                description="Crie um cupom ou reative um pausado."
                action={<DesktopButton onClick={handleStartCreation}>Novo cupom</DesktopButton>}
              />
            ) : (
              <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">{activeCoupons.map(renderTicketCard)}</div>
            )}
          </section>

          {filterTab === "all" && inactiveCoupons.length > 0 && (
            <section className="flex flex-col gap-3">
              <DesktopSectionTitle title="Inativos / Pausados" aside={desktopCount(inactiveCoupons.length)} />
              <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">{inactiveCoupons.map(renderTicketCard)}</div>
            </section>
          )}
        </>
      )}
    </DesktopPage>
      )}

      {/* Modal 1: Seletor de Template de Cupons (Idêntico ao CouponTemplateSelectorModal do App) */}
      <AdminSheet
        open={isTemplateModalOpen}
        onOpenChange={setIsTemplateModalOpen}
        title="Como quer criar o cupom?"
        subtitle="Do zero ou a partir de uma ideia"
        desktop={
          <DesktopModalContent
            title="Como quer criar o cupom?"
            subtitle="Escolha uma ideia de sucesso ou configure o cupom do zero."
          >
            {/* Opção criar do zero */}
            <button
              type="button"
              onClick={handleSelectScratch}
              className={cn(
                "group flex w-full shrink-0 items-center gap-4 rounded-[18px] border-[1.5px] border-dashed border-[#E3A008]/45 bg-[#E3A008]/[0.06] p-4 text-left transition-colors hover:bg-[#E3A008]/[0.12]",
                desktopFocus,
              )}
            >
              <DesktopIconChip icon={Plus} size={44} />
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-extrabold text-[#1F1B16]">Criar do zero</span>
                <span className="block text-[12px] font-medium text-[#6B6157]">
                  Configurar valores, regras, banners e códigos manualmente
                </span>
              </span>
              <ChevronRight aria-hidden className="h-5 w-5 shrink-0 text-[#9C9188] group-hover:text-[#A16207]" />
            </button>

            <div className="flex shrink-0 items-center gap-3">
              <span aria-hidden className="h-px flex-1 bg-[#ECE7E0]" />
              <span className="text-[11px] font-bold uppercase tracking-[0.04em] text-[#6B6157]">
                Ou escolha um template guia
              </span>
              <span aria-hidden className="h-px flex-1 bg-[#ECE7E0]" />
            </div>

            {/* Templates */}
            <div className="grid grid-cols-2 gap-3">
              {COUPON_TEMPLATES.map((tmpl) => {
                const IconComponent = tmpl.icon
                return (
                  <button
                    key={tmpl.id}
                    type="button"
                    onClick={() => handleSelectTemplate(tmpl)}
                    className={cn(
                      "group flex min-w-0 flex-col gap-2.5 rounded-[18px] border border-[#ECE7E0] bg-white/75 p-4 text-left transition-colors hover:border-[#E3A008]/60 hover:bg-white",
                      desktopFocus,
                    )}
                  >
                    <span className="flex items-start gap-3">
                      <span
                        aria-hidden
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px]"
                        style={{ backgroundColor: `${tmpl.iconColor}24`, color: tmpl.iconColor }}
                      >
                        <IconComponent className="h-5 w-5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="text-[14px] font-extrabold text-[#1F1B16]">{tmpl.title}</span>
                          <DesktopPill tone="amberText">{tmpl.badge}</DesktopPill>
                        </span>
                        <span className="mt-1 block text-[12px] font-medium leading-snug text-[#6B6157]">
                          {tmpl.subtitle}
                        </span>
                      </span>
                    </span>
                    <span className="flex flex-wrap items-center gap-1.5">
                      <DesktopPill tone="neutral">
                        {tmpl.suggestedType === "percentage"
                          ? `${tmpl.suggestedValue}% OFF`
                          : `R$ ${tmpl.suggestedValue} OFF`}
                      </DesktopPill>
                      <DesktopPill tone="neutral">Mínimo R$ {tmpl.suggestedMinOrder}</DesktopPill>
                      <DesktopPill tone="amber">{tmpl.suggestedCode}</DesktopPill>
                      <span className="ml-auto inline-flex items-center gap-1 text-[12px] font-bold text-[#A16207]">
                        Usar ideia <ChevronRight aria-hidden className="h-4 w-4" />
                      </span>
                    </span>
                  </button>
                )
              })}
            </div>
          </DesktopModalContent>
        }
      >
        <AdminSheetButton className="shrink-0" onClick={handleSelectScratch}>
          <Plus className="h-4 w-4" /> Criar do zero
        </AdminSheetButton>
        {COUPON_TEMPLATES.map((tmpl) => (
          <button
            key={tmpl.id}
            type="button"
            onClick={() => handleSelectTemplate(tmpl)}
            className={`flex shrink-0 flex-col gap-1 rounded-[18px] border border-[#ECE7E0] bg-white/75 p-3.5 text-left ${adminFocus}`}
          >
            <span className="flex items-center justify-between gap-3">
              <span className="text-[13px] font-extrabold">{tmpl.title}</span>
              <span className="shrink-0 text-[12px] font-bold text-[#A16207]">Usar ideia ›</span>
            </span>
            <span className="text-[11px] font-medium text-[#6B6157]">{tmpl.subtitle}</span>
            <span className="text-[11px] font-bold text-[#9C9188]">
              {tmpl.badge} ·{" "}
              {tmpl.suggestedType === "percentage" ? `${tmpl.suggestedValue}% OFF` : `R$ ${tmpl.suggestedValue} OFF`}
              {" · "}Mínimo R$ {tmpl.suggestedMinOrder} · {tmpl.suggestedCode}
            </span>
          </button>
        ))}
      </AdminSheet>

      {/* Modal 2: Formulário Completo com Banner Carrossel e Live Ticket Preview (Idêntico ao AdminCupons do App) */}
      <AdminSheet
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
        preventOutsideClose
        title={
          formStep === 2
            ? "Validade e limites"
            : editingCoupon
            ? `Editar cupom (${editingCoupon.code})`
            : "Configurar cupom"
        }
        subtitle={formStep === 1 ? "Desconto e vitrine" : "Passo 2 do cupom"}
        footer={
          formStep === 1 ? (
            <>
              <AdminSheetButton key="cancel" variant="ghost" onClick={() => setIsModalOpen(false)}>
                Cancelar
              </AdminSheetButton>
              <AdminSheetButton
                key="next"
                onClick={() => {
                  if (validateDiscountStep()) setFormStep(2)
                }}
              >
                Continuar
              </AdminSheetButton>
            </>
          ) : (
            <>
              <AdminSheetButton key="back" variant="ghost" onClick={() => setFormStep(1)} disabled={isSaving}>
                Voltar
              </AdminSheetButton>
              <AdminSheetButton key="save" type="submit" form="coupon-mobile-form" disabled={isSaving}>
                {isSaving ? "Salvando..." : editingCoupon ? "Salvar alterações" : "Criar cupom"}
              </AdminSheetButton>
            </>
          )
        }
        desktop={
          <DesktopModalContent
            preventOutsideClose
            title={editingCoupon ? `Editar cupom (${editingCoupon.code})` : "Novo cupom"}
            subtitle="Desconto, vitrine da Home, validade e regras do cupom"
            footer={
              <>
                <DesktopModalButton variant="ghost" onClick={() => setIsModalOpen(false)} disabled={isSaving}>
                  Cancelar
                </DesktopModalButton>
                <DesktopModalButton type="submit" form="coupon-desktop-form" disabled={isSaving}>
                  {isSaving ? "Salvando..." : editingCoupon ? "Salvar alterações" : "Criar cupom"}
                </DesktopModalButton>
              </>
            }
          >
            <form id="coupon-desktop-form" onSubmit={handleSave} className="grid grid-cols-2 gap-6">
              {/* Coluna esquerda: desconto e vitrine */}
              <div className="flex min-w-0 flex-col gap-4">
                <DesktopModalSectionLabel>Desconto e vitrine</DesktopModalSectionLabel>

                <div className="flex flex-col gap-1.5">
                  <p className="text-[11px] font-bold text-[#6B6157]">Tipo de desconto *</p>
                  <AdminSegmented
                    ariaLabel="Tipo de desconto"
                    value={type}
                    onChange={setType}
                    options={[
                      { value: "fixed", label: "Valor fixo (R$)" },
                      { value: "percentage", label: "Porcentagem (%)" },
                    ]}
                  />
                </div>

                <AdminField
                  label={type === "fixed" ? "Valor do desconto (R$) *" : "Percentual de desconto (%) *"}
                  htmlFor="cpd-discount"
                >
                  <input
                    id="cpd-discount"
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    value={discount}
                    onChange={(e) => setDiscount(e.target.value)}
                    placeholder={type === "fixed" ? "Ex: 10,00" : "Ex: 15"}
                    required
                    className={adminInputClass}
                  />
                </AdminField>

                <AdminField label="Código do cupom (opcional)" htmlFor="cpd-code" hint="Vazio = gera automático (ex: DESCONTO10PCT)">
                  <input
                    id="cpd-code"
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    placeholder="Ex: BATATA10"
                    maxLength={20}
                    className={`${adminInputClass} uppercase`}
                  />
                </AdminField>

                <div className="grid grid-cols-2 gap-3">
                  <AdminField label="Badge / etiqueta (opcional)" htmlFor="cpd-badge">
                    <input
                      id="cpd-badge"
                      value={badgeLabel}
                      onChange={(e) => setBadgeLabel(e.target.value.toUpperCase())}
                      placeholder="Ex: NOVIDADE, 1º PEDIDO"
                      maxLength={18}
                      className={adminInputClass}
                    />
                  </AdminField>
                  <AdminField label="Pedido mínimo (R$)" htmlFor="cpd-min">
                    <input
                      id="cpd-min"
                      type="number"
                      inputMode="decimal"
                      step="0.01"
                      value={minOrder}
                      onChange={(e) => setMinOrder(e.target.value)}
                      placeholder="Vazio = sem mínimo"
                      className={adminInputClass}
                    />
                  </AdminField>
                </div>

                <DesktopSwitchRow
                  label="Mostrar código no título"
                  hint={'Exibe o código no card em vez de "10% OFF"'}
                  checked={showCodeInTitle}
                  onCheckedChange={setShowCodeInTitle}
                />
                <DesktopSwitchRow
                  label="Exibir na Home"
                  hint="Destaca o cupom na vitrine da tela inicial"
                  checked={showOnHome}
                  onCheckedChange={setShowOnHome}
                />
                <DesktopSwitchRow
                  tone="amber"
                  label="Destacar como banner no carrossel"
                  hint="Vincular imagem promocional de destaque na Home (App & Site)"
                  checked={isBannerHighlight}
                  onCheckedChange={setIsBannerHighlight}
                />

                {/* Configuração do banner (igual ao bannerConfigBox do App) */}
                {isBannerHighlight && (
                  <AdminSheetBlock className="gap-3">
                    <p className="text-[13px] font-extrabold text-[#1F1B16]">Imagem do banner *</p>
                    <p className="rounded-[12px] bg-[#E3A008]/[0.10] p-2.5 text-[11px] font-medium leading-relaxed text-[#7A4B00]">
                      Proporção recomendada: 16:9 (ex: 1920×1080 ou 1080×608). O carrossel da Home no App e no Site se
                      adapta automaticamente e aplica o cupom ao clicar.
                    </p>

                    <PhotoBankPicker
                      value={bannerImageUrl}
                      onSelect={setBannerImageUrl}
                      enabled={isModalOpen && isBannerHighlight}
                      usedUrls={usedBannerUrls}
                      category="promo"
                      emptyUsedMessage="Todas as fotos do banco já estão em uso em outros cupons."
                      hidePreview
                    />

                    <AdminField label="Ou cole uma URL manualmente" htmlFor="cpd-url">
                      <input
                        id="cpd-url"
                        value={bannerImageUrl}
                        onChange={(e) => setBannerImageUrl(e.target.value)}
                        placeholder="https://... ou /api/images/..."
                        className={adminInputClass}
                      />
                    </AdminField>

                    <DesktopButton
                      variant="amberSoft"
                      onClick={() => {
                        loadLibraryImages()
                        setLibraryModalVisible(true)
                      }}
                    >
                      <ImageIcon aria-hidden className="h-4 w-4" /> Abrir biblioteca completa
                    </DesktopButton>

                    <AdminField label="Prioridade na Home (0 a 100)" htmlFor="cpd-priority">
                      <input
                        id="cpd-priority"
                        type="number"
                        inputMode="numeric"
                        value={homePriority}
                        onChange={(e) => setHomePriority(e.target.value)}
                        placeholder="0"
                        className={adminInputClass}
                      />
                    </AdminField>

                    {Boolean(bannerImageUrl.trim()) && (
                      <div className="flex flex-col gap-2">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-[11px] font-bold text-[#6B6157]">Pré-visualização do banner</p>
                          <button
                            type="button"
                            onClick={() => setBannerImageUrl("")}
                            className={cn(
                              "inline-flex h-8 items-center gap-1 rounded-[10px] px-2.5 text-[12px] font-bold text-[#C1440E] hover:bg-[#C1440E]/10",
                              desktopFocus,
                            )}
                          >
                            <X aria-hidden className="h-3.5 w-3.5" /> Remover
                          </button>
                        </div>
                        <AdminImageArea className="aspect-[16/9] w-full">
                          {!isSafeBannerUrl(bannerImageUrl) || bannerPreviewError ? (
                            <span className="flex flex-col items-center gap-1.5 px-4 text-center text-[12px] font-bold text-[#5A3A00]">
                              <ImageIcon aria-hidden className="h-6 w-6" />
                              {!isSafeBannerUrl(bannerImageUrl)
                                ? "URL inválida para pré-visualização"
                                : "Não foi possível carregar a imagem do banner"}
                            </span>
                          ) : (
                            <img
                              src={bannerImageUrl.trim()}
                              alt="Preview do banner"
                              onError={() => setBannerPreviewError(true)}
                              className="h-full w-full object-cover"
                            />
                          )}
                          {Boolean(badgeLabel) && (
                            <span className="absolute left-2.5 top-2.5 rounded-full bg-black/75 px-2.5 py-1 text-[10px] font-extrabold text-white">
                              {badgeLabel}
                            </span>
                          )}
                        </AdminImageArea>
                      </div>
                    )}
                  </AdminSheetBlock>
                )}
              </div>

              {/* Coluna direita: validade, limites, regras e prévia */}
              <div className="flex min-w-0 flex-col gap-4">
                <DesktopModalSectionLabel>Validade e limites</DesktopModalSectionLabel>

                <DesktopSwitchRow
                  label="Cupom permanente"
                  hint="Sem data de expiração"
                  checked={isPermanent}
                  onCheckedChange={setIsPermanent}
                />
                {!isPermanent && (
                  <AdminField label="Data de expiração *" htmlFor="cpd-expires">
                    <input
                      id="cpd-expires"
                      type="date"
                      value={expiresAt}
                      onChange={(e) => setExpiresAt(e.target.value)}
                      min={new Date().toISOString().split("T")[0]}
                      required
                      className={adminInputClass}
                    />
                  </AdminField>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <AdminField label="Limite global" htmlFor="cpd-max">
                    <input
                      id="cpd-max"
                      type="number"
                      inputMode="numeric"
                      value={maxUsage}
                      onChange={(e) => setMaxUsage(e.target.value)}
                      placeholder="Ilimitado"
                      className={adminInputClass}
                    />
                  </AdminField>
                  <AdminField label="Limite por pessoa" htmlFor="cpd-max-user">
                    <input
                      id="cpd-max-user"
                      type="number"
                      inputMode="numeric"
                      value={maxUsagePerUser}
                      onChange={(e) => setMaxUsagePerUser(e.target.value)}
                      placeholder="Ilimitado"
                      className={adminInputClass}
                    />
                  </AdminField>
                </div>

                {availableCategories.length > 0 && (
                  <div role="group" aria-label="Categorias válidas" className="flex flex-col gap-1.5">
                    <p className="text-[11px] font-bold text-[#6B6157]">Categorias válidas (opcional)</p>
                    <div className="flex flex-wrap gap-2">
                      {availableCategories.map((cat) => {
                        const selected = restrictedCategories.includes(cat)
                        return (
                          <button
                            key={cat}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => toggleCategory(cat)}
                            className={cn(
                              "h-9 rounded-full px-3.5 text-[12px] font-bold transition-colors",
                              selected
                                ? "bg-[#1F1B16] text-white"
                                : "border border-[#ECE7E0] bg-white text-[#6B6157] hover:text-[#1F1B16]",
                              desktopFocus,
                            )}
                          >
                            {cat}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}

                <AdminField label="Regras do cupom (editável)" htmlFor="cpd-rules">
                  <textarea
                    id="cpd-rules"
                    rows={5}
                    value={rulesText}
                    onChange={(e) => {
                      setRulesText(e.target.value)
                      setRulesEdited(true)
                    }}
                    className={adminInputClass}
                  />
                </AdminField>

                {/* Prévia do ticket (design da Home) */}
                {discount.trim() !== "" && (
                  <div className="flex flex-col gap-2">
                    <DesktopModalSectionLabel>Pré-visualização (design da Home)</DesktopModalSectionLabel>
                    <div className="flex w-full flex-col rounded-[18px] bg-[#F7F4EF] p-2">
                      <div className="rounded-t-2xl border-x-[1.5px] border-t-[1.5px] border-[#E5E7EB] bg-white px-3.5 pb-2 pt-3">
                        <div className="flex items-center gap-2.5">
                          <img src="/assets/cuponverde.png" alt="" className="h-10 w-10 shrink-0 object-contain" />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <p className="truncate text-base font-black leading-tight tracking-tight text-[#1F1B16]">
                                {preview.discountLabel}
                              </p>
                              {preview.badge && (
                                <span className="rounded-full bg-[#E3A008]/20 px-1.5 py-0.5 text-[9px] font-extrabold text-[#8A6100]">
                                  {preview.badge}
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 truncate text-[11px] font-medium text-[#6B7280]">{preview.minOrderText}</p>
                          </div>
                        </div>
                      </div>
                      <div aria-hidden className="relative flex h-3.5 items-center justify-between bg-white">
                        <div className="relative h-3.5 w-2 shrink-0 overflow-hidden">
                          <div className="absolute -left-[7px] top-0 h-3.5 w-3.5 rounded-full border-[1.5px] border-[#E5E7EB] bg-[#F7F4EF]" />
                        </div>
                        <div className="mx-2 flex-1 border-t border-dashed border-[#D1D5DB]" />
                        <div className="relative h-3.5 w-2 shrink-0 overflow-hidden">
                          <div className="absolute -right-[7px] top-0 h-3.5 w-3.5 rounded-full border-[1.5px] border-[#E5E7EB] bg-[#F7F4EF]" />
                        </div>
                      </div>
                      <div className="rounded-b-2xl border-x-[1.5px] border-b-[1.5px] border-[#E5E7EB] bg-white px-3 pb-2.5 pt-1.5">
                        <div className="flex w-full items-center justify-between rounded-lg border-[1.2px] border-dashed border-[#D1D5DB] bg-[#F9FAFB] px-2.5 py-1.5">
                          <div className="flex items-center gap-1.5 truncate">
                            <Copy aria-hidden className="h-3.5 w-3.5 shrink-0 text-[#A16207]" />
                            <span className="truncate text-xs font-black tracking-wide text-[#1F1B16]">{preview.code}</span>
                          </div>
                          <span className="ml-1.5 shrink-0 text-[11px] font-extrabold text-[#A16207]">Copiar</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </form>
          </DesktopModalContent>
        }
      >
        <form id="coupon-mobile-form" onSubmit={handleSave} className="flex flex-col gap-3">
          {formStep === 1 ? (
            <>
              <AdminSegmented
                ariaLabel="Tipo de desconto"
                value={type}
                onChange={setType}
                options={[
                  { value: "percentage", label: "Percentual %" },
                  { value: "fixed", label: "Valor R$" },
                ]}
              />
              <div className="grid grid-cols-2 gap-3">
                <AdminField label={type === "fixed" ? "Valor (R$) *" : "Percentual (%) *"} htmlFor="cp-discount">
                  <input
                    id="cp-discount"
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    value={discount}
                    onChange={(e) => setDiscount(e.target.value)}
                    placeholder={type === "fixed" ? "Ex: 10,00" : "Ex: 15"}
                    className={adminInputClass}
                  />
                </AdminField>
                <AdminField label="Código (opcional)" htmlFor="cp-code">
                  <input
                    id="cp-code"
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    placeholder="Automático"
                    maxLength={20}
                    className={`${adminInputClass} uppercase`}
                  />
                </AdminField>
                <AdminField label="Badge (opcional)" htmlFor="cp-badge">
                  <input
                    id="cp-badge"
                    value={badgeLabel}
                    onChange={(e) => setBadgeLabel(e.target.value.toUpperCase())}
                    placeholder="Ex: NOVIDADE"
                    maxLength={18}
                    className={adminInputClass}
                  />
                </AdminField>
                <AdminField label="Pedido mínimo (R$)" htmlFor="cp-min">
                  <input
                    id="cp-min"
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    value={minOrder}
                    onChange={(e) => setMinOrder(e.target.value)}
                    placeholder="Sem mínimo"
                    className={adminInputClass}
                  />
                </AdminField>
              </div>
              <AdminSwitchRow
                label="Mostrar código no título"
                hint={'Exibe o código no card em vez de "10% OFF"'}
                checked={showCodeInTitle}
                onCheckedChange={setShowCodeInTitle}
              />
              <AdminSwitchRow
                label="Exibir na Home"
                hint="Destaca o cupom na vitrine da tela inicial"
                checked={showOnHome}
                onCheckedChange={setShowOnHome}
              />
              <AdminSwitchRow
                label="Destacar como banner"
                hint="Imagem promocional no carrossel da Home (App e Site)"
                checked={isBannerHighlight}
                onCheckedChange={setIsBannerHighlight}
              />

              {isBannerHighlight && (
                <>
                  <AdminSheetBlock>
                    <p className="text-[13px] font-extrabold">Imagem do banner *</p>
                    <p className="text-[11px] font-medium text-[#6B6157]">
                      Proporção recomendada 16:9 (ex: 1920×1080). Ao clicar no banner, o cupom é aplicado.
                    </p>
                    {Boolean(bannerImageUrl.trim()) && (
                      <>
                        <AdminImageArea className="aspect-[16/9] w-full">
                          {!isSafeBannerUrl(bannerImageUrl) || bannerPreviewError ? (
                            <span className="px-4 text-center text-[12px] font-bold text-[#5A3A00]">
                              {!isSafeBannerUrl(bannerImageUrl)
                                ? "URL inválida para pré-visualização"
                                : "Não foi possível carregar a imagem do banner"}
                            </span>
                          ) : (
                            <img
                              src={bannerImageUrl.trim()}
                              alt="Preview do banner"
                              onError={() => setBannerPreviewError(true)}
                              className="h-full w-full object-cover"
                            />
                          )}
                          {Boolean(badgeLabel) && (
                            <span className="absolute left-2.5 top-2.5 rounded-full bg-black/75 px-2.5 py-1 text-[10px] font-extrabold text-white">
                              {badgeLabel}
                            </span>
                          )}
                        </AdminImageArea>
                        <AdminButton variant="danger" onClick={() => setBannerImageUrl("")}>
                          <X className="h-4 w-4" /> Remover imagem
                        </AdminButton>
                      </>
                    )}
                    <PhotoBankPicker
                      value={bannerImageUrl}
                      onSelect={setBannerImageUrl}
                      enabled={isModalOpen && isBannerHighlight}
                      usedUrls={usedBannerUrls}
                      category="promo"
                      emptyUsedMessage="Todas as fotos do banco já estão em uso em outros cupons."
                      hidePreview
                    />
                    <AdminField label="Ou cole uma URL manualmente" htmlFor="cp-url">
                      <input
                        id="cp-url"
                        value={bannerImageUrl}
                        onChange={(e) => setBannerImageUrl(e.target.value)}
                        placeholder="https://... ou /api/images/..."
                        className={adminInputClass}
                      />
                    </AdminField>
                    <AdminButton
                      variant="ghost"
                      onClick={() => {
                        loadLibraryImages()
                        setLibraryModalVisible(true)
                      }}
                    >
                      <ImageIcon className="h-4 w-4" /> Abrir biblioteca completa
                    </AdminButton>
                  </AdminSheetBlock>
                  <AdminField label="Prioridade na Home (0 a 100)" htmlFor="cp-priority">
                    <input
                      id="cp-priority"
                      type="number"
                      inputMode="numeric"
                      value={homePriority}
                      onChange={(e) => setHomePriority(e.target.value)}
                      placeholder="0"
                      className={adminInputClass}
                    />
                  </AdminField>
                </>
              )}
            </>
          ) : (
            <>
              <AdminSwitchRow
                label="Cupom permanente"
                hint="Sem data de expiração"
                checked={isPermanent}
                onCheckedChange={setIsPermanent}
              />
              {!isPermanent && (
                <AdminField label="Data de expiração *" htmlFor="cp-expires">
                  <input
                    id="cp-expires"
                    type="date"
                    value={expiresAt}
                    onChange={(e) => setExpiresAt(e.target.value)}
                    min={new Date().toISOString().split("T")[0]}
                    required
                    className={adminInputClass}
                  />
                </AdminField>
              )}
              <div className="grid grid-cols-2 gap-3">
                <AdminField label="Limite global" htmlFor="cp-max">
                  <input
                    id="cp-max"
                    type="number"
                    inputMode="numeric"
                    value={maxUsage}
                    onChange={(e) => setMaxUsage(e.target.value)}
                    placeholder="Ilimitado"
                    className={adminInputClass}
                  />
                </AdminField>
                <AdminField label="Por pessoa" htmlFor="cp-max-user">
                  <input
                    id="cp-max-user"
                    type="number"
                    inputMode="numeric"
                    value={maxUsagePerUser}
                    onChange={(e) => setMaxUsagePerUser(e.target.value)}
                    placeholder="Ilimitado"
                    className={adminInputClass}
                  />
                </AdminField>
              </div>
              {availableCategories.length > 0 && (
                <div role="group" aria-label="Categorias válidas" className="flex flex-col gap-1.5">
                  <p className="text-[11px] font-bold text-[#6B6157]">Categorias válidas (opcional)</p>
                  <div className="flex flex-wrap gap-1.5">
                    {availableCategories.map((cat) => {
                      const selected = restrictedCategories.includes(cat)
                      return (
                        <button
                          key={cat}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => toggleCategory(cat)}
                          className={`min-h-9 rounded-full px-3.5 text-[12px] font-bold ${
                            selected ? "bg-[#1F1B16] text-white" : "border border-[#ECE7E0] bg-white text-[#6B6157]"
                          } ${adminFocus}`}
                        >
                          {cat}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}
              <AdminField label="Regras do cupom (editável)" htmlFor="cp-rules">
                <textarea
                  id="cp-rules"
                  rows={5}
                  value={rulesText}
                  onChange={(e) => {
                    setRulesText(e.target.value)
                    setRulesEdited(true)
                  }}
                  className={adminInputClass}
                />
              </AdminField>
              {discount.trim() !== "" && (
                <AdminSheetBlock>
                  <p className="text-[11px] font-bold uppercase text-[#9C9188]">Prévia na Home</p>
                  <AdminImageArea className="min-h-[96px] flex-col gap-0.5 p-3 text-center text-[#5A3A00]">
                    <p className="text-[15px] font-extrabold">{preview.discountLabel}</p>
                    {preview.badge && <p className="text-[11px] font-extrabold">{preview.badge}</p>}
                    <p className="text-[11px] font-medium">{preview.minOrderText}</p>
                    <p className="text-[12px] font-bold">Use {preview.code}</p>
                  </AdminImageArea>
                </AdminSheetBlock>
              )}
            </>
          )}
        </form>
      </AdminSheet>

      {/* Modal 3: Seletor do Banco de Imagens do App (Idêntico ao libraryModalVisible do App) */}
      <AdminSheet
        open={libraryModalVisible}
        onOpenChange={setLibraryModalVisible}
        title="Banco de imagens"
        subtitle="Toque em uma imagem para vinculá-la ao banner"
        desktop={
          <DesktopModalContent
            title="Banco de imagens do App & Site"
            subtitle="Clique em uma imagem para vinculá-la ao banner promocional"
          >
            <DesktopChips
              className="shrink-0"
              ariaLabel="Filtrar imagens"
              value={libraryCategory}
              onChange={setLibraryCategory}
              options={[
                { value: "all", label: "Todas", count: libraryImages.length },
                { value: "products", label: "Cardápio", count: libraryImages.filter((i) => i.category === "products").length },
                {
                  value: "banners",
                  label: "Galeria & Banners",
                  count: libraryImages.filter((i) => i.category === "banners").length,
                },
              ]}
            />
            {loadingLibrary ? (
              <div role="status" aria-busy="true" aria-label="Carregando imagens do catálogo" className="grid grid-cols-4 gap-3">
                {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                  <AdminSkeleton key={i} className="aspect-[16/13] rounded-[14px]" />
                ))}
              </div>
            ) : libraryImages.filter((img) => libraryCategory === "all" || img.category === libraryCategory).length === 0 ? (
              <DesktopEmptyState
                icon={ImageIcon}
                title={libraryImages.length === 0 ? "Nenhuma imagem encontrada no banco" : "Nenhuma imagem nesta categoria"}
                description={
                  libraryImages.length === 0
                    ? 'Use o botão "Subir da Galeria" no cupom ou cole uma URL manualmente.'
                    : "Escolha outra categoria acima."
                }
                action={
                  libraryImages.length === 0 ? (
                    <DesktopButton variant="ghost" onClick={loadLibraryImages}>
                      Tentar de novo
                    </DesktopButton>
                  ) : undefined
                }
              />
            ) : (
              <div className="grid grid-cols-4 gap-3">
                {libraryImages
                  .filter((img) => libraryCategory === "all" || img.category === libraryCategory)
                  .map((img) => {
                    const isSelected = bannerImageUrl === img.url
                    return (
                      <button
                        key={img.id}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => {
                          setBannerImageUrl(img.url)
                          setLibraryModalVisible(false)
                          appToast.success("Imagem vinculada ao banner!")
                        }}
                        className={cn(
                          "group relative min-w-0 overflow-hidden rounded-[14px] border-2 bg-white text-left transition-colors",
                          isSelected ? "border-[#E3A008]" : "border-[#ECE7E0] hover:border-[#E3A008]/60",
                          desktopFocus,
                        )}
                      >
                        <span className="block aspect-[16/10] overflow-hidden bg-[#1F1B16]/5">
                          <img
                            src={img.previewUri}
                            alt=""
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105 motion-reduce:transition-none"
                          />
                        </span>
                        {isSelected && (
                          <span className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#E3A008] text-[#1F1B16]">
                            <Check aria-hidden className="h-3.5 w-3.5" />
                          </span>
                        )}
                        <span className="block p-2">
                          <span className="block text-[9px] font-extrabold uppercase text-[#9C9188]">{img.categoryLabel}</span>
                          <span className="block truncate text-[12px] font-bold text-[#1F1B16]">{img.name}</span>
                        </span>
                      </button>
                    )
                  })}
              </div>
            )}
          </DesktopModalContent>
        }
      >
        <AdminChips
          ariaLabel="Filtrar imagens"
          value={libraryCategory}
          onChange={setLibraryCategory}
          options={[
            { value: "all", label: "Todas", count: libraryImages.length },
            { value: "products", label: "Cardápio", count: libraryImages.filter((i) => i.category === "products").length },
            { value: "banners", label: "Galeria & Banners", count: libraryImages.filter((i) => i.category === "banners").length },
          ]}
        />
        {loadingLibrary ? (
          <div className="grid grid-cols-2 gap-2.5">
            {[0, 1, 2, 3].map((i) => (
              <AdminSkeleton key={i} className="aspect-[16/12]" />
            ))}
          </div>
        ) : libraryImages.length === 0 ? (
          <AdminEmptyState
            icon={ImageIcon}
            title="Nenhuma imagem encontrada"
            description="Volte ao cupom e envie uma foto, ou cole uma URL."
            action={
              <AdminButton variant="ghost" onClick={loadLibraryImages}>
                Tentar de novo
              </AdminButton>
            }
          />
        ) : (
          <div className="grid grid-cols-2 gap-2.5">
            {libraryImages
              .filter((img) => libraryCategory === "all" || img.category === libraryCategory)
              .map((img) => (
                <button
                  key={img.id}
                  type="button"
                  aria-pressed={bannerImageUrl === img.url}
                  onClick={() => {
                    setBannerImageUrl(img.url)
                    setLibraryModalVisible(false)
                    appToast.success("Imagem vinculada ao banner!")
                  }}
                  className={`min-w-0 overflow-hidden rounded-[14px] border-2 bg-white text-left ${
                    bannerImageUrl === img.url ? "border-[#E3A008]" : "border-[#ECE7E0]"
                  } ${adminFocus}`}
                >
                  <img
                    src={img.previewUri}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="aspect-[16/10] w-full object-cover"
                  />
                  <span className="block p-2">
                    <span className="block text-[9px] font-extrabold uppercase text-[#9C9188]">{img.categoryLabel}</span>
                    <span className="block truncate text-[11px] font-bold">{img.name}</span>
                  </span>
                </button>
              ))}
          </div>
        )}
      </AdminSheet>

      {!isDesktop && (
        <AdminConfirmSheet
          open={Boolean(couponToDelete)}
          onClose={() => setCouponToDelete(null)}
          title="Excluir cupom?"
          description={`Excluir o cupom "${couponToDelete?.code ?? ""}"? Esta ação não pode ser desfeita.`}
          confirmLabel="Excluir"
          destructive
          onConfirm={() => void confirmDeleteCoupon()}
        />
      )}

      <DesktopConfirmModal
        open={isDesktop && Boolean(couponToDelete)}
        onClose={() => setCouponToDelete(null)}
        title="Excluir cupom?"
        description={`Excluir o cupom "${couponToDelete?.code ?? ""}"? Esta ação não pode ser desfeita.`}
        confirmLabel="Excluir"
        destructive
        onConfirm={() => void confirmDeleteCoupon()}
      />
    </>
  )
}
