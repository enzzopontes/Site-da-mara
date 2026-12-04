"use client"

import { useState, useEffect, useMemo, useRef } from "react"
import {
  ResponsiveModal,
  ResponsiveModalContent,
  ResponsiveModalTitle,
  ResponsiveModalDescription,
} from "@/components/ui/responsive-modal"
import { useCart } from "@/lib/cart-context"
import { secureRandomInt } from "@/lib/secure-random"
import { useAuth } from "@/lib/auth-context"
import { appToast } from "@/lib/app-toast"
import { AlertCircle, ArrowLeft, ChevronLeft, Minus, Plus, RefreshCw, ShoppingCart, Tag } from "lucide-react"
import { MeltDrips } from "@/components/melt-drips"
import { storeStatusManager, type StoreStatus } from "@/lib/store-status-manager"
import { Skeleton } from "@/components/ui/skeleton"
import { adicionaisManager } from "@/lib/adicionais-manager"
import { normalizeLegacyCategorySlug } from "@/lib/category-icons"
import { createBrowserClient } from "@/lib/supabase/client"
import { trackViewContent } from "@/lib/meta-pixel"

export interface Adicional {
  id: string
  name: string
  price: number
  adicional_categoria?: string | null
  available?: boolean
}

export interface Product {
  id: string
  name: string
  description: string
  price: number
  image: string
  category?: string
  available?: boolean
  adicionais?: Adicional[]
}

interface DrinkProduct {
  id: string
  name: string
  price: number
  image: string
  category?: string
  description?: string
}

interface AddToCartDialogProps {
  product: Product
  open: boolean
  onOpenChange: (open: boolean) => void
  categoryRules?: { allowsAddons?: boolean; allowsNotes?: boolean }
  editMode?: boolean
  initialQuantity?: number
  initialObservacoes?: string
  initialPastaType?: "penne" | "parafuso" | "espaguete" | string
  initialAdicionais?: Array<{ id?: string; name: string; price: number; quantity?: number }>
  onSaveEdit?: (updated: {
    price: number
    quantity: number
    observacoes?: string
    pastaType?: "penne" | "parafuso" | "espaguete"
    adicionais: Array<{ id: string; name: string; price: number; quantity: number }>
  }) => void
}

// Frases fixas idênticas ao aplicativo mobile (5 variações cada com sorteio/rodízio a cada abertura)
const FRASES_CATEGORIA: Record<string, string[]> = {
  molho: ["Que tal um molho?", "Bora escolher um molho?", "Um molhinho especial?", "Qual molho vai ser?", "Dá um toque com molho?"],
  molhos: ["Que tal um molho?", "Bora escolher um molho?", "Um molhinho especial?", "Qual molho vai ser?", "Dá um toque com molho?"],
  bebida: ["Bora escolher uma bebida?", "Vai querer algo pra beber?", "Que tal matar a sede?", "Escolha sua bebida", "Falta a bebida, hein?"],
  bebidas: ["Bora escolher uma bebida?", "Vai querer algo pra beber?", "Que tal matar a sede?", "Escolha sua bebida", "Falta a bebida, hein?"],
  borda: ["Vamos turbinar a borda?", "Que tal recheiar a borda?", "Borda recheada, bora?", "Dá um up na borda?", "Escolha sua borda"],
  bordas: ["Vamos turbinar a borda?", "Que tal recheiar a borda?", "Borda recheada, bora?", "Dá um up na borda?", "Escolha sua borda"],
  sabor: ["Qual vai ser o sabor?", "Escolha o seu sabor", "Bora escolher o sabor?", "Qual sabor você quer?", "Hora de escolher o sabor"],
  sabores: ["Qual vai ser o sabor?", "Escolha o seu sabor", "Bora escolher o sabor?", "Qual sabor você quer?", "Hora de escolher o sabor"],
  extra: ["Vai querer um extra?", "Bora caprichar com um extra?", "Que tal um extra?", "Dá um upgrade extra?", "Adiciona um extra?"],
  extras: ["Vai querer um extra?", "Bora caprichar com um extra?", "Que tal um extra?", "Dá um upgrade extra?", "Adiciona um extra?"],
  adicional: ["Bora dar um upgrade?", "Que tal turbinar o pedido?", "Vai querer adicionar algo?", "Capricha no pedido?", "Adiciona um extra especial?"],
  adicionais: ["Bora dar um upgrade?", "Que tal turbinar o pedido?", "Vai querer adicionar algo?", "Capricha no pedido?", "Adiciona um extra especial?"],
  queijo: ["Mais queijo, por favor?", "Bora caprichar no queijo?", "Um queijo a mais?", "Reforça o queijo?", "Queijo nunca é demais"],
  queijos: ["Mais queijo, por favor?", "Bora caprichar no queijo?", "Um queijo a mais?", "Reforça o queijo?", "Queijo nunca é demais"],
  carne: ["Reforça a carne?", "Bora turbinar a carne?", "Mais carne, por favor?", "Dá um up na carne?", "Capricha na carne?"],
  carnes: ["Reforça a carne?", "Bora turbinar a carne?", "Mais carne, por favor?", "Dá um up na carne?", "Capricha na carne?"],
  bacon: ["Bacon nunca é demais", "Bora colocar bacon?", "Um bacon a mais?", "Que tal reforçar com bacon?", "Dá um crocante com bacon?"],
  acompanhamento: ["Que tal um acompanhamento?", "Falta um acompanhamento", "Vai querer acompanhar com algo?", "Escolha seu acompanhamento", "Bora completar o pedido?"],
  acompanhamentos: ["Que tal um acompanhamento?", "Falta um acompanhamento", "Vai querer acompanhar com algo?", "Escolha seu acompanhamento", "Bora completar o pedido?"],
  cobertura: ["Escolha sua cobertura", "Que tal uma cobertura?", "Bora escolher a cobertura?", "Vai de qual cobertura?", "Capricha na cobertura?"],
  coberturas: ["Escolha sua cobertura", "Que tal uma cobertura?", "Bora escolher a cobertura?", "Vai de qual cobertura?", "Capricha na cobertura?"],
  recheio: ["Qual recheio hoje?", "Escolha o recheio", "Bora escolher o recheio?", "Vai de qual recheio?", "Que tal um recheio especial?"],
  recheios: ["Qual recheio hoje?", "Escolha o recheio", "Bora escolher o recheio?", "Vai de qual recheio?", "Que tal um recheio especial?"],
  proteina: ["Quer reforçar a proteína?", "Bora turbinar a proteína?", "Mais proteína, por favor?", "Dá um up na proteína?", "Capricha na proteína?"],
  proteinas: ["Quer reforçar a proteína?", "Bora turbinar a proteína?", "Mais proteína, por favor?", "Dá um up na proteína?", "Capricha na proteína?"],
  doce: ["Um docinho pra fechar?", "Que tal uma sobremesa?", "Bora fechar com um doce?", "Falta um docinho", "Vai de sobremesa?"],
  doces: ["Um docinho pra fechar?", "Que tal uma sobremesa?", "Bora fechar com um doce?", "Falta um docinho", "Vai de sobremesa?"],
  sobremesa: ["Um docinho pra fechar?", "Que tal uma sobremesa?", "Bora fechar com um doce?", "Falta um docinho", "Vai de sobremesa?"],
  sobremesas: ["Um docinho pra fechar?", "Que tal uma sobremesa?", "Bora fechar com um doce?", "Falta um docinho", "Vai de sobremesa?"],
}

// Frases genéricas de fallback (5 templates)
const FRASES_GENERICAS = [
  (cat: string) => `Que tal um ${cat.toLowerCase()}?`,
  (cat: string) => `Bora incrementar com ${cat.toLowerCase()}?`,
  (cat: string) => `Dá um up com ${cat.toLowerCase()}`,
  (cat: string) => `Escolha seu ${cat.toLowerCase()}`,
  (cat: string) => `Vai de ${cat.toLowerCase()}?`,
]

function resolvePromoPrice(
  target: { id: string; category?: string },
  status: StoreStatus | null
): number | null {
  if (!status || typeof status !== "object") return null

  if (status.itemPromo?.isActive && Array.isArray(status.promoProducts)) {
    const match = status.promoProducts.find(
      (p: any) => String(p?.productId ?? p?.product_id ?? p?.id) === String(target.id)
    )
    if (match) {
      const promoVal = Number((match as any).promoPrice ?? (match as any).promo_price ?? (match as any).price)
      if (!Number.isNaN(promoVal) && promoVal > 0) return promoVal
    }
  }

  const catNorm = String(target.category || "batata").trim().toLowerCase()
  const isBatataCat = catNorm === "batata" || catNorm === "batatas"

  if (status.superPromo?.isActive && isBatataCat) {
    const superVal = Number(status.superPromo.price)
    if (!Number.isNaN(superVal) && superVal > 0) return superVal
  }

  if (
    !status.itemPromo?.isActive &&
    !status.superPromo?.isActive &&
    status.isPromoActive
  ) {
    if (Array.isArray(status.promoProducts)) {
      const specificMatch = status.promoProducts.find(
        (p: any) => String(p?.productId ?? p?.product_id ?? p?.id) === String(target.id)
      )
      if (specificMatch) {
        const specificVal = Number(
          (specificMatch as any).promoPrice ?? (specificMatch as any).promo_price ?? (specificMatch as any).price
        )
        if (!Number.isNaN(specificVal) && specificVal > 0) return specificVal
      }
    }
    if (isBatataCat && status.promoPrice != null) {
      const legacyVal = Number(status.promoPrice)
      if (!Number.isNaN(legacyVal) && legacyVal > 0) return legacyVal
    }
  }

  return null
}

function getDrinkImage(name: string): string {
  const lower = name.toLowerCase()
  if (lower.includes("zero")) return "/products/coca-cola-lata-zero.png"
  if (lower.includes("lata")) return "/products/coca-cola-lata.png"
  if (lower.includes("200ml")) return "/products/coca-cola-200ml.png"
  if (lower.includes("fanta")) return "/products/fanta-2l.png"
  if (lower.includes("2l")) return "/products/coca-cola-2l.png"
  return "/products/coca-cola-lata.png"
}

function classifyAdicional(item: Adicional): string {
  const name = (item.name || "").toLowerCase()
  if (name.includes("bacon")) return "bacon"

  if (item.adicional_categoria) {
    const raw = item.adicional_categoria.toLowerCase().trim()
    if (raw.includes("queijo") || raw.includes("recheio")) return "queijos"
    if (raw.includes("molho") || raw.includes("creme")) return "molhos"
    if (raw.includes("proteina") || raw.includes("carne")) return "proteinas"
    if (raw.includes("bacon")) return "bacon"
    return raw
  }

  if (
    name.includes("frango") ||
    name.includes("carne") ||
    name.includes("alcatra") ||
    name.includes("calabresa") ||
    name.includes("costela") ||
    name.includes("camarão")
  ) {
    return "proteinas"
  }
  if (
    name.includes("catupiry") ||
    name.includes("cheddar") ||
    name.includes("mussarela") ||
    name.includes("queijo") ||
    name.includes("parmesão") ||
    name.includes("provolone") ||
    name.includes("gorgonzola")
  ) {
    return "queijos"
  }
  if (
    name.includes("molho") ||
    name.includes("maionese") ||
    name.includes("barbecue") ||
    name.includes("creme") ||
    name.includes("alho") ||
    name.includes("rosé")
  ) {
    return "molhos"
  }
  return "geral"
}

function normalizeProductAdicionais(items: Adicional[]): Adicional[] {
  const seen = new Set<string>()
  return items
    .filter((a) => a && a.available !== false)
    .filter((a) => {
      const id = String(a.id)
      if (seen.has(id)) return false
      seen.add(id)
      return true
    })
    .map((a) => ({
      ...a,
      id: String(a.id),
      price: Number(a.price) || 0,
    }))
}

function buildHydratedAdicionais(
  available: Adicional[],
  initial?: Array<{ id?: string; name: string; price: number; quantity?: number }>
): Record<string, number> {
  if (!initial || initial.length === 0 || available.length === 0) return {}

  const hydrated: Record<string, number> = {}
  initial.forEach((initItem) => {
    const qty = Math.max(1, Math.min(10, Number(initItem.quantity ?? 1) || 1))
    const nameNorm = (initItem.name || "").trim().toLowerCase()
    const matchById = initItem.id
      ? available.find((avail) => String(avail.id) === String(initItem.id))
      : undefined
    const match =
      matchById ||
      (nameNorm !== ""
        ? available.find((avail) => (avail.name || "").trim().toLowerCase() === nameNorm)
        : undefined)
    if (match) {
      hydrated[match.id] = Math.min(10, (hydrated[match.id] || 0) + qty)
    }
  })

  return hydrated
}

function normalizePastaType(value?: string): "penne" | "parafuso" | "espaguete" {
  const normalized = (value || "").trim().toLowerCase()
  if (normalized === "parafuso" || normalized === "espaguete" || normalized === "penne") {
    return normalized
  }
  return "penne"
}

// Redesign B (< 1024px): cada seção vira um card branco sobre o creme, igual a
// Batatop-app/app/produto/[id].js (SectionCard). Desktop segue no visual atual.
const B_SECTION_CARD =
  "max-lg:bg-white max-lg:rounded-[20px] max-lg:px-4 max-lg:pt-4 max-lg:pb-1.5 max-lg:shadow-b-card"
const B_SECTION_TITLE =
  "max-lg:font-b-display max-lg:text-xl max-lg:leading-[25px] max-lg:tracking-[-0.2px] max-lg:text-b-ink"
const B_BADGE_OPTIONAL =
  "max-lg:bg-b-cream max-lg:text-b-ink max-lg:font-black max-lg:tracking-[0.4px] max-lg:px-2.5 max-lg:py-[5px] max-lg:leading-[13px]"

export function AddToCartDialog({
  product,
  open,
  onOpenChange,
  categoryRules,
  editMode = false,
  initialQuantity,
  initialObservacoes,
  initialPastaType,
  initialAdicionais,
  onSaveEdit,
}: AddToCartDialogProps) {
  const [selectedAdicionais, setSelectedAdicionais] = useState<Record<string, number>>({})
  const [adicionaisDisponiveis, setAdicionaisDisponiveis] = useState<Adicional[]>([])
  const [resolvedAllowsAddons, setResolvedAllowsAddons] = useState<boolean | null>(null)
  const [resolvedAllowsNotes, setResolvedAllowsNotes] = useState<boolean | null>(null)
  const [isLoadingAdicionais, setIsLoadingAdicionais] = useState(false)
  const [adicionaisLoadError, setAdicionaisLoadError] = useState(false)
  const [selectedBebidas, setSelectedBebidas] = useState<Record<string, number>>({})
  const [bebidasDisponiveis, setBebidasDisponiveis] = useState<DrinkProduct[]>([])
  const [quantity, setQuantity] = useState(1)
  const [observacoes, setObservacoes] = useState("")
  const [pastaType, setPastaType] = useState<"penne" | "parafuso" | "espaguete">("penne")
  const [storeStatus, setStoreStatus] = useState<StoreStatus | null>(null)
  const [dialogImageLoaded, setDialogImageLoaded] = useState(false)
  const userInteractedAdicionaisRef = useRef(false)
  const adicionaisRequestIdRef = useRef(0)

  // Mapas de frases sorteadas a cada abertura da tela
  const [fraseIndices, setFraseIndices] = useState<Record<string, number>>({})
  const [fraseBebidaIndex, setFraseBebidaIndex] = useState(0)

  const { addItem } = useCart()
  const { user, openAuthModal } = useAuth()


  const isBebida =
    product.category === "bebida" ||
    (product.category as string) === "bebidas" ||
    product.name.toLowerCase().includes("coca-cola") ||
    product.name.toLowerCase().includes("fanta")

  const baseAllowsAddons = categoryRules?.allowsAddons ?? !isBebida
  const allowsAddons =
    categoryRules?.allowsAddons ??
    resolvedAllowsAddons ??
    (isLoadingAdicionais || adicionaisLoadError ? true : !isBebida)
  const allowsNotes = categoryRules?.allowsNotes ?? resolvedAllowsNotes ?? !isBebida
  const isMacarrao = normalizeLegacyCategorySlug(product.category || "") === "macarrao"
  const isUnavailable = product.available === false
  const resolvedPromoPrice = useMemo(
    () => resolvePromoPrice(product, storeStatus),
    [product.id, product.category, storeStatus]
  )
  const hasActivePromo = resolvedPromoPrice !== null
  const basePrice = hasActivePromo ? resolvedPromoPrice : product.price
  const lastTrackedViewKeyRef = useRef<string | null>(null)
  const latestProductAdicionaisRef = useRef(product.adicionais)
  latestProductAdicionaisRef.current = product.adicionais
  const productAdicionaisKey = useMemo(
    () =>
      Array.isArray(product.adicionais)
        ? product.adicionais
            .map((a) => `${a.id}:${a.name}:${a.price}:${a.available !== false}`)
            .join("|")
        : "__fetch__",
    [product.adicionais]
  )
  const imageUrl = product.image || "/ui/placeholder.jpg"

  useEffect(() => {
    setDialogImageLoaded(false)
  }, [imageUrl])

  useEffect(() => {
    const checkPromo = async () => {
      try {
        const status = await storeStatusManager.getStatus()
        setStoreStatus(status)
      } catch (err) {
        console.error("Erro ao verificar promoção:", err)
      }
    }
    checkPromo()
  }, [open])

  useEffect(() => {
    let cancelled = false

    if (open) {
      const viewKey = String(product.id)
      if (lastTrackedViewKeyRef.current !== viewKey) {
        lastTrackedViewKeyRef.current = viewKey
        trackViewContent({
          id: String(product.id),
          name: product.name,
          category: product.category,
          value: Number(basePrice) || 0,
        })
      }

      userInteractedAdicionaisRef.current = false
      setResolvedAllowsAddons(null)
      setResolvedAllowsNotes(null)
      setIsLoadingAdicionais(false)
      setAdicionaisLoadError(false)
      setSelectedBebidas({})
      setQuantity(editMode ? Math.max(1, initialQuantity ?? 1) : 1)
      setObservacoes(editMode ? (initialObservacoes ?? "") : "")
      setPastaType(editMode ? normalizePastaType(initialPastaType) : "penne")

      // Sorteia 1 das 5 frases para a seção de bebidas
      setFraseBebidaIndex(secureRandomInt(5))

      // Sorteia aleatoriamente novas frases para cada categoria de adicionais
      const randomMap: Record<string, number> = {
        molho: secureRandomInt(5),
        molhos: secureRandomInt(5),
        queijo: secureRandomInt(5),
        queijos: secureRandomInt(5),
        carne: secureRandomInt(5),
        carnes: secureRandomInt(5),
        proteina: secureRandomInt(5),
        proteinas: secureRandomInt(5),
        bacon: secureRandomInt(5),
        geral: secureRandomInt(5),
        adicionais: secureRandomInt(5),
        extra: secureRandomInt(5),
      }
      setFraseIndices(randomMap)

      const currentProductAdicionais = latestProductAdicionaisRef.current
      if (
        categoryRules?.allowsAddons === false ||
        (Array.isArray(currentProductAdicionais) && !baseAllowsAddons)
      ) {
        setAdicionaisDisponiveis([])
        setSelectedAdicionais({})
        setIsLoadingAdicionais(false)
      } else if (Array.isArray(currentProductAdicionais)) {
        const linkedAdicionais = normalizeProductAdicionais(currentProductAdicionais)
        setAdicionaisDisponiveis(linkedAdicionais)
        setSelectedAdicionais(
          editMode ? buildHydratedAdicionais(linkedAdicionais, initialAdicionais) : {}
        )
        setIsLoadingAdicionais(false)
      } else {
        const requestId = ++adicionaisRequestIdRef.current
        setAdicionaisDisponiveis([])
        setSelectedAdicionais({})
        setIsLoadingAdicionais(true)
        setAdicionaisLoadError(false)
        adicionaisManager
          .getAdicionaisByProductId(String(product.id))
          .then(({ allowsAddons: fetchedAllowsAddons, allowsNotes: fetchedAllowsNotes, adicionais, loadError }) => {
            if (cancelled || adicionaisRequestIdRef.current !== requestId) return
            setIsLoadingAdicionais(false)
            if (loadError) {
              setAdicionaisLoadError(true)
              setAdicionaisDisponiveis([])
              setSelectedAdicionais({})
              return
            }
            setResolvedAllowsNotes(fetchedAllowsNotes)
            if (fetchedAllowsAddons === false) {
              setResolvedAllowsAddons(false)
              setAdicionaisDisponiveis([])
              setSelectedAdicionais({})
              setSelectedBebidas({})
              setBebidasDisponiveis([])
              return
            }
            setResolvedAllowsAddons(fetchedAllowsAddons)
            const linkedAdicionais = normalizeProductAdicionais(adicionais)
            setAdicionaisDisponiveis(linkedAdicionais)
            if (editMode && !userInteractedAdicionaisRef.current) {
              setSelectedAdicionais(buildHydratedAdicionais(linkedAdicionais, initialAdicionais))
            }
          })
          .catch((err) => {
            if (cancelled || adicionaisRequestIdRef.current !== requestId) return
            console.error("Erro ao carregar adicionais do produto:", err)
            setIsLoadingAdicionais(false)
            setAdicionaisLoadError(true)
            setAdicionaisDisponiveis([])
            setSelectedAdicionais({})
          })
      }

      if (baseAllowsAddons && !editMode) {
        const fetchDrinks = async () => {
          try {
            const supabase = createBrowserClient()
            const [{ data, error }, latestStatus] = await Promise.all([
              supabase
                .from("products")
                .select("id, name, price, image_url, category, available")
                .or("category.eq.bebida,category.eq.bebidas,category.ilike.bebida%")
                .eq("available", true)
                .neq("id", product.id)
                .order("name"),
              storeStatusManager.getStatus().catch(() => null),
            ])

            if (cancelled) return

            if (!error && Array.isArray(data)) {
              const activeDrinks = data.filter(
                (b: any) => b.available !== false && String(b.id) !== String(product.id)
              )
              setBebidasDisponiveis(
                activeDrinks.map((b: any) => {
                  const drinkPromoPrice = resolvePromoPrice(
                    { id: b.id, category: b.category || "bebida" },
                    latestStatus
                  )
                  return {
                    id: b.id,
                    name: b.name,
                    price: drinkPromoPrice !== null ? drinkPromoPrice : Number(b.price),
                    image: b.image_url || getDrinkImage(b.name),
                    category: "bebida",
                  }
                })
              )
              return
            }
          } catch (err) {
            console.warn("Falha ao buscar bebidas via Supabase client:", err)
          }

          if (!cancelled) {
            setBebidasDisponiveis([])
          }
        }

        fetchDrinks()
      } else {
        setBebidasDisponiveis([])
      }
    } else {
      lastTrackedViewKeyRef.current = null
      setAdicionaisDisponiveis([])
      setSelectedAdicionais({})
      setSelectedBebidas({})
      setBebidasDisponiveis([])
      setResolvedAllowsAddons(null)
      setResolvedAllowsNotes(null)
      setIsLoadingAdicionais(false)
      setAdicionaisLoadError(false)
    }

    return () => {
      cancelled = true
      adicionaisRequestIdRef.current += 1
    }
  }, [open, product.id, productAdicionaisKey, baseAllowsAddons, categoryRules?.allowsAddons, editMode])

  const handleRetryLoadAdicionais = () => {
    if (!open || isLoadingAdicionais) return
    const requestId = ++adicionaisRequestIdRef.current
    setIsLoadingAdicionais(true)
    setAdicionaisLoadError(false)
    adicionaisManager
      .getAdicionaisByProductId(String(product.id))
      .then(({ allowsAddons: fetchedAllowsAddons, allowsNotes: fetchedAllowsNotes, adicionais, loadError }) => {
        if (adicionaisRequestIdRef.current !== requestId) return
        setIsLoadingAdicionais(false)
        if (loadError) {
          setAdicionaisLoadError(true)
          setAdicionaisDisponiveis([])
          setSelectedAdicionais({})
          return
        }
        setResolvedAllowsNotes(fetchedAllowsNotes)
        if (fetchedAllowsAddons === false) {
          setResolvedAllowsAddons(false)
          setAdicionaisDisponiveis([])
          setSelectedAdicionais({})
          setSelectedBebidas({})
          setBebidasDisponiveis([])
          return
        }
        setResolvedAllowsAddons(fetchedAllowsAddons)
        const linkedAdicionais = normalizeProductAdicionais(adicionais)
        setAdicionaisDisponiveis(linkedAdicionais)
        if (editMode && !userInteractedAdicionaisRef.current) {
          setSelectedAdicionais(buildHydratedAdicionais(linkedAdicionais, initialAdicionais))
        }
      })
      .catch((err) => {
        if (adicionaisRequestIdRef.current !== requestId) return
        console.error("Erro ao recarregar adicionais do produto:", err)
        setIsLoadingAdicionais(false)
        setAdicionaisLoadError(true)
        setAdicionaisDisponiveis([])
        setSelectedAdicionais({})
      })
  }

  const updateAdicionalQuantity = (id: string, delta: number) => {
    userInteractedAdicionaisRef.current = true
    setSelectedAdicionais((prev) => {
      const currentQty = prev[id] || 0
      const newQty = Math.max(0, Math.min(10, currentQty + delta))

      if (newQty === 0) {
        const { [id]: _, ...rest } = prev
        return rest
      }

      return { ...prev, [id]: newQty }
    })
  }

  const updateBebidaQuantity = (id: string, delta: number) => {
    setSelectedBebidas((prev) => {
      const currentQty = prev[id] || 0
      const newQty = Math.max(0, Math.min(10, currentQty + delta))

      if (newQty === 0) {
        const { [id]: _, ...rest } = prev
        return rest
      }

      return { ...prev, [id]: newQty }
    })
  }

  const groupedAdicionais = useMemo(() => {
    const groups: Record<string, Adicional[]> = {
      queijos: [],
      proteinas: [],
      bacon: [],
      molhos: [],
      geral: [],
    }

    adicionaisDisponiveis.forEach((item) => {
      const categoryKey = classifyAdicional(item)
      if (!groups[categoryKey]) {
        groups[categoryKey] = []
      }
      groups[categoryKey].push(item)
    })

    return groups
  }, [adicionaisDisponiveis])

  const activeCategories = useMemo(() => {
    const defaultOrder = ["queijos", "proteinas", "bacon", "molhos", "geral"]
    const present = defaultOrder.filter((cat) => groupedAdicionais[cat]?.length > 0)

    Object.keys(groupedAdicionais).forEach((cat) => {
      if (!present.includes(cat) && groupedAdicionais[cat]?.length > 0) {
        present.push(cat)
      }
    })

    return present
  }, [groupedAdicionais])

  // Gerador de frase humanizada no padrão exato do aplicativo
  const getFraseCategoria = (categoriaKey: string) => {
    const chave = categoriaKey.trim().toLowerCase()
    const idx = fraseIndices[chave] ?? secureRandomInt(5)
    if (FRASES_CATEGORIA[chave]) {
      const lista = FRASES_CATEGORIA[chave]
      return lista[idx % lista.length]
    }
    return FRASES_GENERICAS[idx % FRASES_GENERICAS.length](categoriaKey)
  }

  const fraseBebida = FRASES_CATEGORIA.bebidas[fraseBebidaIndex % FRASES_CATEGORIA.bebidas.length]

  const calculateTotal = useMemo(() => {
    const adicionaisTotal = !allowsAddons
      ? 0
      : editMode && adicionaisLoadError && !userInteractedAdicionaisRef.current && Array.isArray(initialAdicionais)
        ? initialAdicionais.reduce(
            (sum, a) => sum + (Number(a.price) || 0) * Math.max(1, Number(a.quantity ?? 1) || 1),
            0
          )
        : Object.entries(selectedAdicionais).reduce((sum, [id, qty]) => {
            const adicional = adicionaisDisponiveis.find((a) => a.id === id)
            return sum + (adicional?.price || 0) * qty
          }, 0)

    const bebidasTotal = allowsAddons
      ? Object.entries(selectedBebidas).reduce((sum, [id, qty]) => {
          const bebida = bebidasDisponiveis.find((b) => b.id === id)
          return sum + (bebida?.price || 0) * qty
        }, 0)
      : 0

    return (basePrice + adicionaisTotal) * quantity + bebidasTotal
  }, [
    allowsAddons,
    editMode,
    adicionaisLoadError,
    initialAdicionais,
    selectedAdicionais,
    adicionaisDisponiveis,
    selectedBebidas,
    bebidasDisponiveis,
    basePrice,
    quantity,
  ])

  const handleAddToCart = () => {
    if (isUnavailable) {
      appToast.error("Produto indisponível", "Este item está temporariamente indisponível no momento.")
      return
    }
    if (editMode && isLoadingAdicionais) return

    const trimmedObservacoes = allowsNotes ? observacoes.trim() || undefined : undefined

    if (editMode) {
      const adicionais = !allowsAddons
        ? []
        : adicionaisLoadError && !userInteractedAdicionaisRef.current && Array.isArray(initialAdicionais)
          ? initialAdicionais.map((a) => ({
              id: String(a.id || a.name),
              name: a.name,
              price: Number(a.price) || 0,
              quantity: Math.max(1, Number(a.quantity ?? 1) || 1),
            }))
          : Object.entries(selectedAdicionais)
              .map(([id, qty]) => {
                const adicional = adicionaisDisponiveis.find((a) => a.id === id)
                if (!adicional || qty <= 0) return null
                return {
                  id: adicional.id,
                  name: adicional.name,
                  price: adicional.price,
                  quantity: qty,
                }
              })
              .filter(Boolean) as Array<{ id: string; name: string; price: number; quantity: number }>

      onSaveEdit?.({
        price: basePrice,
        quantity,
        observacoes: trimmedObservacoes,
        pastaType: isMacarrao ? pastaType : undefined,
        adicionais,
      })
      onOpenChange(false)
      return
    }

    // Intercepta ação de adicionar: exige login obrigatório antes de prosseguir
    if (!user) {
      const adicionaisPayload = !allowsAddons
        ? []
        : Object.entries(selectedAdicionais)
            .map(([id, qty]) => {
              const adicional = adicionaisDisponiveis.find((a) => a.id === id)
              if (!adicional || qty <= 0) return null
              return {
                id: adicional.id,
                name: adicional.name,
                price: adicional.price,
                quantity: qty,
              }
            })
            .filter(Boolean) as Array<{ id: string; name: string; price: number; quantity: number }>

      const bebidasPayload = allowsAddons
        ? Object.entries(selectedBebidas)
            .map(([bebidaId, qty]) => {
              if (qty <= 0) return null
              const bebida = bebidasDisponiveis.find((b) => b.id === bebidaId)
              if (!bebida) return null
              return {
                id: bebida.id,
                name: bebida.name,
                price: bebida.price,
                image: bebida.image,
                quantity: qty,
                category: "bebida",
                adicionais: [],
              }
            })
            .filter(Boolean)
        : []

      try {
        sessionStorage.setItem(
          "batata_pending_cart_item",
          JSON.stringify({
            product: {
              id: product.id,
              name: product.name,
              price: basePrice,
              image: product.image,
              quantity: quantity,
              category: product.category || "batata",
              pastaType: isMacarrao ? pastaType : undefined,
              observacoes: trimmedObservacoes,
              adicionais: adicionaisPayload,
            },
            bebidas: bebidasPayload,
          })
        )
      } catch {}

      onOpenChange(false)
      openAuthModal()
      return
    }

    const adicionais = !allowsAddons
      ? []
      : Object.entries(selectedAdicionais)
          .map(([id, qty]) => {
            const adicional = adicionaisDisponiveis.find((a) => a.id === id)
            if (!adicional || qty <= 0) return null
            return {
              id: adicional.id,
              name: adicional.name,
              price: adicional.price,
              quantity: qty,
            }
          })
          .filter(Boolean) as Array<{ id: string; name: string; price: number; quantity: number }>

    addItem({
      id: product.id,
      name: product.name,
      price: basePrice,
      image: product.image,
      quantity: quantity,
      category: (product.category || "batata") as any,
      pastaType: isMacarrao ? pastaType : undefined,
      observacoes: trimmedObservacoes,
      adicionais,
    })

    if (allowsAddons) {
      Object.entries(selectedBebidas).forEach(([bebidaId, qty]) => {
        if (qty > 0) {
          const bebida = bebidasDisponiveis.find((b) => b.id === bebidaId)
          if (bebida) {
            addItem({
              id: bebida.id,
              name: bebida.name,
              price: bebida.price,
              image: bebida.image,
              quantity: qty,
              category: "bebida",
              adicionais: [],
            })
          }
        }
      })
    }

    const pastaTypeText = isMacarrao ? ` (${pastaType})` : ""
    const totalBebidasCount = allowsAddons
      ? Object.values(selectedBebidas).reduce((a, b) => a + b, 0)
      : 0
    const bebidasExtraText =
      totalBebidasCount > 0 ? ` (+${totalBebidasCount} bebida${totalBebidasCount > 1 ? "s" : ""})` : ""

    appToast.success(
      "Adicionado ao carrinho!",
      `${quantity}x ${product.name}${pastaTypeText}${bebidasExtraText} adicionado ao seu carrinho.`
    )

    onOpenChange(false)
  }

  return (
    <ResponsiveModal open={open} onOpenChange={onOpenChange}>
      <ResponsiveModalContent
        showCloseButton={false}
        showHandle={true}
        className="p-0 border-none sm:border sm:border-gray-100 bg-white max-lg:bg-b-red max-lg:font-b-body flex flex-col overflow-hidden sm:max-w-xl sm:rounded-3xl rounded-t-[28px] max-h-[92vh]"
      >
        {/* CORPO COM SCROLL FLUIDO (SEM BARRA DE ROLAGEM VISÍVEL) */}
        <div className="flex-1 overflow-y-auto overscroll-contain bg-white max-lg:bg-b-cream no-scrollbar [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          {/* HERO IMAGE & BOTÃO VOLTAR */}
          <div className="@container relative lg:h-[380px] w-full lg:overflow-hidden shrink-0 lg:bg-[#F7F4EF] max-lg:flex max-lg:justify-center max-lg:pt-[60px]">
            {/* Redesign B: faixa vermelha + queijo escorrendo atrás da foto emoldurada */}
            <div
              aria-hidden="true"
              className="lg:hidden pointer-events-none absolute inset-x-0 top-0 bg-b-red"
              style={{ height: "calc(60px + 0.3375 * min(100cqw - 64px, 360px))" }}
            >
              <MeltDrips band={10} variant="hero" className="absolute left-0 top-full" />
            </div>
            <div className="lg:contents max-lg:relative max-lg:z-[1] max-lg:w-[min(calc(100%-64px),360px)] max-lg:aspect-[4/3] max-lg:overflow-hidden max-lg:rounded-[28px] max-lg:border-4 max-lg:border-white max-lg:bg-b-cream-dark max-lg:shadow-b-tag">
            {!dialogImageLoaded && (
              <Skeleton className="absolute inset-0 w-full h-full rounded-none" />
            )}
            <img
              src={imageUrl}
              alt={product.name}
              decoding="async"
              onLoad={() => setDialogImageLoaded(true)}
              onError={(e) => {
                ;(e.target as HTMLImageElement).src = "/ui/placeholder.jpg"
              }}
              className={`w-full h-full object-cover ${
                !dialogImageLoaded ? "opacity-0" : "opacity-100 transition-opacity duration-300"
              }`}
            />
            </div>
            <div className="max-lg:hidden absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent pointer-events-none" />

            {/* BOTÃO VOLTAR FLUTUANTE */}
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              aria-label="Voltar"
              className="absolute top-4 left-4 z-20 w-10 h-10 rounded-full bg-white/95 backdrop-blur-md shadow-md flex items-center justify-center hover:bg-white active:scale-95 transition-all text-[#1F1B16] hover:text-[#E3A008] max-lg:top-2 max-lg:w-11 max-lg:h-11 max-lg:bg-white/18 max-lg:backdrop-blur-none max-lg:shadow-none max-lg:text-white max-lg:hover:bg-white/25 max-lg:hover:text-white max-lg:focus-visible:outline-none max-lg:focus-visible:ring-2 max-lg:focus-visible:ring-white/70"
            >
              <ArrowLeft className="h-5 w-5 max-lg:hidden" />
              <ChevronLeft className="h-[22px] w-[22px] lg:hidden" aria-hidden="true" />
            </button>
          </div>

          {/* CONTEÚDO PRINCIPAL SOBREPONDO A FOTO */}
          <div className="relative lg:-mt-6 lg:rounded-t-[28px] lg:bg-white px-5 lg:px-6 pt-5 pb-8 space-y-4 lg:space-y-6 lg:shadow-[0_-8px_20px_rgba(0,0,0,0.04)]">
            {/* CABEÇALHO DO PRODUTO: NOME E PREÇO */}
            <div className="flex items-start max-lg:items-end max-lg:flex-wrap justify-between gap-2 max-lg:gap-x-3 max-lg:gap-y-0 lg:gap-4">
              <div className="flex-1 min-w-0 max-lg:contents">
                <ResponsiveModalTitle className="text-[22px] font-black text-[#1F1B16] leading-tight tracking-tight max-lg:order-1 max-lg:flex-1 max-lg:min-w-0 max-lg:font-b-display max-lg:text-[28px] max-lg:leading-[33px] max-lg:tracking-[-0.4px] max-lg:text-b-ink">
                  {product.name}
                </ResponsiveModalTitle>
                <ResponsiveModalDescription className="text-[14px] text-gray-500 leading-relaxed mt-1.5 block max-lg:order-3 max-lg:basis-full max-lg:mt-2 max-lg:leading-5 max-lg:font-semibold max-lg:text-b-ink-secondary">
                  {product.description}
                </ResponsiveModalDescription>
              </div>

              <div className="text-right shrink-0 pt-0.5 max-lg:order-2 max-lg:pt-0 max-lg:pb-0.5">
                <div
                  className={`text-[20px] font-black tracking-tight max-lg:tracking-normal max-lg:leading-[26px] ${
                    hasActivePromo ? "text-red-600 max-lg:text-b-red" : "text-[#E3A008] max-lg:text-b-red"
                  }`}
                >
                  R$ {(Number.isFinite(Number(basePrice)) ? Number(basePrice) : 0).toFixed(2).replace(".", ",")}
                </div>
                {hasActivePromo && !isUnavailable && (
                  <div className="bg-red-50 text-red-600 max-lg:bg-b-yellow max-lg:text-b-ink text-[10px] font-black px-2 py-0.5 rounded-full inline-flex items-center gap-1 mt-1">
                    <Tag className="h-3 w-3" />
                    <span>PROMO</span>
                  </div>
                )}
                {isUnavailable && (
                  <div className="bg-gray-100 text-gray-600 max-lg:bg-b-cream-dark max-lg:text-b-ink-secondary text-[10px] font-black px-2 py-0.5 rounded-full inline-flex items-center gap-1 mt-1 uppercase">
                    <span>Indisponível</span>
                  </div>
                )}
              </div>
            </div>

            {/* CASO ESPECIAL: SELETOR DE MASSA (QUANDO CATEGORIA FOR MACARRÃO) */}
            {isMacarrao && (
              <div className={`space-y-3 pt-2 max-lg:pb-4 ${B_SECTION_CARD}`}>
                <div className="flex items-center max-lg:items-start justify-between max-lg:gap-2.5">
                  <div>
                    <h4 className={`text-[16px] font-black text-[#1F1B16] ${B_SECTION_TITLE}`}>
                      Escolha o tipo de massa
                    </h4>
                    <p className="text-[12px] text-gray-500 max-lg:mt-0.5 max-lg:leading-4 max-lg:font-semibold max-lg:text-b-ink-secondary">Selecione uma opção</p>
                  </div>
                  <span className="text-[10px] font-bold bg-[#FEF8EC] text-[#8A6100] px-2.5 py-1 rounded-full uppercase tracking-wider max-lg:shrink-0 max-lg:mt-0.5 max-lg:bg-b-red max-lg:text-white max-lg:font-black max-lg:tracking-[0.4px] max-lg:py-[5px] max-lg:leading-[13px]">
                    OBRIGATÓRIO
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  {[
                    { value: "penne" as const, label: "Penne", emoji: "🍝" },
                    { value: "parafuso" as const, label: "Parafuso", emoji: "🌀" },
                    { value: "espaguete" as const, label: "Espaguete", emoji: "🍜" },
                  ].map((type) => (
                    <button
                      key={type.value}
                      type="button"
                      onClick={() => setPastaType(type.value)}
                      className={`flex flex-col items-center justify-center p-3.5 rounded-2xl max-lg:rounded-[14px] border-2 transition-all ${
                        pastaType === type.value
                          ? "border-[#E3A008] bg-[#FEF8EC] max-lg:border-b-yellow max-lg:bg-b-cream shadow-xs scale-[1.02]"
                          : "border-gray-200 bg-white max-lg:border-(--b-border) hover:border-gray-300"
                      }`}
                    >
                      <span className="text-2xl mb-1.5">{type.emoji}</span>
                      <span
                        className={`text-[13px] font-bold ${
                          pastaType === type.value ? "text-[#8A6100] max-lg:text-b-ink max-lg:font-black" : "text-gray-700 max-lg:text-b-ink-secondary max-lg:font-extrabold"
                        }`}
                      >
                        {type.label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* SEÇÃO DE ADICIONAIS AGRUPADOS ESTILO IFOOD (COM FRASES EM RODÍZIO IDÊNTICAS AO APP) */}
            {allowsAddons && isLoadingAdicionais ? (
              <div
                role="status"
                aria-busy="true"
                aria-label="Carregando adicionais"
                className={`space-y-4 pt-1 max-lg:pb-3 ${B_SECTION_CARD}`}
              >
                <div className="flex items-center justify-between">
                  <h4 className={`text-[16px] font-black text-[#1F1B16] ${B_SECTION_TITLE}`}>Adicionais</h4>
                  <span className={`text-[10px] font-bold bg-[#f0f0f0] text-gray-500 px-2 py-0.5 rounded-full uppercase tracking-wider ${B_BADGE_OPTIONAL}`}>
                    OPCIONAL
                  </span>
                </div>

                <div className="divide-y divide-gray-100 max-lg:divide-b-border">
                  {[0, 1].map((row) => (
                    <div key={row} className="flex items-center justify-between gap-2 py-3">
                      <div className="flex-1 min-w-0 space-y-2">
                        <Skeleton className="h-4 w-40 rounded-md" />
                        <Skeleton className="h-3.5 w-20 rounded-md" />
                      </div>
                      <Skeleton className="w-8 h-8 rounded-full shrink-0" />
                    </div>
                  ))}
                </div>
              </div>
            ) : allowsAddons && adicionaisLoadError ? (
              <div className={`space-y-3 pt-1 max-lg:pb-3 ${B_SECTION_CARD}`}>
                <div className="flex items-center justify-between">
                  <h4 className={`text-[16px] font-black text-[#1F1B16] ${B_SECTION_TITLE}`}>Adicionais</h4>
                  <span className={`text-[10px] font-bold bg-[#f0f0f0] text-gray-500 px-2 py-0.5 rounded-full uppercase tracking-wider ${B_BADGE_OPTIONAL}`}>
                    OPCIONAL
                  </span>
                </div>

                <div
                  role="alert"
                  className="bg-[#FEF8EC] border border-[#FCE8C3] rounded-2xl p-3.5 flex items-start gap-3 max-lg:bg-transparent max-lg:border-0 max-lg:rounded-none max-lg:px-0 max-lg:py-1 max-lg:gap-2"
                >
                  <AlertCircle className="w-5 h-5 text-[#C68A07] max-lg:text-b-red shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="space-y-0.5">
                      <p className="text-sm font-semibold text-[#1F1B16] max-lg:text-[13px] max-lg:leading-[18px] max-lg:text-b-ink-secondary">
                        Não foi possível carregar os adicionais agora.
                      </p>
                      {editMode && (
                        <p className="text-xs text-[#8A6100] max-lg:text-b-ink-secondary max-lg:font-semibold">
                          Seus adicionais já selecionados serão mantidos ao salvar.
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={handleRetryLoadAdicionais}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#8A6100] bg-white hover:bg-[#FFFDF8] border border-[#FCE8C3] px-3 py-1.5 rounded-xl transition-colors active:scale-95 max-lg:min-h-11 max-lg:px-[18px] max-lg:rounded-full max-lg:border-0 max-lg:bg-b-red max-lg:hover:bg-b-red-dark max-lg:text-white max-lg:text-[13px] max-lg:font-extrabold"
                    >
                      <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Tentar novamente</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : allowsAddons && activeCategories.length > 0 ? (
              <div className={`space-y-4 max-lg:space-y-1 pt-1 ${B_SECTION_CARD}`}>
                <div className="flex items-center justify-between">
                  <h4 className={`text-[16px] font-black text-[#1F1B16] ${B_SECTION_TITLE}`}>Adicionais</h4>
                  <span className={`text-[10px] font-bold bg-[#f0f0f0] text-gray-500 px-2 py-0.5 rounded-full uppercase tracking-wider ${B_BADGE_OPTIONAL}`}>
                    OPCIONAL
                  </span>
                </div>

                <div className="space-y-5 max-lg:space-y-2.5">
                  {activeCategories.map((catKey) => {
                    const items = groupedAdicionais[catKey] || []
                    const phrase = getFraseCategoria(catKey)

                    return (
                      <div key={catKey} className="space-y-1">
                        {/* BANNER DE CATEGORIA SANGRAMENTO HORIZONTAL */}
                        <div className="lg:-mx-6 px-3 lg:px-6 py-2.5 lg:py-3 mt-2 lg:mt-0 bg-b-cream lg:bg-[#ECECEC] rounded-[14px] lg:rounded-none lg:border-y lg:border-gray-200 flex items-center justify-between">
                          <div>
                            <h5 className="font-bold text-[15px] text-[#1F1B16] max-lg:font-extrabold max-lg:leading-5 max-lg:text-b-ink">{phrase}</h5>
                            <p className="text-[12px] text-gray-500 max-lg:mt-px max-lg:leading-4 max-lg:font-semibold max-lg:text-b-ink-secondary">Escolha até 10 opções</p>
                          </div>
                        </div>

                        {/* LISTA DE ITENS SOLTOS COM DIVISOR SUTIL */}
                        <div className="divide-y divide-gray-100 max-lg:divide-b-border">
                          {items.map((adicional) => {
                            const qty = selectedAdicionais[adicional.id] || 0
                            return (
                              <div
                                key={adicional.id}
                                className="flex items-center justify-between gap-2 py-3 max-lg:gap-3 max-lg:min-h-[60px] max-lg:py-2.5"
                              >
                                <div className="flex-1 min-w-0">
                                  <p className="text-[15px] font-semibold text-[#1F1B16] max-lg:font-extrabold max-lg:leading-5 max-lg:text-b-ink">
                                    {adicional.name}
                                  </p>
                                  <p className="text-sm font-bold text-[#E3A008] mt-0.5 max-lg:text-xs max-lg:leading-4 max-lg:font-semibold max-lg:text-b-ink-secondary">
                                    + R$ {(Number.isFinite(Number(adicional.price)) ? Number(adicional.price) : 0).toFixed(2).replace(".", ",")}
                                  </p>
                                </div>

                                {/* PÍLULA DE QUANTIDADE INTERATIVA */}
                                <div className="shrink-0">
                                  {qty === 0 ? (
                                    <button
                                      type="button"
                                      onClick={() => updateAdicionalQuantity(adicional.id, 1)}
                                      className="w-8 h-8 rounded-full border border-[#E3A008] text-[#E3A008] hover:bg-[#FEF8EC] flex items-center justify-center transition-colors active:scale-95 max-lg:w-9 max-lg:h-9 max-lg:border-[1.5px] max-lg:border-b-ink-muted max-lg:bg-white max-lg:text-b-ink max-lg:hover:bg-b-cream"
                                      aria-label={`Adicionar ${adicional.name}`}
                                    >
                                      <Plus className="w-4 h-4" />
                                    </button>
                                  ) : (
                                    <div className="flex items-center gap-2 bg-white rounded-full p-1 shadow-sm border border-gray-200 max-lg:gap-1.5 max-lg:bg-b-cream max-lg:shadow-none max-lg:border-0">
                                      <button
                                        type="button"
                                        onClick={() => updateAdicionalQuantity(adicional.id, -1)}
                                        className="w-7 h-7 rounded-full text-gray-600 hover:bg-gray-100 flex items-center justify-center transition-colors active:scale-95 max-lg:w-8 max-lg:h-8 max-lg:bg-white max-lg:text-b-ink max-lg:hover:bg-white"
                                        aria-label="Diminuir"
                                      >
                                        <Minus className="w-3.5 h-3.5" />
                                      </button>
                                      <span className="font-bold text-sm text-[#1F1B16] min-w-[18px] text-center max-lg:font-black max-lg:text-[15px] max-lg:leading-5 max-lg:text-b-ink">
                                        {qty}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => updateAdicionalQuantity(adicional.id, 1)}
                                        className="w-7 h-7 rounded-full bg-[#E3A008] text-[#1F1B16] hover:bg-[#C68A07] flex items-center justify-center transition-colors active:scale-95 max-lg:w-8 max-lg:h-8 max-lg:bg-b-red max-lg:text-white max-lg:hover:bg-b-red-dark"
                                        aria-label="Aumentar"
                                      >
                                        <Plus className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  )}
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            ) : null}

            {/* SEÇÃO DE CROSS-SELL DE BEBIDAS (EMBAIXO DOS ADICIONAIS COM RODÍZIO DE FRASES) */}
            {allowsAddons && !editMode && bebidasDisponiveis.length > 0 && (
              <div className={`space-y-2 max-lg:space-y-1 pt-1 ${B_SECTION_CARD}`}>
                {/* BANNER DE CABEÇALHO */}
                <div className="lg:-mx-6 lg:px-6 lg:py-3 lg:bg-[#ECECEC] lg:border-y lg:border-gray-200">
                  <h5 className={`font-bold text-[15px] text-[#1F1B16] ${B_SECTION_TITLE}`}>{fraseBebida}</h5>
                  <p className="text-[12px] text-gray-500 max-lg:mt-0.5 max-lg:leading-4 max-lg:font-semibold max-lg:text-b-ink-secondary">Escolha até 10 opções</p>
                </div>

                {/* LISTA DE BEBIDAS COM MINIATURA */}
                <div className="divide-y divide-gray-100 max-lg:divide-b-border">
                  {bebidasDisponiveis.map((bebida) => {
                    const qty = selectedBebidas[bebida.id] || 0
                    return (
                      <div
                        key={bebida.id}
                        className="flex items-center justify-between gap-2 py-3 max-lg:gap-3 max-lg:min-h-[60px] max-lg:py-2.5"
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <div className="w-12 h-12 rounded-xl bg-gray-50 flex items-center justify-center overflow-hidden shrink-0 border border-gray-100 max-lg:w-11 max-lg:h-11 max-lg:bg-transparent max-lg:border-0">
                            <img
                              src={bebida.image}
                              alt={bebida.name}
                              loading="lazy"
                              decoding="async"
                              className="w-12 h-12 object-contain"
                              onError={(e) => {
                                ;(e.target as HTMLImageElement).src = "/ui/placeholder.jpg"
                              }}
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-[15px] font-semibold text-[#1F1B16] line-clamp-2 leading-snug max-lg:font-extrabold max-lg:leading-5 max-lg:text-b-ink">
                              {bebida.name}
                            </p>
                            <p className="text-sm font-bold text-[#E3A008] mt-0.5 max-lg:text-xs max-lg:leading-4 max-lg:font-semibold max-lg:text-b-ink-secondary">
                              R$ {(Number.isFinite(Number(bebida.price)) ? Number(bebida.price) : 0).toFixed(2).replace(".", ",")}
                            </p>
                          </div>
                        </div>

                        {/* PÍLULA DE QUANTIDADE */}
                        <div className="shrink-0">
                          {qty === 0 ? (
                            <button
                              type="button"
                              onClick={() => updateBebidaQuantity(bebida.id, 1)}
                              className="w-8 h-8 rounded-full border border-[#E3A008] text-[#E3A008] hover:bg-[#FEF8EC] flex items-center justify-center transition-colors active:scale-95 max-lg:w-9 max-lg:h-9 max-lg:border-[1.5px] max-lg:border-b-ink-muted max-lg:bg-white max-lg:text-b-ink max-lg:hover:bg-b-cream"
                              aria-label={`Adicionar ${bebida.name}`}
                            >
                              <Plus className="w-4 h-4" />
                            </button>
                          ) : (
                            <div className="flex items-center gap-2 bg-white rounded-full p-1 shadow-sm border border-gray-200 max-lg:gap-1.5 max-lg:bg-b-cream max-lg:shadow-none max-lg:border-0">
                              <button
                                type="button"
                                onClick={() => updateBebidaQuantity(bebida.id, -1)}
                                className="w-7 h-7 rounded-full text-gray-600 hover:bg-gray-100 flex items-center justify-center transition-colors active:scale-95 max-lg:w-8 max-lg:h-8 max-lg:bg-white max-lg:text-b-ink max-lg:hover:bg-white"
                                aria-label="Diminuir bebida"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="font-bold text-sm text-[#1F1B16] min-w-[18px] text-center max-lg:font-black max-lg:text-[15px] max-lg:leading-5 max-lg:text-b-ink">
                                {qty}
                              </span>
                              <button
                                type="button"
                                onClick={() => updateBebidaQuantity(bebida.id, 1)}
                                className="w-7 h-7 rounded-full bg-[#E3A008] text-[#1F1B16] hover:bg-[#C68A07] flex items-center justify-center transition-colors active:scale-95 max-lg:w-8 max-lg:h-8 max-lg:bg-b-red max-lg:text-white max-lg:hover:bg-b-red-dark"
                                aria-label="Aumentar bebida"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* CAMPO DE OBSERVAÇÕES */}
            {allowsNotes && (
              <div className={`space-y-2 pt-1 ${B_SECTION_CARD}`}>
                <h4 className={`text-[16px] font-black text-[#1F1B16] ${B_SECTION_TITLE}`}>Observações</h4>
                <textarea
                  data-vaul-no-drag
                  value={observacoes}
                  onChange={(e) => setObservacoes(e.target.value)}
                  maxLength={300}
                  rows={3}
                  placeholder="Ex: sem cebola, maionese à parte..."
                  className="w-full p-4 bg-[#F7F5F1]/70 border border-gray-200/80 rounded-2xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#E3A008] focus:border-transparent transition-all text-sm text-[#1F1B16] placeholder:text-gray-400 resize-none max-lg:mb-2.5 max-lg:min-h-[88px] max-lg:p-3.5 max-lg:bg-b-cream max-lg:border-0 max-lg:rounded-[14px] max-lg:leading-5 max-lg:font-semibold max-lg:text-b-ink max-lg:placeholder:text-b-ink-muted max-lg:focus:bg-b-cream max-lg:focus:ring-b-red/30"
                />
              </div>
            )}
          </div>
        </div>

        {/* FOOTER FIXO PINNED COM ERGONOMIA */}
        <div className="shrink-0 bg-white max-lg:bg-b-cream lg:border-t lg:border-gray-100 px-3 lg:px-6 pt-2 lg:pt-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:pb-[max(1.25rem,env(safe-area-inset-bottom))] lg:shadow-[0_-8px_20px_rgba(0,0,0,0.06)] z-20">
          <div className="flex items-center gap-1.5 lg:gap-3 max-lg:h-16 max-lg:p-1.5 max-lg:bg-white max-lg:rounded-full max-lg:shadow-b-navbar">
            {/* SELETOR DE QUANTIDADE DO PRODUTO PRINCIPAL */}
            <div className="flex items-center gap-0 lg:gap-1.5 lg:bg-[#F4F4F5] lg:rounded-2xl px-0.5 lg:p-1 shrink-0">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={isUnavailable || quantity <= 1}
                className="w-9 h-11 lg:w-10 lg:h-10 rounded-full lg:rounded-xl text-b-ink lg:text-gray-700 lg:hover:bg-white lg:hover:shadow-sm active:scale-95 disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:shadow-none flex items-center justify-center transition-all"
                aria-label="Diminuir quantidade"
              >
                <Minus className="w-[22px] h-[22px] lg:w-5 lg:h-5" />
              </button>
              <span className="text-lg leading-6 font-black text-b-ink lg:text-[#1F1B16] w-5 lg:w-7 text-center">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                disabled={isUnavailable}
                className="w-9 h-11 lg:w-10 lg:h-10 rounded-full lg:rounded-xl text-b-ink lg:text-gray-700 lg:hover:bg-white lg:hover:shadow-sm active:scale-95 disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:shadow-none flex items-center justify-center transition-all"
                aria-label="Aumentar quantidade"
              >
                <Plus className="w-[22px] h-[22px] lg:w-5 lg:h-5" />
              </button>
            </div>

            {/* BOTÃO CTA PRINCIPAL */}
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={isUnavailable || (editMode && isLoadingAdicionais)}
              className={`flex-1 min-w-0 font-black text-[15px] lg:text-sm h-[52px] lg:h-13 rounded-full lg:rounded-2xl transition-all flex items-center gap-2 px-[18px] lg:px-4 ${
                isUnavailable
                  ? "bg-gray-200 text-gray-500 max-lg:bg-b-cream-dark max-lg:text-b-ink-secondary cursor-not-allowed justify-center shadow-none"
                  : "bg-[#E3A008] hover:bg-[#C68A07] max-lg:bg-b-red max-lg:hover:bg-b-red-dark active:scale-[0.98] text-[#1F1B16] max-lg:text-white shadow-md max-lg:shadow-none justify-between disabled:opacity-60 disabled:cursor-not-allowed"
              }`}
            >
              {isUnavailable ? (
                <span>Produto indisponível</span>
              ) : (
                <>
                  <span className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                    <ShoppingCart className="max-lg:hidden w-5 h-5 shrink-0" />
                    {editMode ? (
                      <span className="truncate">
                        {isLoadingAdicionais ? "Carregando..." : "Salvar alterações"}
                      </span>
                    ) : (
                      <>
                        <span className="sm:hidden truncate">Adicionar</span>
                        <span className="hidden sm:inline truncate">Adicionar ao Pedido</span>
                      </>
                    )}
                  </span>
                  <span className="font-black text-[15px] lg:text-sm shrink-0 whitespace-nowrap">
                    R$ {(Number.isFinite(Number(calculateTotal)) ? Number(calculateTotal) : 0).toFixed(2).replace(".", ",")}
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
      </ResponsiveModalContent>
    </ResponsiveModal>
  )
}
