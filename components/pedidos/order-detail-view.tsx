"use client"

import { appToast } from "@/lib/app-toast"

import { useEffect, useState, useRef, useCallback, useMemo } from "react"
import { useRouter } from "next/navigation"
import { HeaderWrapper } from "@/components/header-wrapper"
import { Footer } from "@/components/footer"
import { OrderSummary } from "@/components/order-summary"
import { useAuth } from "@/lib/auth-context"
import { useCart } from "@/lib/cart-context"
import { ordersManager, type Order } from "@/lib/orders-manager"
import { getSupabaseBrowserClient } from "@/lib/supabase/client"
import { PixPaymentBox, PixHowToPayCard } from "@/components/pix-payment-box"
import { triggerPixConfettiCannons } from "@/lib/pix-confetti"
import { trackPurchase } from "@/lib/meta-pixel"
import { reportOrderToMeta } from "@/lib/meta-capi-client"
import { FeedbackModal } from "@/components/feedback-modal"
import { PedidoDetalheSkeleton } from "@/components/skeletons/pedido-detalhe-skeleton"
import { BAccountHeader } from "@/components/b-account-header"
import { DesktopHeaderB } from "@/components/desktop-b-chrome"
import { PedidosDesktopAuto, formatOrderListDate, useIsDesktop } from "@/components/pedidos/pedidos-desktop"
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
  Banknote,
  MessageCircle,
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
  wide = false,
}: {
  orderNumber?: string
  /** Horário do pedido: no mobile vira "Realizado às hh:mm", igual ao app. */
  createdAt?: Date | string | null
  onBack: () => void
  /** Ajuda pelo WhatsApp (mesma ação do botão "Ajuda" do card). */
  onHelp?: () => void
  /** Desktop: alinha o título à largura maior do layout de 2 colunas do Pix (Figma 68:2898). */
  wide?: boolean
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
    {/* Redesign B desktop (>= 1024px): header global com queijo + título grande do pedido */}
    <DesktopHeaderB />
    <div className="max-lg:hidden">
      {wide ? (
        /* Pix aguardando (Figma 68:2898): "‹ Voltar" em texto, título e situação do pagamento */
        <div className="mx-auto w-full max-w-[1344px] px-8 pt-10 pb-7">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex cursor-pointer items-center gap-1 rounded text-[15px] font-extrabold text-b-red hover:text-b-red-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-b-red"
          >
            <ChevronLeft aria-hidden="true" className="h-4 w-4" />
            Voltar
          </button>
          <h1 className="mt-5 font-b-display text-[52px] leading-[60px] tracking-[-0.5px] text-b-ink">
            {orderNumber ? `Pedido #${orderNumber}` : "Acompanhar pedido"}
          </h1>
          <p className="mt-1 text-[16px] font-semibold text-b-ink-secondary">Aguardando pagamento Pix</p>
        </div>
      ) : (
      <div className={`mx-auto w-full ${wide ? "max-w-[1344px]" : "max-w-[880px]"} px-8 pt-10 pb-6 flex items-center gap-4`}>
        <button
          onClick={onBack}
          className="w-11 h-11 shrink-0 flex items-center justify-center rounded-full bg-white shadow-b-card hover:bg-b-cream-dark active:scale-95 transition-all text-b-ink cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-b-red"
          aria-label="Voltar"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
        <div className="min-w-0">
          <h1 className="font-b-display text-[52px] leading-[60px] tracking-[-0.5px] text-b-ink">
            {orderNumber ? `Pedido #${orderNumber}` : "Acompanhar pedido"}
          </h1>
          {orderNumber && timeStr && (
            <p className="mt-1 text-[15px] font-semibold text-b-ink-secondary">Realizado às {timeStr}</p>
          )}
        </div>
      </div>
      )}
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
      <div className="max-lg:h-1.5 lg:h-1 bg-[#E9DFCC] rounded-full mb-2 mx-[30px] overflow-hidden" aria-hidden="true">
        {/* Trilho preenchido em amarelo */}
        <div
          className="h-full bg-b-red rounded-full transition-all duration-700 ease-out motion-reduce:transition-none"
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
                  <div className="w-3.5 h-3.5 rounded-full bg-b-red text-white flex items-center justify-center">
                    <Check className="w-[9px] h-[9px] stroke-[3]" />
                  </div>
                ) : (
                  <div className="w-2 h-2 rounded-full bg-[#E9DFCC]" />
                )}
              </div>
              <span
                className={`text-[10.5px] text-center leading-tight w-full break-words ${
                  isActive
                    ? "font-extrabold text-b-red"
                    : done
                    ? "font-bold text-b-ink"
                    : "font-semibold text-b-ink-muted"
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
// Usado por /pedidos/[id] (tela inteira) e, no desktop, embutido à direita da lista em /pedidos (`embedded`).
export function OrderDetailView({ orderId, embedded = false }: { orderId: string; embedded?: boolean }) {
  const router = useRouter()
  const isDesktop = useIsDesktop()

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
    if (!embedded && !authLoading && !user) {
      router.push(`/login?returnUrl=/pedidos/${orderId}`)
    }
  }, [user, authLoading, router, orderId, embedded])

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

  const handleConfirmDelivered = async () => {
    if (!order) return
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
    if (embedded) return <div aria-hidden="true" className="h-[560px] rounded-[24px] bg-white shadow-b-card animate-pulse motion-reduce:animate-none" />
    return <PedidoDetalheSkeleton />
  }

  if (embedded && !order) {
    return (
      <div className="rounded-[24px] bg-white p-10 shadow-b-card text-center font-b-body">
        <h2 className="text-xl font-black font-b-display text-b-ink mb-2">
          {loadError ? "Não foi possível carregar o pedido" : "Pedido não encontrado"}
        </h2>
        {loadError && (
          <button
            onClick={() => loadOrder(false)}
            className="mt-4 px-6 py-3 bg-b-red text-white rounded-full shadow-b-card font-extrabold text-sm cursor-pointer"
          >
            Tentar novamente
          </button>
        )}
      </div>
    )
  }

  if (loadError && !order) {
    return (
      <div className="min-h-screen flex flex-col bg-b-cream font-b-body">
        <MinimalHeader onBack={() => router.push("/pedidos")} />
        <main className="flex-1 flex flex-col items-center justify-center p-6 text-center">
          <div className="w-16 h-16 rounded-full bg-[#FDE3E1] text-b-red flex items-center justify-center mb-4">
            <AlertCircle className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-black font-b-display text-b-ink mb-2">Não foi possível carregar o pedido</h2>
          <p className="text-sm text-b-ink-secondary font-semibold mb-6">
            Verifique sua conexão e tente novamente.
          </p>
          <button
            onClick={() => loadOrder(false)}
            className="px-6 py-3 bg-b-red text-white max-lg:rounded-b-pill shadow-b-card font-extrabold text-sm lg:rounded-[24px]"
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
      <div className="min-h-screen flex flex-col bg-b-cream font-b-body">
        <MinimalHeader onBack={() => router.push("/pedidos")} />
        <main className="flex-1 flex flex-col items-center justify-center p-6 text-center">
          <div className="w-16 h-16 rounded-full bg-[#FDE3E1] text-b-red flex items-center justify-center mb-4">
            <Package className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-black font-b-display text-b-ink mb-2">Pedido não encontrado</h2>
          <p className="text-sm text-b-ink-secondary font-semibold mb-6">
            Não foi possível carregar os detalhes deste pedido.
          </p>
          <button
            onClick={() => router.push("/pedidos")}
            className="px-6 py-3 bg-b-red text-white max-lg:rounded-b-pill shadow-b-card font-extrabold text-sm lg:rounded-[24px]"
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
          title: order.deliveryType === "pickup" || order.deliveryType === "retirada" ? "Pronto para retirada" : "Pronto para entrega",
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

  // ─── Redesign B desktop (>= 1024px, Figma 60:385): detalhe em cartão branco à direita da lista ──
  const desktopSteps = ["Pedido confirmado", "Em preparo", isPickup ? "Pronto para retirada" : "Saiu para entrega", "Pedido entregue"]
  const desktopStep = (() => {
    if (isPixAwaiting || isUnderpaidReview || order.status === "awaiting_payment") return -1
    if (order.status === "pending" || order.status === "confirmed") return 0
    // Retirada: "ready" é o passo "Pronto para retirada"; entrega: segue em preparo até sair (como no HEAD)
    if (order.status === "ready") return isPickup ? 2 : 1
    if (order.status === "preparing" || order.status === "preparo") return 1
    if (order.status === "out_for_delivery") return 2
    if (order.status === "delivered") return 4
    return 0
  })()
  const bannerTone =
    order.status === "delivered" ? "bg-b-green" : order.status === "cancelled" ? "bg-b-ink-secondary" : "bg-b-red"
  const addressLine2 = [order.complement, order.neighborhood].filter(Boolean).join(" · ")
  const desktopCard = (
    <div className="rounded-[24px] bg-white p-7 shadow-b-card font-b-body">
      {/* Cabeçalho */}
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="font-b-display text-[34px] leading-10 tracking-[-0.3px] text-b-ink">Pedido #{num}</h2>
          <p className="mt-0.5 text-[13.5px] font-semibold text-b-ink-secondary">
            {[formatOrderListDate(order.createdAt, true), isPickup ? "Retirada" : "Entrega"].filter(Boolean).join(" · ")}
          </p>
        </div>
        <button
          type="button"
          onClick={handleHelp}
          className="inline-flex h-11 shrink-0 cursor-pointer items-center gap-2 rounded-full bg-b-green px-5 text-[13.5px] font-extrabold text-white transition hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-b-green focus-visible:ring-offset-2"
        >
          <MessageCircle aria-hidden="true" className="h-4 w-4" />
          Falar com a loja · WhatsApp
        </button>
      </div>

      {/* Faixa de status */}
      <div className={`mt-5 flex items-center gap-4 rounded-[20px] px-6 py-5 text-white ${bannerTone}`}>
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-b-yellow text-b-red">
          {statusConfig.icon}
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-b-display text-[24px] leading-[30px]">{statusConfig.title}</p>
          {formattedTimeOrEta && <p className="mt-0.5 text-[14px] font-semibold text-white/90">{formattedTimeOrEta}</p>}
        </div>
        {isPixAwaiting && (
          <button
            type="button"
            onClick={() => router.push(`/pedidos/${order.id}`)}
            className="inline-flex h-10 shrink-0 cursor-pointer items-center rounded-full bg-white px-4 text-[13.5px] font-extrabold text-b-red focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            Ver código e pagar Pix
          </button>
        )}
      </div>

      {isUnderpaidReview && (
        <div className="mt-4 flex items-start gap-3 rounded-[16px] bg-[#FFF0C2] p-4">
          <AlertCircle aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-b-cardboard" />
          <div>
            <p className="text-[14.5px] font-black text-b-ink">Pagamento em revisão</p>
            <p className="mt-0.5 text-[13px] font-semibold leading-relaxed text-b-ink-secondary">
              Identificamos uma divergência no valor pago. Nossa equipe já foi notificada e analisará seu pedido em breve.
            </p>
          </div>
        </div>
      )}

      {/* Andamento */}
      {order.status !== "cancelled" && (
        <section className="mt-6">
          <h3 className="font-b-display text-[20px] leading-[26px] text-b-ink">Andamento</h3>
          <ol className="mt-3 grid grid-cols-4" aria-label="Progresso do pedido">
            {desktopSteps.map((label, i) => {
              const done = i < desktopStep
              const current = i === desktopStep
              return (
                <li key={label} aria-current={current ? "step" : undefined} className="relative min-w-0 pr-2">
                  {i < desktopSteps.length - 1 && (
                    <span
                      aria-hidden="true"
                      className={`absolute left-[26px] right-[4px] top-[10px] h-[3px] rounded-full ${done ? "bg-b-yellow" : "bg-b-cream-dark"}`}
                    />
                  )}
                  <span
                    aria-hidden="true"
                    className={`relative flex h-[22px] w-[22px] items-center justify-center rounded-full ${
                      done
                        ? "bg-b-yellow text-b-ink"
                        : current
                        ? "bg-b-red"
                        : "border-2 border-(--b-border) bg-white"
                    }`}
                  >
                    {done ? (
                      <Check className="h-3 w-3 stroke-[3]" />
                    ) : current ? (
                      <span className="h-2 w-2 rounded-full bg-white" />
                    ) : null}
                  </span>
                  <p
                    className={`mt-2.5 text-[13px] font-extrabold ${done || current ? "text-b-ink" : "text-b-ink-muted"}`}
                  >
                    {label}
                    <span className="sr-only">{current ? ", em andamento" : done ? ", concluído" : ", pendente"}</span>
                  </p>
                </li>
              )
            })}
          </ol>
        </section>
      )}

      {/* Saiu para entrega: chegada + confirmação manual */}
      {order.status === "out_for_delivery" && (
        <div className="mt-5 space-y-3">
          {Boolean(order.metadata?.arrived_at) && (
            <div className="flex items-start gap-3 rounded-[16px] bg-[#E3F3E8] p-4">
              <CheckCircle2 aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-b-green" />
              <div>
                <p className="text-[14.5px] font-black text-b-ink">A entregadora chegou no seu portão!</p>
                <p className="mt-0.5 text-[13px] font-semibold leading-relaxed text-b-ink-secondary">
                  Seu pedido está na porta. Após receber, toque em &ldquo;Já recebi meu pedido&rdquo; abaixo.
                </p>
              </div>
            </div>
          )}
          <div className="flex items-center gap-4 rounded-[16px] bg-b-cream p-4">
            <Bike aria-hidden="true" className="h-5 w-5 shrink-0 text-b-red" />
            <p className="min-w-0 flex-1 text-[13px] font-semibold leading-relaxed text-b-ink-secondary">
              O entregador está a caminho do seu endereço com o pedido quentinho. Fique atento ao interfone ou portão.
            </p>
            <button
              type="button"
              onClick={handleConfirmDelivered}
              className="h-11 shrink-0 cursor-pointer rounded-full bg-b-red px-5 text-[14px] font-extrabold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-b-red focus-visible:ring-offset-2"
            >
              Já recebi meu pedido
            </button>
          </div>
        </div>
      )}

      {/* Endereço + pagamento */}
      <div className="mt-6 grid grid-cols-2 gap-4">
        <div className="flex items-start gap-3 rounded-[16px] bg-b-cream px-5 py-4">
          <MapPin aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-b-red" />
          <div className="min-w-0">
            <p className="text-[12px] font-extrabold text-b-ink-secondary">{isPickup ? "Retirada na Loja" : "Endereço de Entrega"}</p>
            {isPickup ? (
              <p className="mt-1 text-[14px] font-extrabold leading-snug text-b-ink">
                Rua Carlos Roberto Crepaldi, 120 - Centro, Iacanga-SP (Portão de ferro preto)
              </p>
            ) : (
              <>
                <p className="mt-1 text-[15px] font-extrabold leading-snug text-b-ink">{order.address || "Endereço informado na compra"}</p>
                {addressLine2 && <p className="mt-0.5 text-[12.5px] font-semibold text-b-ink-secondary">{addressLine2}</p>}
              </>
            )}
          </div>
        </div>
        <div className="flex items-start gap-3 rounded-[16px] bg-b-cream px-5 py-4">
          {isPixMethod || isCardMethod ? (
            <CreditCard aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-b-red" />
          ) : (
            <Banknote aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-b-red" />
          )}
          <div className="min-w-0">
            <p className="text-[12px] font-extrabold text-b-ink-secondary">{paymentBadge.text}</p>
            <p className="mt-1 text-[15px] font-extrabold leading-snug text-b-ink">
              {paymentLabel}
              {order.metadata?.troco ? ` · troco para R$ ${order.metadata.troco}` : ""}
            </p>
          </div>
        </div>
      </div>

      {/* Itens */}
      <section className="mt-6">
        <h3 className="font-b-display text-[20px] leading-[26px] text-b-ink">Itens</h3>
        <ul className="mt-3 space-y-3.5">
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
              const details = [
                typeof item.pastaType === "string" && item.pastaType.trim() ? `Massa: ${item.pastaType}` : "",
                ...adicionais.map((a: any) => {
                  const isObj = Boolean(a && typeof a === "object")
                  const aQty = Number((isObj ? a.quantity : 1) || 1)
                  const aLabel = typeof a === "string" ? a.trim() || "Adicional" : String(a?.name || a?.nome || "Adicional")
                  return `${aQty}x ${aLabel}`
                }),
              ].filter(Boolean)
              return (
                <li key={idx} className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-[14px] font-extrabold text-b-ink">
                      {item.quantity}x {item.name}
                    </p>
                    {details.length > 0 && (
                      <p className="mt-0.5 text-[12.5px] font-semibold text-b-ink-secondary">{details.join(" · ")}</p>
                    )}
                    {item.notes && <p className="mt-0.5 text-[12px] italic text-b-ink-muted">Obs: {item.notes}</p>}
                  </div>
                  <span className="shrink-0 pt-1 text-[14px] font-extrabold text-b-ink">
                    R$ {itemTotal.toFixed(2).replace(".", ",")}
                  </span>
                </li>
              )
            })
          ) : (
            <li className="text-[12.5px] italic text-b-ink-muted">Itens indisponíveis</li>
          )}
        </ul>

        {order.notes && (
          <div className="mt-4 rounded-[14px] bg-b-cream px-4 py-3">
            <p className="text-[12.5px] font-extrabold text-b-ink">Observações do pedido:</p>
            <p className="mt-0.5 text-[13px] font-semibold leading-relaxed text-b-ink-secondary">{order.notes}</p>
          </div>
        )}

        {order.couponCode && (
          <div className="mt-3 flex items-center justify-between rounded-[14px] bg-[#E3F3E8] px-4 py-3 text-[12.5px] text-b-green">
            <span className="flex items-center gap-2 font-extrabold uppercase">
              <Ticket aria-hidden="true" className="h-4 w-4" />
              Cupom: {order.couponCode}
            </span>
            {(order.discountAmount ?? 0) > 0 && (
              <span className="font-extrabold">- R$ {(order.discountAmount ?? 0).toFixed(2).replace(".", ",")}</span>
            )}
          </div>
        )}
      </section>

      {/* Resumo de valores */}
      <section className="mt-6 border-t border-(--b-border) pt-6">
        <h3 className="font-b-display text-[20px] leading-[26px] text-b-ink">Resumo de Valores</h3>
        <div className="mt-3 space-y-2 text-[14px] font-semibold text-b-ink-secondary">
          <div className="flex justify-between">
            <span>Subtotal dos itens</span>
            <span className="font-extrabold text-b-ink">R$ {subtotalValue.toFixed(2).replace(".", ",")}</span>
          </div>
          <div className="flex justify-between">
            <span>Taxa de entrega{isPickup ? " (Retirada)" : ""}</span>
            <span className={freteText === "Grátis" ? "font-extrabold text-b-green" : "font-extrabold text-b-ink"}>{freteText}</span>
          </div>
          <div className="flex items-center justify-between pt-1">
            <span className="text-[16px] font-black text-b-ink">Total</span>
            <span className="text-[22px] font-black text-b-ink">R$ {Number(order.total || 0).toFixed(2).replace(".", ",")}</span>
          </div>
        </div>
      </section>

      {/* Ações */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={handleHelp}
          className="cursor-pointer text-[14px] font-extrabold text-b-red underline underline-offset-2 hover:text-b-red-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-b-red rounded"
        >
          Ajuda com o pedido
        </button>
        <div className="flex flex-wrap items-center gap-2.5">
          {order.status === "delivered" && !isEvaluated && (
            <button
              type="button"
              onClick={() => setFeedbackModalVisible(true)}
              className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full bg-[#FFF0C2] px-5 text-[14px] font-extrabold text-b-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-b-red"
            >
              <Star aria-hidden="true" className="h-4 w-4 fill-b-yellow text-b-cardboard" />
              Avaliar este pedido
            </button>
          )}
          {isFinalStatus && (
            <button
              type="button"
              onClick={handleReorder}
              className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full bg-b-red px-5 text-[14px] font-extrabold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-b-red focus-visible:ring-offset-2"
            >
              <RotateCcw aria-hidden="true" className="h-4 w-4" />
              Pedir novamente
            </button>
          )}
          {isCancellable && (
            <button
              type="button"
              onClick={() => setCancelDialogOpen(true)}
              disabled={cancelling}
              className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full border-2 border-b-red bg-white px-5 text-[14px] font-extrabold text-b-red disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-b-red focus-visible:ring-offset-2"
            >
              {cancelling ? (
                <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
              ) : (
                <XCircle aria-hidden="true" className="h-4 w-4" />
              )}
              Cancelar pedido
            </button>
          )}
        </div>
      </div>
    </div>
  )

  const mobileHeader = (
      <MinimalHeader
        orderNumber={num}
        createdAt={order.createdAt}
        onBack={() => router.push("/pedidos")}
        onHelp={handleHelp}
        wide={isPixAwaiting}
      />
  )

  const mainContent = (
      <main className="flex-1 pb-28 lg:pb-12">
        {/* Desktop com Pix aguardando (Figma 68:2898): 2 colunas, conteúdo à esquerda e "Como pagar com Pix" à direita */}
        <div
          className={`container mx-auto px-4 max-w-2xl max-lg:pt-2 max-lg:pb-5 lg:px-8 lg:pt-0 lg:pb-10 ${
            isPixAwaiting
              ? "lg:max-w-[1344px] lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)] lg:items-start lg:gap-7"
              : "lg:max-w-[880px]"
          }`}
        >
        <div className="min-w-0 space-y-4 max-lg:space-y-3.5">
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
            <div className="bg-[#FFF0C2] border border-b-yellow rounded-[20px] p-5 max-lg:p-4 shadow-xs">
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-full bg-white text-b-cardboard flex items-center justify-center shrink-0">
                  <AlertCircle className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-[15px] font-black text-b-ink">
                    Pagamento em revisão
                  </h3>
                  <p className="text-[13px] font-semibold text-b-ink-secondary mt-0.5 leading-relaxed">
                    Identificamos uma divergência no valor pago. Nossa equipe já foi notificada e analisará seu pedido em breve.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* 2. Card de Status Visual Estilo App Mobile */}
          <div className="bg-white rounded-[20px] p-5 max-lg:p-4 lg:p-6 shadow-b-card border border-(--b-border)">
            <div className="flex items-center gap-4">
              <div
                className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${
                  order.status === "delivered"
                    ? "bg-[#E3F3E8] text-b-green"
                    : order.status === "cancelled"
                    ? "bg-b-cream-dark text-b-ink-secondary"
                    : "bg-[#FFE7A1] text-b-red"
                }`}
              >
                {statusConfig.icon}
              </div>
              <div className="flex-1 min-w-0">
                <h2 className="font-b-display text-[19px] leading-6 font-black text-b-ink">
                  {statusConfig.title}
                </h2>
                {formattedTimeOrEta && (
                  <p className="text-[12.5px] font-bold text-b-ink-secondary mt-0.5">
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
                <div className="bg-[#E3F3E8] border border-b-green/25 rounded-[20px] p-4 lg:p-5 shadow-xs flex items-start gap-3">
                  <div className="w-10 h-10 rounded-full bg-b-green text-white flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-[15px] font-black text-b-ink">
                      A entregadora chegou no seu portão!
                    </h3>
                    <p className="text-[13px] font-semibold text-b-ink-secondary mt-0.5 leading-relaxed">
                      Seu pedido está na porta. Após receber, toque em &ldquo;Já recebi meu pedido&rdquo; abaixo.
                    </p>
                  </div>
                </div>
              )}

              <div className="bg-white border border-(--b-border) rounded-[20px] p-5 max-lg:p-4 shadow-b-card space-y-3.5">
                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-full bg-b-red text-white flex items-center justify-center shrink-0">
                    <Bike className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-[15px] font-black text-b-ink">
                      A Batata Top saiu para entrega!
                    </h3>
                    <p className="text-[13px] font-semibold text-b-ink-secondary mt-0.5 leading-relaxed">
                      O entregador está a caminho do seu endereço com o pedido quentinho. Fique atento ao interfone ou portão.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleConfirmDelivered}
                  className="w-full py-3 px-4 max-lg:min-h-12 max-lg:rounded-b-pill bg-b-red text-[14.5px] text-white font-extrabold shadow-sm transition-all active:scale-[0.99] cursor-pointer leading-[calc(1/0.75)] lg:rounded-[24px]"
                >
                  Já recebi meu pedido
                </button>
              </div>
            </div>
          )}

          {/* 4. Card: Itens do Pedido */}
          <div className="bg-white rounded-[20px] shadow-b-card border border-(--b-border) overflow-hidden">
            <div className="px-5 max-lg:px-4 py-4 max-lg:pb-3 border-b border-(--b-border) flex items-center justify-between">
              <h3 className="font-b-display text-[17px] leading-[22px] text-b-ink font-black flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-b-red" />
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
                      className="flex items-start justify-between gap-3 text-[13.5px] pb-3 border-b border-(--b-border) last:border-0 last:pb-0"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="max-lg:w-[22px] max-lg:h-[22px] lg:w-5 lg:h-5 rounded-[8px] bg-b-cream-dark text-b-ink text-xs font-black flex items-center justify-center shrink-0">
                            {item.quantity}
                          </span>
                          <span className="font-extrabold text-b-ink truncate">
                            {item.name}
                          </span>
                        </div>

                        {typeof item.pastaType === "string" && item.pastaType.trim().length > 0 && (
                          <span className="text-[10px] font-bold text-b-ink bg-[#FFF0C2] px-2 py-0.5 rounded-md inline-block mt-1 ml-7">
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
                                <p key={aIdx} className="text-xs font-semibold text-b-ink-secondary flex items-center justify-between">
                                  <span>+ {aQty}x {aLabel}</span>
                                  {aPrice > 0 && (
                                    <span className="text-b-green font-bold ml-2">
                                      + R$ {(aPrice * aQty).toFixed(2).replace(".", ",")}
                                    </span>
                                  )}
                                </p>
                              )
                            })}
                          </div>
                        )}

                        {item.notes && (
                          <p className="text-[11.5px] text-b-ink-muted italic pl-7 mt-0.5">
                            Obs: {item.notes}
                          </p>
                        )}
                      </div>

                      <span className="font-extrabold text-b-ink shrink-0 text-right">
                        R$ {itemTotal.toFixed(2).replace(".", ",")}
                      </span>
                    </div>
                  )
                })
              ) : (
                <p className="text-[12.5px] text-b-ink-muted italic">Itens indisponíveis</p>
              )}

              {/* Observação geral do pedido */}
              {order.notes && (
                <div className="p-3 rounded-[14px] bg-b-cream border border-(--b-border) text-xs space-y-0.5">
                  <p className="font-extrabold text-b-ink text-[11px] uppercase tracking-wider">
                    Observações do pedido
                  </p>
                  <p className="text-b-ink-secondary font-semibold leading-relaxed">{order.notes}</p>
                </div>
              )}

              {/* Cupom de desconto aplicado */}
              {order.couponCode && (
                <div className="flex items-center justify-between p-3 rounded-[14px] bg-[#E3F3E8] border border-transparent text-b-green text-xs">
                  <div className="flex items-center gap-2">
                    <Ticket className="w-4 h-4 text-b-green" />
                    <span className="font-extrabold uppercase">
                      Cupom: {order.couponCode}
                    </span>
                  </div>
                  {(order.discountAmount ?? 0) > 0 && (
                    <span className="font-extrabold text-b-green">
                      - R$ {(order.discountAmount ?? 0).toFixed(2).replace(".", ",")}
                    </span>
                  )}
                </div>
              )}

              {/* Resumo financeiro */}
              <div className="pt-3 border-t border-(--b-border) space-y-2 text-[13px]">
                <div className="flex justify-between text-b-ink-secondary font-semibold">
                  <span>Subtotal</span>
                  <span>R$ {subtotalValue.toFixed(2).replace(".", ",")}</span>
                </div>
                <div className="flex justify-between text-b-ink-secondary font-semibold">
                  <span>Entrega ({isPickup ? "Retirada" : "Delivery"})</span>
                  <span>{freteText}</span>
                </div>
                <div className="flex justify-between items-center text-sm font-black text-b-ink pt-1 border-t border-(--b-border)">
                  <span>Total</span>
                  <span className="text-lg font-black text-b-red">
                    R$ {Number(order.total || 0).toFixed(2).replace(".", ",")}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 5. Cards de Entrega e Pagamento */}
          <div className="grid sm:grid-cols-2 gap-3.5">
            {/* Endereço */}
            <div className="bg-white rounded-[20px] p-5 max-lg:p-4 shadow-b-card border border-(--b-border) space-y-1.5">
              <h3 className="font-b-display text-[17px] leading-[22px] text-b-ink font-black flex items-center gap-2">
                <MapPin className="w-4 h-4 text-b-red" />
                {isPickup ? "Retirada na Loja" : "Endereço de Entrega"}
              </h3>
              {isPickup ? (
                <p className="text-[13px] font-semibold text-b-ink-secondary leading-relaxed">
                  Rua Carlos Roberto Crepaldi, 120 - Centro, Iacanga-SP (Portão de ferro preto)
                </p>
              ) : (
                <div className="space-y-0.5 text-[13px] font-semibold text-b-ink-secondary leading-relaxed">
                  <p>{order.address || "Endereço informado na compra"}</p>
                  {order.complement && <p>Complemento: {order.complement}</p>}
                  {order.neighborhood && <p>Bairro: {order.neighborhood}</p>}
                </div>
              )}
            </div>

            {/* Pagamento */}
            <div className="bg-white rounded-[20px] p-5 max-lg:p-4 shadow-b-card border border-(--b-border) space-y-1.5">
              <h3 className="font-b-display text-[17px] leading-[22px] text-b-ink font-black flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-b-red" />
                Forma de Pagamento
              </h3>
              <p className="text-[13px] font-semibold text-b-ink-secondary">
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
                className="w-full h-12 max-lg:rounded-b-pill bg-[#FFF0C2] text-b-ink text-[14.5px] border border-transparent active:scale-98 font-extrabold transition-all flex items-center justify-center gap-2 shadow-xs lg:rounded-[24px]"
              >
                <Star className="w-4 h-4 text-b-cardboard fill-b-yellow" />
                <span>Avaliar este pedido</span>
              </button>
            )}

            {/* Pedir Novamente */}
            {isFinalStatus && (
              <button
                type="button"
                onClick={handleReorder}
                className="w-full h-12 max-lg:rounded-b-pill bg-b-ink text-b-yellow text-[14.5px] shadow-b-card active:scale-98 font-extrabold transition-all flex items-center justify-center gap-2 lg:rounded-[24px]"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Pedir novamente</span>
              </button>
            )}

            {/* Preciso de Ajuda (WhatsApp) */}
            <button
              type="button"
              onClick={handleHelp}
              className="w-full h-12 max-lg:rounded-b-pill bg-white border-[1.5px] border-(--b-border) active:scale-98 text-[14.5px] text-b-ink-secondary font-extrabold transition-all flex items-center justify-center gap-2 lg:rounded-[24px]"
            >
              <MessageSquare className="w-4 h-4 text-b-green" />
              <span>Preciso de ajuda com este pedido</span>
            </button>

            {/* Cancelar Pedido (se ainda pendente) */}
            {isCancellable && (
              <button
                type="button"
                onClick={() => setCancelDialogOpen(true)}
                disabled={cancelling}
                className="w-full h-11 max-lg:rounded-b-pill bg-white border-[1.5px] border-b-red/40 text-b-red active:scale-98 text-[13.5px] font-extrabold transition-all flex items-center justify-center gap-1.5 lg:rounded-[24px]"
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
        {isPixAwaiting && <PixHowToPayCard total={order.total} className="max-lg:hidden lg:sticky lg:top-6" />}
        </div>
      </main>
  )

  const dialogs = (
    <>
      {/* Modal de confirmação de cancelamento */}
      <AlertDialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <AlertDialogContent className="rounded-[20px] font-b-body border-(--b-border) bg-white max-w-sm">
          <AlertDialogHeader className="items-center text-center sm:text-center">
            <div className="w-12 h-12 rounded-full bg-[#FDE3E1] text-b-red flex items-center justify-center mb-1">
              <AlertCircle className="w-6 h-6" />
            </div>
            <AlertDialogTitle className="font-b-display text-lg font-black text-b-ink">
              Cancelar pedido
            </AlertDialogTitle>
            <AlertDialogDescription className="text-[13px] font-semibold text-b-ink-secondary leading-relaxed">
              Tem certeza que deseja cancelar o pedido{" "}
              <span className="font-extrabold text-[#1F1B16]">#{num}</span>? Essa ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="sm:justify-center gap-2">
            <AlertDialogCancel className="max-lg:min-h-11 max-lg:rounded-b-pill border-[1.5px] border-(--b-border) text-b-ink-secondary font-extrabold text-xs lg:rounded-[24px]">
              Voltar
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmCancelOrder}
              disabled={cancelling}
              className="max-lg:min-h-11 max-lg:rounded-b-pill bg-b-red font-extrabold text-white text-xs lg:rounded-[24px]"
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
    </>
  )

  // /pedidos no desktop: só o cartão de detalhe (a página já desenha header, lista e rodapé).
  if (embedded) {
    return (
      <>
        {desktopCard}
        {dialogs}
      </>
    )
  }

  // Pix aguardando (Figma 68:2898): mesmo layout em 2 colunas de antes, sem a lista.
  if (isPixAwaiting) {
    return (
      <div className="min-h-screen flex flex-col bg-b-cream font-b-body">
        {mobileHeader}
        {mainContent}
        <Footer />
        <OrderSummary />
        {dialogs}
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col bg-b-cream font-b-body">
      {/* < 1024px: layout mobile intacto */}
      {isDesktop !== true && (
        <div className="contents lg:hidden">
          {mobileHeader}
          {mainContent}
        </div>
      )}
      {/* >= 1024px (Figma 60:385): lista de pedidos + detalhe lado a lado */}
      {isDesktop !== false && (
        <div className="max-lg:hidden flex-1">
          <DesktopHeaderB />
          <PedidosDesktopAuto selectedId={order.id} detail={desktopCard} />
        </div>
      )}
      <Footer />
      <OrderSummary />
      {dialogs}
    </div>
  )
}
