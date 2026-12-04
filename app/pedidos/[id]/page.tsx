"use client"

import { appToast } from "@/lib/app-toast"

import { useEffect, useState, useRef, useCallback, useMemo } from "react"
import { useRouter, useParams } from "next/navigation"
import { HeaderWrapper } from "@/components/header-wrapper"
import { Footer } from "@/components/footer"
import { OrderSummary } from "@/components/order-summary"
import { useAuth } from "@/lib/auth-context"
import { useCart } from "@/lib/cart-context"
import { ordersManager, type Order } from "@/lib/orders-manager"
import { getSupabaseBrowserClient } from "@/lib/supabase/client"
import { PixPaymentBox } from "@/components/pix-payment-box"
import { triggerPixConfettiCannons } from "@/lib/pix-confetti"
import { trackPurchase } from "@/lib/meta-pixel"
import { reportOrderToMeta } from "@/lib/meta-capi-client"
import { FeedbackModal } from "@/components/feedback-modal"
import { PedidoDetalheSkeleton } from "@/components/skeletons/pedido-detalhe-skeleton"
import { BAccountHeader } from "@/components/b-account-header"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  ChevronLeft,
  Clock,
  ShieldCheck,
  Flame,
  ShoppingBag,
  Bike,
  CheckCircle2,
  XCircle,
  Package,
  MapPin,
  CreditCard,
  Ticket,
  MessageSquare,
  RotateCcw,
  Star,
  Loader2,
  Check,
  AlertCircle,
} from "lucide-react"

const celebratedOrderIds = new Set<string>()

const CANCEL_ERROR_MESSAGES: Record<string, string> = {
  order_status_not_cancellable: "Esse pedido já está a caminho e não pode mais ser cancelado.",
  forbidden_not_owner: "Pedido não encontrado.",
  order_not_found: "Pedido não encontrado.",
  unauthorized: "Faça login novamente.",
}

function getCancelErrorMessage(rawMessage?: string): string {
  if (!rawMessage) return "Não foi possível cancelar o pedido. Contate o suporte."
  if (CANCEL_ERROR_MESSAGES[rawMessage]) return CANCEL_ERROR_MESSAGES[rawMessage]
  for (const [code, friendly] of Object.entries(CANCEL_ERROR_MESSAGES)) {
    if (rawMessage.includes(code)) return friendly
  }
  console.error("Erro ao cancelar pedido:", rawMessage)
  return "Não foi possível cancelar o pedido. Tente novamente."
}

// ─── Header Minimalista Padrão (Estilo iFood) ─────────────────────────────────
function MinimalHeader({
  orderNumber,
  createdAt,
  onBack,
  onHelp,
}: {
  orderNumber?: string
  /** Horário do pedido: no mobile vira "Realizado às hh:mm", igual ao app. */
  createdAt?: Date | string | null
  onBack: () => void
  /** Ajuda pelo WhatsApp (mesma ação do botão "Ajuda" do card). */
  onHelp?: () => void
}) {
  const createdDate = createdAt ? new Date(createdAt) : null
  const timeStr =
    createdDate && !Number.isNaN(createdDate.getTime())
      ? createdDate.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
      : ""
  return (
    <>
    {/* Redesign B (< 1024px): topo vermelho com queijo (port de Batatop-app/components/orders/OrderHeaderB.js) */}
    <BAccountHeader
      title={orderNumber ? `Pedido #${orderNumber}` : "Acompanhar pedido"}
      subtitle={orderNumber && timeStr ? `Realizado às ${timeStr}` : undefined}
      onBack={onBack}
      right={
        onHelp ? (
          <button
            type="button"
            onClick={onHelp}
            aria-label="Ajuda pelo WhatsApp"
            className="b-press flex h-10 min-w-10 shrink-0 items-center justify-center rounded-full bg-white/16 px-3.5 text-sm font-extrabold text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
          >
            Ajuda
          </button>
        ) : undefined
      }
    />
    <div className="max-lg:hidden sticky top-0 z-30 bg-white border-b border-[#ECE7E0]">
      <div className="container mx-auto px-4 max-w-2xl h-14 flex items-center justify-between">
        <button
          onClick={onBack}
          className="p-2 -ml-2 min-h-11 min-w-11 flex items-center justify-center rounded-full hover:bg-gray-100 active:scale-95 transition-all text-[#1F1B16]"
          aria-label="Voltar"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
        <div className="text-center">
          <h1 className="text-sm font-extrabold text-[#1F1B16] leading-tight">
            Acompanhar pedido
          </h1>
          {orderNumber && (
            <p className="text-[11px] font-bold text-[#6B6157]">#{orderNumber}</p>
          )}
        </div>
        <div className="w-8" />
      </div>
    </div>
    </>
  )
}

// ─── Bolinha Pulsante de Radar ───────────────────────────────────────────────
function PulsingRadarDot({ color = "#E3A008" }: { color?: string }) {
  return (
    <div className="relative flex items-center justify-center w-[18px] h-[18px]">
      <span
        className="absolute w-4 h-4 rounded-full radar-wave motion-reduce:animate-none! opacity-75"
        style={{ backgroundColor: color }}
      />
      <span
        className="relative w-2.5 h-2.5 rounded-full shadow-xs"
        style={{ backgroundColor: color }}
      />
    </div>
  )
}

// ─── Linha do Tempo de 5 Etapas (Estilo iFood) ────────────────────────────────
function ProgressBar({
  status,
  isPixAwaiting = false,
}: {
  status: string
  isPixAwaiting?: boolean
}) {
  if (status === "cancelled") return null

  // 0: Realizado | 1: Confirmado | 2: Em preparo | 3: A caminho | 4: Entregue
  let currentStep = 1
  if (isPixAwaiting || status === "awaiting_payment") {
    currentStep = 0
  } else if (status === "pending" || status === "confirmed") {
    currentStep = 1
  } else if (status === "preparing" || status === "preparo") {
    currentStep = 2
  } else if (status === "ready") {
    currentStep = 2.5
  } else if (status === "out_for_delivery") {
    currentStep = 3
  } else if (status === "delivered") {
    currentStep = 4
  }

  const steps = ["Realizado", "Confirmado", "Em preparo", "A caminho", "Entregue"]
  const progressPercent = Math.min(100, Math.max(0, (currentStep / 4) * 100))

  return (
    <div className="pt-4 pb-1">
      {/* Trilho de fundo (igual ao app) */}
      <div className="max-lg:h-1.5 lg:h-1 max-lg:bg-[#E9DFCC] lg:bg-gray-100 rounded-full mb-2 mx-[30px] overflow-hidden" aria-hidden="true">
        {/* Trilho preenchido em amarelo */}
        <div
          className="h-full max-lg:bg-b-red lg:bg-[#E3A008] rounded-full transition-all duration-700 ease-out motion-reduce:transition-none"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Pontos da timeline */}
      <div className="flex justify-between items-start" role="list" aria-label="Progresso do pedido">
        {steps.map((label, i) => {
          const isPassed = i < Math.floor(currentStep)
          const isActive = i === Math.floor(currentStep) && status !== "delivered"
          const isDelivered = status === "delivered" && i === 4
          const done = isPassed || isDelivered

          return (
            <div
              key={label}
              role="listitem"
              aria-current={isActive ? "step" : undefined}
              className="flex flex-col items-center w-[60px] min-w-0"
            >
              <div className="h-[18px] mb-1 flex items-center justify-center" aria-hidden="true">
                {isActive ? (
                  <>
                    <div className="lg:hidden"><PulsingRadarDot color="var(--b-red)" /></div>
                    <div className="max-lg:hidden"><PulsingRadarDot color="#E3A008" /></div>
                  </>
                ) : done ? (
                  <div className="w-3.5 h-3.5 rounded-full max-lg:bg-b-red max-lg:text-white lg:bg-[#E3A008] lg:text-[#1F1B16] flex items-center justify-center">
                    <Check className="w-[9px] h-[9px] stroke-[3]" />
                  </div>
                ) : (
                  <div className="w-2 h-2 rounded-full max-lg:bg-[#E9DFCC] lg:bg-gray-200" />
                )}
              </div>
              <span
                className={`max-lg:text-[10.5px] lg:text-[9.5px] text-center leading-tight w-full break-words ${
                  isActive
                    ? "font-extrabold max-lg:text-b-red lg:text-[#B45309]"
                    : done
                    ? "font-bold max-lg:text-b-ink lg:text-gray-700"
                    : "font-semibold max-lg:text-b-ink-muted lg:text-gray-500"
                }`}
              >
                {label}
                <span className="sr-only">
                  {isActive ? ", em andamento" : done ? ", concluído" : ", pendente"}
                </span>
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ─── Componente Principal de Detalhes ─────────────────────────────────────────
export default function DetalhesPedidoPage() {
  const router = useRouter()
  const params = useParams()
  const orderId = params.id as string

  const { user, loading: authLoading } = useAuth()
  const { addItem, clearCart } = useCart()

  const [order, setOrder] = useState<Order | null>(null)
  const [initialLoading, setInitialLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false)
  const [feedbackModalVisible, setFeedbackModalVisible] = useState(false)
  const [isEvaluated, setIsEvaluated] = useState(false)

  const hasCelebratedRef = useRef(celebratedOrderIds.has(orderId))
  const prevStatusRef = useRef<string | null>(null)
  const orderRef = useRef<Order | null>(null)
  orderRef.current = order

  useEffect(() => {
    hasCelebratedRef.current = celebratedOrderIds.has(orderId)
    prevStatusRef.current = null
  }, [orderId])

  // Carrega status de avaliação do pedido
  const checkIsEvaluated = useCallback(async (oid: string) => {
    try {
      const local = JSON.parse(localStorage.getItem("evaluated-orders") || "[]")
      if (local.includes(oid)) {
        setIsEvaluated(true)
        return
      }
      const supabase = getSupabaseBrowserClient()
      const { data } = await supabase
        .from("feedbacks")
        .select("id")
        .eq("order_id", oid)
        .maybeSingle()

      if (data) setIsEvaluated(true)
    } catch {}
  }, [])

  // Carrega os dados do pedido
  const loadOrder = useCallback(
    async (isSilent = false) => {
      if (!orderId) return
      if (!isSilent && !orderRef.current) {
        setInitialLoading(true)
      }
      setLoadError(false)
      try {
        const found = await ordersManager.getOrderById(orderId)
        if (found) {
          prevStatusRef.current = found.status
          setOrder(found)
          checkIsEvaluated(found.id)
        } else {
          const todays = await ordersManager.getTodayOrders()
          const fb = todays.find((o) => o.id === orderId)
          if (fb) {
            prevStatusRef.current = fb.status
            setOrder(fb)
            checkIsEvaluated(fb.id)
          }
        }
      } catch (err) {
        console.error("Erro ao carregar pedido:", err)
        setLoadError(true)
      } finally {
        if (!isSilent) setInitialLoading(false)
      }
    },
    [orderId, checkIsEvaluated]
  )

  const loadOrderRef = useRef(loadOrder)
  useEffect(() => {
    loadOrderRef.current = loadOrder
  }, [loadOrder])

  // Disparo da celebração quando Pix for aprovado
  const handlePaymentApproved = useCallback(() => {
    const currentOrder = orderRef.current
    const orderKey = String(currentOrder?.id || orderId || "")
    if (!hasCelebratedRef.current && !(orderKey && celebratedOrderIds.has(orderKey))) {
      hasCelebratedRef.current = true
      if (orderKey) celebratedOrderIds.add(orderKey)
      appToast.success("Pagamento confirmado!", "Seu pedido já está sendo preparado.", { duration: 4000 })
      triggerPixConfettiCannons()
      if (currentOrder) {
        const orderItems = Array.isArray(currentOrder.items) ? currentOrder.items : []
        const contentIds = orderItems
          .map((item: any) => String(item.product_id || item.id || ""))
          .filter(Boolean)
        const numItems = orderItems.reduce(
          (sum: number, item: any) => sum + (Number(item.quantity) || 1),
          0
        )
        trackPurchase({
          orderId: String(currentOrder.id),
          value: Number(currentOrder.total) || 0,
          contentIds,
          numItems,
        })
        reportOrderToMeta(String(currentOrder.id))
      }
    }
    loadOrderRef.current(true)
  }, [orderId])

  // Proteção de autenticação
  useEffect(() => {
    if (!authLoading && !user) {
      router.push(`/login?returnUrl=/pedidos/${orderId}`)
    }
  }, [user, authLoading, router, orderId])

  // Inscrição Realtime no Supabase + Polling contingencial
  useEffect(() => {
    if (!orderId || !user) return

    loadOrderRef.current()

    let supabase: ReturnType<typeof getSupabaseBrowserClient> | null = null
    let channel: ReturnType<ReturnType<typeof getSupabaseBrowserClient>["channel"]> | null = null

    try {
      supabase = getSupabaseBrowserClient()
      const channelName = `order-detail-${orderId}-${Date.now()}`
      channel = supabase
        .channel(channelName)
        .on(
          "postgres_changes",
          {
            event: "UPDATE",
            schema: "public",
            table: "orders",
            filter: `id=eq.${orderId}`,
          },
          (payload: any) => {
            const nextRow = payload.new
            const newStatus = nextRow?.status as string | undefined
            const nextMeta = nextRow?.metadata || {}
            const nextUnderpaidOrReview =
              (nextMeta.action === "held_underpaid" ||
                nextMeta.mp_payment_status === "held_underpaid" ||
                nextMeta.review_reason === "underpaid" ||
                (nextMeta.needs_review === true && newStatus === "awaiting_payment")) &&
              !Boolean(nextMeta.paid_at) &&
              !["cancelled", "preparing", "preparo", "ready", "out_for_delivery", "delivered"].includes(
                newStatus || ""
              )

            const prevStatus =
              (payload.old?.status as string | undefined) ||
              prevStatusRef.current ||
              orderRef.current?.status

            if (
              !nextUnderpaidOrReview &&
              prevStatus === "awaiting_payment" &&
              newStatus &&
              newStatus !== "awaiting_payment" &&
              newStatus !== "cancelled"
            ) {
              handlePaymentApproved()
            }

            if (newStatus) {
              prevStatusRef.current = newStatus
            }
            loadOrderRef.current(true)
          }
        )
        .subscribe()
    } catch (err) {
      console.warn("Erro ao iniciar assinatura realtime do pedido:", err)
    }

    const pollInterval = setInterval(() => {
      loadOrderRef.current(true)
    }, 10000)

    return () => {
      if (supabase && channel) {
        try {
          supabase.removeChannel(channel)
        } catch (err) {
          console.warn("Erro ao remover canal realtime do pedido:", err)
        }
      }
      clearInterval(pollInterval)
    }
  }, [orderId, user, handlePaymentApproved])

  // Ações
  const confirmCancelOrder = async () => {
    if (!order || cancelling) return
    setCancelDialogOpen(false)
    setCancelling(true)
    try {
      await ordersManager.cancelOrder(order.id)
      await loadOrder(true)
      appToast.success("Pedido cancelado", "Seu pedido foi cancelado com sucesso.")
    } catch (err: any) {
      appToast.error("Falha ao cancelar", getCancelErrorMessage(err?.message))
    } finally {
      setCancelling(false)
    }
  }

  const handleReorder = () => {
    if (!order?.items || order.items.length === 0) {
      router.push("/cardapio")
      return
    }

    clearCart()
    ;(Array.isArray(order.items) ? order.items : []).forEach((item: any, idx: number) => {
      if (!item || typeof item !== "object") return
      const rawAdicionais = Array.isArray(item.adicionais) ? item.adicionais : []
      addItem({
        id: String(item.product_id || item.id || `reorder-${Date.now()}-${idx}`),
        name: typeof item.name === "string" ? item.name : typeof item.product_name === "string" ? item.product_name : "Item",
        price: Number(item.price ?? item.product_price ?? 0) || 0,
        image: item.image || item.image_url || "/brand/logo.png",
        quantity: Number(item.quantity) || 1,
        category: item.category || "batata",
        pastaType: typeof item.pastaType === "string" ? item.pastaType : undefined,
        observacoes: typeof (item.notes ?? item.observacoes) === "string" ? (item.notes ?? item.observacoes) : undefined,
        adicionais: rawAdicionais
          .map((a: any) => {
            const label =
              typeof a === "string"
                ? a.trim()
                : typeof a?.name === "string"
                ? a.name.trim()
                : typeof a?.nome === "string"
                ? a.nome.trim()
                : ""
            if (!label) return null
            const isObj = Boolean(a && typeof a === "object")
            return {
              id: (isObj && a.id) ? String(a.id) : label,
              name: label,
              price: Number(isObj ? (a.price ?? a.preco) : 0) || 0,
              quantity: Number(isObj ? (a.quantity ?? a.quantidade) : 1) || 1,
            }
          })
          .filter((a: { id: string; name: string; price: number; quantity: number } | null): a is { id: string; name: string; price: number; quantity: number } => a !== null),
      })
    })

    router.push("/checkout")
  }

  const handleHelp = () => {
    if (!order) return
    const num = order.orderNumber || String(order.id || "").slice(-4).toUpperCase()
    const msg = `Olá! Gostaria de informações sobre meu pedido #${num}.`
    window.open(`https://wa.me/5514997361015?text=${encodeURIComponent(msg)}`, "_blank")
  }

  if (authLoading || initialLoading) {
    return <PedidoDetalheSkeleton />
  }

  if (loadError && !order) {
    return (
      <div className="min-h-screen flex flex-col max-lg:bg-b-cream max-lg:font-b-body lg:bg-[#F7F4EF]">
        <MinimalHeader onBack={() => router.push("/pedidos")} />
        <main className="flex-1 flex flex-col items-center justify-center p-6 text-center">
          <div className="w-16 h-16 max-lg:rounded-full lg:rounded-3xl max-lg:bg-[#FDE3E1] max-lg:text-b-red lg:bg-amber-100 flex items-center justify-center lg:text-amber-600 mb-4">
            <AlertCircle className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-black max-lg:font-b-display max-lg:text-b-ink lg:text-[#1F1B16] mb-2">Não foi possível carregar o pedido</h2>
          <p className="text-sm max-lg:text-b-ink-secondary max-lg:font-semibold lg:text-[#6B6157] lg:font-medium mb-6">
            Verifique sua conexão e tente novamente.
          </p>
          <button
            onClick={() => loadOrder(false)}
            className="px-6 py-3 max-lg:bg-b-red max-lg:text-white max-lg:rounded-b-pill max-lg:shadow-b-card lg:bg-[#E3A008] lg:text-[#1F1B16] font-extrabold text-sm lg:rounded-xl lg:shadow-md"
          >
            Tentar novamente
          </button>
        </main>
        <Footer />
      </div>
    )
  }

  if (!order) {
    return (
      <div className="min-h-screen flex flex-col max-lg:bg-b-cream max-lg:font-b-body lg:bg-[#F7F4EF]">
        <MinimalHeader onBack={() => router.push("/pedidos")} />
        <main className="flex-1 flex flex-col items-center justify-center p-6 text-center">
          <div className="w-16 h-16 max-lg:rounded-full lg:rounded-3xl max-lg:bg-[#FDE3E1] max-lg:text-b-red lg:bg-amber-100 flex items-center justify-center lg:text-amber-600 mb-4">
            <Package className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-black max-lg:font-b-display max-lg:text-b-ink lg:text-[#1F1B16] mb-2">Pedido não encontrado</h2>
          <p className="text-sm max-lg:text-b-ink-secondary max-lg:font-semibold lg:text-[#6B6157] lg:font-medium mb-6">
            Não foi possível carregar os detalhes deste pedido.
          </p>
          <button
            onClick={() => router.push("/pedidos")}
            className="px-6 py-3 max-lg:bg-b-red max-lg:text-white max-lg:rounded-b-pill max-lg:shadow-b-card lg:bg-[#E3A008] lg:text-[#1F1B16] font-extrabold text-sm lg:rounded-xl lg:shadow-md"
          >
            Voltar para Pedidos
          </button>
        </main>
        <Footer />
      </div>
    )
  }

  // Cálculos visuais
  const num = String(order.orderNumber || String(order.id || "").slice(-4).toUpperCase())
  const isUnderpaidReview =
    Boolean(
      order.metadata?.action === "held_underpaid" ||
        order.metadata?.mp_payment_status === "held_underpaid" ||
        order.metadata?.pix?.status === "held_underpaid" ||
        order.metadata?.review_reason === "underpaid" ||
        (order.metadata?.needs_review === true && order.metadata?.review_reason === "underpaid")
    ) &&
    !Boolean(order.metadata?.paid_at) &&
    !["cancelled", "preparing", "preparo", "ready", "out_for_delivery", "delivered"].includes(
      order.status
    )

  const isPaid =
    !isUnderpaidReview &&
    (order.metadata?.mp_payment_status === "approved" ||
      order.metadata?.pix?.status === "approved" ||
      Boolean(order.metadata?.paid_at) ||
      ["preparing", "preparo", "ready", "out_for_delivery", "delivered"].includes(order.status))

  const isPixMethod =
    order.paymentMethod === "pix" ||
    order.paymentMethod?.toLowerCase?.() === "pix" ||
    Boolean(order.metadata?.pix)

  const isPixAwaiting =
    !isPaid &&
    !isUnderpaidReview &&
    (order.status === "awaiting_payment" || (order.status === "pending" && isPixMethod))

  const etaMinutes = order.metadata?.eta_minutes
  const isFinalStatus = order.status === "delivered" || order.status === "cancelled"
  const formattedTimeOrEta = (() => {
    if (etaMinutes && !isFinalStatus) {
      const base = order.createdAt ? new Date(order.createdAt).getTime() : Date.now()
      const etaDate = new Date((Number.isFinite(base) ? base : Date.now()) + etaMinutes * 60 * 1000)
      return `Previsão de entrega às ${etaDate.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`
    }
    if (order.createdAt) {
      return `Realizado às ${new Date(order.createdAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`
    }
    return ""
  })()

  // Status Badge & Texts
  const statusConfig = (() => {
    if (isUnderpaidReview) {
      return {
        title: "Pagamento em revisão",
        badgeBg: "bg-[#FEF3C7]",
        badgeColor: "text-[#B45309]",
        icon: <AlertCircle className="w-6 h-6" />,
      }
    }
    switch (order.status) {
      case "awaiting_payment":
        return {
          title: "Aguardando pagamento",
          badgeBg: "bg-[#FEF3C7]",
          badgeColor: "text-[#B45309]",
          icon: <Clock className="w-6 h-6" />,
        }
      case "pending":
      case "confirmed":
        return {
          title: "Pedido confirmado",
          badgeBg: "bg-[#FEF3C7]",
          badgeColor: "text-[#B45309]",
          icon: <ShieldCheck className="w-6 h-6" />,
        }
      case "preparing":
      case "preparo":
        return {
          title: "Seu pedido está sendo preparado",
          badgeBg: "bg-[#FFF7ED]",
          badgeColor: "text-[#EA580C]",
          icon: <Flame className="w-6 h-6 flame-breathing" />,
        }
      case "ready":
        return {
          title: "Pronto para entrega",
          badgeBg: "bg-[#EFF6FF]",
          badgeColor: "text-[#2563EB]",
          icon: <ShoppingBag className="w-6 h-6" />,
        }
      case "out_for_delivery":
        return {
          title: "A Batata Top saiu para entrega!",
          badgeBg: "bg-[#DBEAFE]",
          badgeColor: "text-[#1E40AF]",
          icon: <Bike className="w-6 h-6" />,
        }
      case "delivered":
        return {
          title: "Pedido entregue",
          badgeBg: "bg-[#F0FDF4]",
          badgeColor: "text-[#16A34A]",
          icon: <CheckCircle2 className="w-6 h-6" />,
        }
      case "cancelled":
        return {
          title: "Pedido cancelado",
          badgeBg: "bg-[#FEF2F2]",
          badgeColor: "text-[#DC2626]",
          icon: <XCircle className="w-6 h-6" />,
        }
      default:
        return {
          title: "Pedido confirmado",
          badgeBg: "bg-[#FEF3C7]",
          badgeColor: "text-[#B45309]",
          icon: <ShieldCheck className="w-6 h-6" />,
        }
    }
  })()

  const isPickup = order.deliveryType === "pickup" || order.deliveryType === "retirada"
  const pm = String(order.paymentMethod || "").toLowerCase()
  const isCardMethod =
    pm === "cartao" ||
    pm.includes("cart") ||
    pm === "credit_card" ||
    pm === "debit_card"
  const cardLabel =
    order.metadata?.card_type === "debit" || pm.includes("deb")
      ? "Cartão de Débito"
      : order.metadata?.card_type === "credit" || pm.includes("cred")
      ? "Cartão de Crédito"
      : "Cartão"
  const paymentLabel = isPixMethod
    ? "Pix"
    : isCardMethod
    ? cardLabel
    : "Dinheiro"

  const isOnlinePayment = isPixMethod || order.metadata?.payment_online === true
  const isPaidOnline =
    !isUnderpaidReview &&
    !["awaiting_payment", "cancelled"].includes(order.status) &&
    (Boolean(order.metadata?.paid_at) ||
      order.metadata?.mp_payment_status === "approved" ||
      order.metadata?.pix?.status === "approved" ||
      (isOnlinePayment &&
        ["pending", "confirmed", "preparing", "preparo", "ready", "out_for_delivery", "delivered"].includes(
          order.status
        )))

  const paymentBadge = (() => {
    if (isUnderpaidReview) {
      return { text: "Pagamento em revisão", className: "bg-amber-50 text-amber-800" }
    }
    if (isOnlinePayment) {
      if (isPaidOnline) {
        return { text: "Pagamento Aprovado", className: "bg-emerald-50 text-emerald-700" }
      }
      if (order.status === "cancelled") {
        return { text: "Cancelado", className: "bg-red-50 text-red-700" }
      }
      return { text: "Aguardando Pagamento", className: "bg-amber-50 text-amber-800" }
    }
    if (order.status === "cancelled") {
      return { text: "Cancelado", className: "bg-red-50 text-red-700" }
    }
    if (order.status === "delivered") {
      return { text: "Pago na entrega", className: "bg-emerald-50 text-emerald-700" }
    }
    return { text: "Pagamento na entrega", className: "bg-[#FEF8EC] text-[#A16207]" }
  })()

  const computedItemsSubtotal = (Array.isArray(order.items) ? order.items : []).reduce((sum: number, item: any) => {
    if (!item || typeof item !== "object") return sum
    const adicionais = Array.isArray(item.adicionais) ? item.adicionais : []
    const adicsTotal = adicionais.reduce((s: number, a: any) => {
      const isObj = Boolean(a && typeof a === "object")
      return s + (Number(isObj ? (a.price ?? a.preco) : 0) || 0) * (Number(isObj ? (a.quantity ?? a.quantidade) : 1) || 1)
    }, 0)
    return sum + ((Number(item.price) || 0) + adicsTotal) * (Number(item.quantity) || 1)
  }, 0)
  const rawSubtotal = order.metadata?.subtotal
  const subtotalValue =
    rawSubtotal != null && !Number.isNaN(Number(rawSubtotal))
      ? Number(rawSubtotal)
      : computedItemsSubtotal

  const rawFrete = order.metadata?.delivery_fee ?? order.metadata?.deliveryFee
  const freteValue = rawFrete != null ? Number(rawFrete) : 0
  const freteText = isPickup ? "Grátis" : freteValue === 0 ? "Grátis" : `R$ ${freteValue.toFixed(2).replace(".", ",")}`

  const isCancellable = ["awaiting_payment", "pending"].includes(order.status)

  return (
    <div className="min-h-screen flex flex-col max-lg:bg-b-cream max-lg:font-b-body lg:bg-[#F7F4EF]">
      <MinimalHeader
        orderNumber={num}
        createdAt={order.createdAt}
        onBack={() => router.push("/pedidos")}
        onHelp={handleHelp}
      />

      <main className="flex-1 pb-28 lg:pb-12">
        <div className="container mx-auto px-4 max-w-2xl max-lg:pt-2 max-lg:pb-5 lg:py-5 space-y-4 max-lg:space-y-3.5">
          {/* 1. Bloco Pix Embutido caso aguarde pagamento */}
          {isPixAwaiting && (
            <PixPaymentBox
              orderId={order.id}
              total={order.total}
              pixData={order.metadata?.pix}
              onPaymentApproved={handlePaymentApproved}
            />
          )}

          {/* 1b. Card de Revisão — Pagamento Pix com valor divergente (held_underpaid) */}
          {isUnderpaidReview && (
            <div className="max-lg:bg-[#FFF0C2] lg:bg-[#FFFBEB] border max-lg:border-b-yellow lg:border-[#FCD34D] max-lg:rounded-[20px] lg:rounded-3xl p-5 max-lg:p-4 shadow-xs">
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 max-lg:rounded-full lg:rounded-2xl max-lg:bg-white max-lg:text-b-cardboard lg:bg-[#FEF3C7] lg:text-[#D97706] flex items-center justify-center shrink-0">
                  <AlertCircle className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="max-lg:text-[15px] max-lg:font-black max-lg:text-b-ink lg:text-sm lg:font-extrabold lg:text-[#92400E]">
                    Pagamento em revisão
                  </h3>
                  <p className="max-lg:text-[13px] max-lg:font-semibold max-lg:text-b-ink-secondary lg:text-xs lg:font-medium lg:text-[#92400E]/90 mt-0.5 leading-relaxed">
                    Identificamos uma divergência no valor pago. Nossa equipe já foi notificada e analisará seu pedido em breve.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* 2. Card de Status Visual Estilo App Mobile */}
          <div className="bg-white max-lg:rounded-[20px] lg:rounded-3xl p-5 max-lg:p-4 lg:p-6 max-lg:shadow-b-card lg:shadow-xs border max-lg:border-(--b-border) lg:border-[#ECE7E0]">
            <div className="flex items-center gap-4">
              <div
                className={`w-12 h-12 max-lg:rounded-full lg:rounded-2xl flex items-center justify-center shrink-0 ${statusConfig.badgeBg} ${statusConfig.badgeColor} ${
                  order.status === "delivered"
                    ? "max-lg:bg-[#E3F3E8] max-lg:text-b-green"
                    : order.status === "cancelled"
                    ? "max-lg:bg-b-cream-dark max-lg:text-b-ink-secondary"
                    : "max-lg:bg-[#FFE7A1] max-lg:text-b-red"
                }`}
              >
                {statusConfig.icon}
              </div>
              <div className="flex-1 min-w-0">
                <h2 className="max-lg:font-b-display max-lg:text-[19px] max-lg:leading-6 max-lg:font-black max-lg:text-b-ink text-base lg:text-lg lg:font-extrabold lg:text-[#1F1B16] lg:leading-tight">
                  {statusConfig.title}
                </h2>
                {formattedTimeOrEta && (
                  <p className="max-lg:text-[12.5px] max-lg:font-bold max-lg:text-b-ink-secondary lg:text-xs lg:font-semibold lg:text-[#6B6157] mt-0.5">
                    {formattedTimeOrEta}
                  </p>
                )}
              </div>
            </div>

            {/* Linha do Tempo 5 Etapas com Radar Pulsante */}
            <ProgressBar status={order.status} isPixAwaiting={isPixAwaiting} />
          </div>

          {/* 3. Card Saiu Para Entrega + Banner Chegou no Portão + Confirmação Manual */}
          {order.status === "out_for_delivery" && (
            <div className="space-y-3">
              {Boolean(order.metadata?.arrived_at) && (
                <div className="max-lg:bg-[#E3F3E8] lg:bg-emerald-50 border max-lg:border-b-green/25 lg:border-emerald-200 max-lg:rounded-[20px] lg:rounded-3xl p-4 lg:p-5 shadow-xs flex items-start gap-3">
                  <div className="w-10 h-10 max-lg:rounded-full lg:rounded-2xl max-lg:bg-b-green lg:bg-emerald-600 text-white flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="max-lg:text-[15px] max-lg:font-black max-lg:text-b-ink lg:text-sm lg:font-extrabold lg:text-emerald-950">
                      A entregadora chegou no seu portão!
                    </h3>
                    <p className="max-lg:text-[13px] max-lg:font-semibold max-lg:text-b-ink-secondary lg:text-xs lg:font-medium lg:text-emerald-800 mt-0.5 leading-relaxed">
                      Seu pedido está na porta. Após receber, toque em &ldquo;Já recebi meu pedido&rdquo; abaixo.
                    </p>
                  </div>
                </div>
              )}

              <div className="max-lg:bg-white lg:bg-gradient-to-r lg:from-blue-50 lg:to-indigo-50 border max-lg:border-(--b-border) lg:border-blue-200 max-lg:rounded-[20px] lg:rounded-3xl p-5 max-lg:p-4 max-lg:shadow-b-card lg:shadow-xs space-y-3.5">
                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 max-lg:rounded-full lg:rounded-2xl max-lg:bg-b-red lg:bg-blue-600 text-white flex items-center justify-center shrink-0 lg:shadow-md lg:shadow-blue-200">
                    <Bike className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="max-lg:text-[15px] max-lg:font-black max-lg:text-b-ink lg:text-sm lg:font-extrabold lg:text-blue-950">
                      A Batata Top saiu para entrega!
                    </h3>
                    <p className="max-lg:text-[13px] max-lg:font-semibold max-lg:text-b-ink-secondary lg:text-xs lg:font-medium lg:text-blue-800 mt-0.5 leading-relaxed">
                      O entregador está a caminho do seu endereço com o pedido quentinho. Fique atento ao interfone ou portão.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const supabase = getSupabaseBrowserClient()
                      const { error: confirmErr } = await supabase.rpc("confirm_order_delivered_user", {
                        p_order_id: order.id,
                      })
                      if (confirmErr) throw confirmErr
                      await loadOrder(true)
                      setFeedbackModalVisible(true)
                    } catch {
                      appToast.error("Não foi possível confirmar", "Tente novamente em alguns instantes.")
                    }
                  }}
                  className="w-full py-3 px-4 max-lg:min-h-12 max-lg:rounded-b-pill max-lg:bg-b-red max-lg:text-[14.5px] lg:rounded-2xl lg:bg-[#E3A008] lg:hover:bg-[#C1440E] text-white font-extrabold text-xs lg:text-sm shadow-sm transition-all active:scale-[0.99] cursor-pointer"
                >
                  Já recebi meu pedido
                </button>
              </div>
            </div>
          )}

          {/* 4. Card: Itens do Pedido */}
          <div className="bg-white max-lg:rounded-[20px] lg:rounded-3xl max-lg:shadow-b-card lg:shadow-xs border max-lg:border-(--b-border) lg:border-[#ECE7E0] overflow-hidden">
            <div className="px-5 max-lg:px-4 py-4 max-lg:pb-3 border-b max-lg:border-(--b-border) lg:border-[#F5F2ED] flex items-center justify-between">
              <h3 className="max-lg:font-b-display max-lg:text-[17px] max-lg:leading-[22px] max-lg:text-b-ink lg:text-xs font-black lg:text-[#1F1B16] lg:uppercase lg:tracking-wider flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 max-lg:text-b-red lg:text-[#E3A008]" />
                Itens do Pedido ({order.items?.length || 0})
              </h3>
            </div>

            <div className="p-5 max-lg:p-4 space-y-4">
              {Array.isArray(order.items) && order.items.length > 0 ? (
                order.items.map((item: any, idx: number) => {
                  if (!item || typeof item !== "object") return null
                  const adicionais = Array.isArray(item.adicionais) ? item.adicionais : []
                  const adicsTotal = adicionais.reduce(
                    (s: number, a: any) =>
                      s +
                      (Number(a && typeof a === "object" ? (a.price ?? a.preco) : 0) || 0) *
                        (Number(a && typeof a === "object" ? (a.quantity ?? a.quantidade) : 1) || 1),
                    0
                  )
                  const itemTotal = (Number(item.price || 0) + adicsTotal) * Number(item.quantity || 1)

                  return (
                    <div
                      key={idx}
                      className="flex items-start justify-between gap-3 max-lg:text-[13.5px] lg:text-xs pb-3 border-b max-lg:border-(--b-border) lg:border-[#F5F2ED] last:border-0 last:pb-0"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="max-lg:w-[22px] max-lg:h-[22px] lg:w-5 lg:h-5 max-lg:rounded-[8px] lg:rounded-md max-lg:bg-b-cream-dark max-lg:text-b-ink max-lg:text-xs lg:bg-[#FEF8EC] lg:text-[#A16207] lg:text-[11px] font-black flex items-center justify-center shrink-0">
                            {item.quantity}
                          </span>
                          <span className="font-extrabold max-lg:text-b-ink lg:text-[#1F1B16] truncate">
                            {item.name}
                          </span>
                        </div>

                        {typeof item.pastaType === "string" && item.pastaType.trim().length > 0 && (
                          <span className="text-[10px] font-bold max-lg:text-b-ink max-lg:bg-[#FFF0C2] lg:text-amber-700 lg:bg-amber-50 px-2 py-0.5 rounded-md inline-block mt-1 ml-7">
                            Massa: {item.pastaType.toUpperCase()}
                          </span>
                        )}

                        {adicionais.length > 0 && (
                          <div className="pl-7 mt-1 space-y-0.5">
                            {adicionais.map((a: any, aIdx: number) => {
                              const isObj = Boolean(a && typeof a === "object")
                              const aPrice = Number((isObj ? a.price ?? a.preco : 0) || 0)
                              const aQty = Number((isObj ? a.quantity : 1) || 1)
                              const aLabel =
                                typeof a === "string"
                                  ? a.trim() || "Adicional"
                                  : String(a?.name || a?.nome || "Adicional")
                              return (
                                <p key={aIdx} className="max-lg:text-xs max-lg:font-semibold max-lg:text-b-ink-secondary lg:text-[11px] lg:text-[#6B6157] lg:font-medium flex items-center justify-between">
                                  <span>+ {aQty}x {aLabel}</span>
                                  {aPrice > 0 && (
                                    <span className="max-lg:text-b-green lg:text-emerald-700 font-bold ml-2">
                                      + R$ {(aPrice * aQty).toFixed(2).replace(".", ",")}
                                    </span>
                                  )}
                                </p>
                              )
                            })}
                          </div>
                        )}

                        {item.notes && (
                          <p className="max-lg:text-[11.5px] max-lg:text-b-ink-muted lg:text-[11px] lg:text-[#9C9188] italic pl-7 mt-0.5">
                            Obs: {item.notes}
                          </p>
                        )}
                      </div>

                      <span className="font-extrabold max-lg:text-b-ink lg:text-[#1F1B16] shrink-0 text-right">
                        R$ {itemTotal.toFixed(2).replace(".", ",")}
                      </span>
                    </div>
                  )
                })
              ) : (
                <p className="max-lg:text-[12.5px] max-lg:text-b-ink-muted lg:text-xs lg:text-[#9C9188] italic">Itens indisponíveis</p>
              )}

              {/* Observação geral do pedido */}
              {order.notes && (
                <div className="p-3 max-lg:rounded-[14px] lg:rounded-2xl max-lg:bg-b-cream lg:bg-[#FAF8F5] border max-lg:border-(--b-border) lg:border-[#ECE7E0] text-xs space-y-0.5">
                  <p className="font-extrabold max-lg:text-b-ink lg:text-[#1F1B16] text-[11px] uppercase tracking-wider">
                    Observações do pedido
                  </p>
                  <p className="max-lg:text-b-ink-secondary max-lg:font-semibold lg:text-[#6B6157] lg:font-medium leading-relaxed">{order.notes}</p>
                </div>
              )}

              {/* Cupom de desconto aplicado */}
              {order.couponCode && (
                <div className="flex items-center justify-between p-3 max-lg:rounded-[14px] lg:rounded-2xl max-lg:bg-[#E3F3E8] lg:bg-emerald-50 border max-lg:border-transparent lg:border-emerald-100 max-lg:text-b-green lg:text-emerald-800 text-xs">
                  <div className="flex items-center gap-2">
                    <Ticket className="w-4 h-4 max-lg:text-b-green lg:text-emerald-600" />
                    <span className="font-extrabold uppercase">
                      Cupom: {order.couponCode}
                    </span>
                  </div>
                  {(order.discountAmount ?? 0) > 0 && (
                    <span className="font-extrabold max-lg:text-b-green lg:text-emerald-700">
                      - R$ {(order.discountAmount ?? 0).toFixed(2).replace(".", ",")}
                    </span>
                  )}
                </div>
              )}

              {/* Resumo financeiro */}
              <div className="pt-3 border-t max-lg:border-(--b-border) lg:border-[#F5F2ED] space-y-2 max-lg:text-[13px] lg:text-xs">
                <div className="flex justify-between max-lg:text-b-ink-secondary max-lg:font-semibold lg:text-[#6B6157] lg:font-medium">
                  <span>Subtotal</span>
                  <span>R$ {subtotalValue.toFixed(2).replace(".", ",")}</span>
                </div>
                <div className="flex justify-between max-lg:text-b-ink-secondary max-lg:font-semibold lg:text-[#6B6157] lg:font-medium">
                  <span>Entrega ({isPickup ? "Retirada" : "Delivery"})</span>
                  <span>{freteText}</span>
                </div>
                <div className="flex justify-between items-center text-sm font-black max-lg:text-b-ink lg:text-[#1F1B16] pt-1 border-t max-lg:border-(--b-border) lg:border-[#F5F2ED]">
                  <span>Total</span>
                  <span className="text-lg font-black max-lg:text-b-red lg:text-[#E3A008]">
                    R$ {Number(order.total || 0).toFixed(2).replace(".", ",")}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 5. Cards de Entrega e Pagamento */}
          <div className="grid sm:grid-cols-2 gap-3.5">
            {/* Endereço */}
            <div className="bg-white max-lg:rounded-[20px] lg:rounded-3xl p-5 max-lg:p-4 max-lg:shadow-b-card lg:shadow-xs border max-lg:border-(--b-border) lg:border-[#ECE7E0] space-y-1.5">
              <h3 className="max-lg:font-b-display max-lg:text-[17px] max-lg:leading-[22px] max-lg:text-b-ink lg:text-xs font-black lg:text-[#1F1B16] lg:uppercase lg:tracking-wider flex items-center gap-2">
                <MapPin className="w-4 h-4 max-lg:text-b-red lg:text-[#E3A008]" />
                {isPickup ? "Retirada na Loja" : "Endereço de Entrega"}
              </h3>
              {isPickup ? (
                <p className="max-lg:text-[13px] max-lg:font-semibold max-lg:text-b-ink-secondary lg:text-xs lg:font-medium lg:text-[#6B6157] leading-relaxed">
                  Rua Carlos Roberto Crepaldi, 120 - Centro, Iacanga-SP (Portão de ferro preto)
                </p>
              ) : (
                <div className="space-y-0.5 max-lg:text-[13px] max-lg:font-semibold max-lg:text-b-ink-secondary lg:text-xs lg:font-medium lg:text-[#6B6157] leading-relaxed">
                  <p>{order.address || "Endereço informado na compra"}</p>
                  {order.complement && <p>Complemento: {order.complement}</p>}
                  {order.neighborhood && <p>Bairro: {order.neighborhood}</p>}
                </div>
              )}
            </div>

            {/* Pagamento */}
            <div className="bg-white max-lg:rounded-[20px] lg:rounded-3xl p-5 max-lg:p-4 max-lg:shadow-b-card lg:shadow-xs border max-lg:border-(--b-border) lg:border-[#ECE7E0] space-y-1.5">
              <h3 className="max-lg:font-b-display max-lg:text-[17px] max-lg:leading-[22px] max-lg:text-b-ink lg:text-xs font-black lg:text-[#1F1B16] lg:uppercase lg:tracking-wider flex items-center gap-2">
                <CreditCard className="w-4 h-4 max-lg:text-b-red lg:text-[#E3A008]" />
                Forma de Pagamento
              </h3>
              <p className="max-lg:text-[13px] max-lg:font-semibold max-lg:text-b-ink-secondary lg:text-xs lg:font-medium lg:text-[#6B6157]">
                {paymentLabel}
                {order.metadata?.troco ? ` • Troco para R$ ${order.metadata.troco}` : ""}
              </p>
              <span
                className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider ${paymentBadge.className}`}
              >
                {paymentBadge.text}
              </span>
            </div>
          </div>

          {/* 6. Botões de Ação no Rodapé */}
          <div className="space-y-2.5 pt-2">
            {/* Avaliação se Entregue */}
            {order.status === "delivered" && !isEvaluated && (
              <button
                type="button"
                onClick={() => setFeedbackModalVisible(true)}
                className="w-full h-12 max-lg:rounded-b-pill lg:rounded-2xl max-lg:bg-[#FFF0C2] max-lg:text-b-ink max-lg:text-[14.5px] lg:bg-[#FEF8EC] border max-lg:border-transparent lg:border-[#E3A008]/40 lg:hover:bg-[#E3A008] lg:hover:text-white active:scale-98 lg:text-xs font-extrabold lg:text-[#A16207] transition-all flex items-center justify-center gap-2 shadow-xs"
              >
                <Star className="w-4 h-4 max-lg:text-b-cardboard max-lg:fill-b-yellow lg:text-[#FFB800] lg:fill-[#FFB800]" />
                <span>Avaliar este pedido</span>
              </button>
            )}

            {/* Pedir Novamente */}
            {isFinalStatus && (
              <button
                type="button"
                onClick={handleReorder}
                className="w-full h-12 max-lg:rounded-b-pill lg:rounded-2xl max-lg:bg-b-ink max-lg:text-b-yellow max-lg:text-[14.5px] max-lg:shadow-b-card lg:bg-[#E3A008] lg:hover:bg-[#B5860A] lg:text-[#1F1B16] active:scale-98 lg:text-xs font-extrabold transition-all flex items-center justify-center gap-2 lg:shadow-md lg:shadow-amber-500/20"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Pedir novamente</span>
              </button>
            )}

            {/* Preciso de Ajuda (WhatsApp) */}
            <button
              type="button"
              onClick={handleHelp}
              className="w-full h-12 max-lg:rounded-b-pill lg:rounded-2xl bg-white border max-lg:border-[1.5px] max-lg:border-(--b-border) lg:border-[#ECE7E0] lg:hover:bg-gray-50 active:scale-98 max-lg:text-[14.5px] max-lg:text-b-ink-secondary lg:text-xs font-extrabold lg:text-[#1F1B16] transition-all flex items-center justify-center gap-2"
            >
              <MessageSquare className="w-4 h-4 max-lg:text-b-green lg:text-emerald-600" />
              <span>Preciso de ajuda com este pedido</span>
            </button>

            {/* Cancelar Pedido (se ainda pendente) */}
            {isCancellable && (
              <button
                type="button"
                onClick={() => setCancelDialogOpen(true)}
                disabled={cancelling}
                className="w-full h-11 max-lg:rounded-b-pill lg:rounded-2xl bg-white border max-lg:border-[1.5px] max-lg:border-b-red/40 lg:border-red-200 lg:hover:bg-red-50 max-lg:text-b-red lg:text-red-600 active:scale-98 max-lg:text-[13.5px] lg:text-xs max-lg:font-extrabold lg:font-bold transition-all flex items-center justify-center gap-1.5"
              >
                {cancelling ? (
                  <Loader2 className="w-4 h-4 animate-spin text-red-500" />
                ) : (
                  <>
                    <XCircle className="w-4 h-4 text-red-500" />
                    <span>Cancelar pedido</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </main>

      <Footer />
      <OrderSummary />

      {/* Modal de confirmação de cancelamento */}
      <AlertDialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <AlertDialogContent className="max-lg:rounded-[20px] max-lg:font-b-body max-lg:border-(--b-border) lg:rounded-3xl lg:border-[#ECE7E0] bg-white max-w-sm">
          <AlertDialogHeader className="items-center text-center sm:text-center">
            <div className="w-12 h-12 max-lg:rounded-full lg:rounded-2xl max-lg:bg-[#FDE3E1] max-lg:text-b-red lg:bg-red-50 lg:text-red-600 flex items-center justify-center mb-1">
              <AlertCircle className="w-6 h-6" />
            </div>
            <AlertDialogTitle className="max-lg:font-b-display max-lg:text-lg max-lg:font-black max-lg:text-b-ink lg:text-base lg:font-extrabold lg:text-[#1F1B16]">
              Cancelar pedido
            </AlertDialogTitle>
            <AlertDialogDescription className="max-lg:text-[13px] max-lg:font-semibold max-lg:text-b-ink-secondary lg:text-xs lg:font-medium lg:text-[#6B6157] leading-relaxed">
              Tem certeza que deseja cancelar o pedido{" "}
              <span className="font-extrabold text-[#1F1B16]">#{num}</span>? Essa ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="sm:justify-center gap-2">
            <AlertDialogCancel className="max-lg:min-h-11 max-lg:rounded-b-pill max-lg:border-[1.5px] max-lg:border-(--b-border) max-lg:text-b-ink-secondary max-lg:font-extrabold lg:rounded-xl lg:border-[#ECE7E0] lg:text-[#1F1B16] lg:font-bold text-xs">
              Voltar
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmCancelOrder}
              disabled={cancelling}
              className="max-lg:min-h-11 max-lg:rounded-b-pill max-lg:bg-b-red max-lg:font-extrabold lg:rounded-xl lg:bg-red-600 lg:hover:bg-red-700 text-white lg:font-bold text-xs"
            >
              Cancelar pedido
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Modal de Avaliação */}
      {feedbackModalVisible && (
        <FeedbackModal
          orderId={order.id}
          orderNumber={num}
          initialRating={5}
          onClose={() => setFeedbackModalVisible(false)}
          onSuccess={() => {
            setIsEvaluated(true)
            checkIsEvaluated(order.id)
          }}
        />
      )}
    </div>
  )
}
