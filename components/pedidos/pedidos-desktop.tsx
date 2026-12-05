"use client"

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import { ChevronRight, Star } from "lucide-react"
import { useAuth } from "@/lib/auth-context"
import { useCart } from "@/lib/cart-context"
import { secureRandomHex } from "@/lib/secure-random"
import { ordersManager, type Order } from "@/lib/orders-manager"
import { getSupabaseBrowserClient } from "@/lib/supabase/client"
import { isOrderAwaitingPix, isOrderUnderpaidReview } from "@/lib/order-status-helpers"
import { FeedbackModal } from "@/components/feedback-modal"

/*
 * Redesign B desktop (>= 1024px, Figma 60:385): lista de pedidos à esquerda + detalhe à direita.
 * Usado por /pedidos e /pedidos/[id]. Abaixo de 1024px nada daqui é montado (layout mobile intacto).
 */

const DESKTOP_QUERY = "(min-width: 1024px)"

/** null = ainda não medido (SSR/hidratação); depois true/false conforme o breakpoint `lg`. */
export function useIsDesktop(): boolean | null {
  const [isDesktop, setIsDesktop] = useState<boolean | null>(null)
  useEffect(() => {
    const mq = window.matchMedia(DESKTOP_QUERY)
    const update = () => setIsDesktop(mq.matches)
    update()
    mq.addEventListener("change", update)
    return () => mq.removeEventListener("change", update)
  }, [])
  return isDesktop
}

export const ACTIVE_ORDER_STATUSES = [
  "awaiting_payment",
  "pending",
  "confirmed",
  "preparing",
  "preparo",
  "ready",
  "out_for_delivery",
]

export function isActiveOrder(order: Order): boolean {
  return ACTIVE_ORDER_STATUSES.includes(order.status)
}

export function getOrderNumber(order: Order): string {
  return String(order.orderNumber || String(order.id || "").slice(-4).toUpperCase())
}

/** "Hoje, 19:40" ou "28/11" (mesmo formato do Figma). */
export function formatOrderListDate(createdAt?: Date | string | null, withTime = false): string {
  if (!createdAt) return ""
  const d = new Date(createdAt)
  if (Number.isNaN(d.getTime())) return ""
  const opts = { timeZone: "America/Sao_Paulo" } as const
  const time = d.toLocaleTimeString("pt-BR", { ...opts, hour: "2-digit", minute: "2-digit" })
  const dayKey = (x: Date) => x.toLocaleDateString("pt-BR", opts)
  if (dayKey(d) === dayKey(new Date())) return `Hoje, ${time}`
  const date = d.toLocaleDateString("pt-BR", { ...opts, day: "2-digit", month: "2-digit" })
  return withTime ? `${date}, ${time}` : date
}

function getAdicionalLabel(a: any): string {
  return typeof a === "string"
    ? a.trim()
    : typeof a?.name === "string"
    ? a.name.trim()
    : typeof a?.nome === "string"
    ? a.nome.trim()
    : ""
}

function itemsSummary(order: Order): string {
  const items = Array.isArray(order.items) ? order.items : []
  return items
    .filter((item: any) => item && typeof item === "object")
    .map((item: any) => `${Number(item.quantity) || 1}x ${item.name || item.product_name || "Item"}`)
    .join(" · ")
}

function money(value: unknown): string {
  return `R$ ${Number(value || 0).toFixed(2).replace(".", ",")}`
}

type ListStatus = { title: string; subtitle?: string; dot: string }

function getListStatus(order: Order): ListStatus {
  const underpaid =
    isOrderUnderpaidReview(order) &&
    !Boolean(order.metadata?.paid_at) &&
    !["cancelled", "preparing", "preparo", "ready", "out_for_delivery", "delivered"].includes(order.status)
  if (underpaid) return { title: "Pagamento em revisão", subtitle: "Em análise pela loja", dot: "bg-b-red" }
  if (isOrderAwaitingPix(order)) return { title: "Aguardando pagamento Pix", subtitle: "Toque para pagar", dot: "bg-b-red" }

  const eta = Number(order.metadata?.eta_minutes)
  let etaText: string | undefined
  if (eta > 0 && !["delivered", "cancelled"].includes(order.status)) {
    const base = order.createdAt ? new Date(order.createdAt).getTime() : Date.now()
    const etaDate = new Date((Number.isFinite(base) ? base : Date.now()) + eta * 60 * 1000)
    etaText = `Previsão de entrega às ${etaDate.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`
  }

  switch (order.status) {
    case "pending":
    case "confirmed":
      return { title: "Pedido recebido", subtitle: etaText ?? "Aguardando preparo", dot: "bg-b-yellow" }
    case "preparing":
    case "preparo":
      return { title: "Seu pedido está sendo preparado", subtitle: etaText, dot: "bg-b-yellow" }
    case "ready":
      return { title: "Pedido pronto!", subtitle: etaText, dot: "bg-b-yellow" }
    case "out_for_delivery":
      return { title: "A Batata Top saiu para entrega!", subtitle: etaText, dot: "bg-b-yellow" }
    case "delivered":
      return { title: "Pedido entregue", dot: "bg-b-green" }
    case "cancelled":
      return { title: "Pedido cancelado", dot: "bg-b-ink-muted" }
    default:
      return { title: "Pedido confirmado", subtitle: etaText, dot: "bg-b-yellow" }
  }
}

/** Mesma lógica de "Pedir novamente" da lista de /pedidos. */
function useReorder() {
  const router = useRouter()
  const { addItem, clearCart } = useCart()
  return useCallback(
    (order: Order) => {
      if (!order.items || order.items.length === 0) {
        router.push("/cardapio")
        return
      }
      clearCart()
      order.items.forEach((item: any) => {
        if (!item || typeof item !== "object") return
        const rawNotes = item.notes ?? item.observacoes
        const observacoes = typeof rawNotes === "string" ? rawNotes.trim() || undefined : undefined
        const adicionais = Array.isArray(item.adicionais)
          ? item.adicionais
              .filter((a: any) => a != null)
              .map((a: any, aIdx: number) => {
                const isObj = typeof a === "object"
                const label = getAdicionalLabel(a) || "Adicional"
                return {
                  id: String((isObj ? a.id : undefined) || label || `adic-${aIdx}`),
                  name: label,
                  price: Number((isObj ? a.price ?? a.preco : 0) || 0),
                  quantity: Number((isObj ? a.quantity : 1) || 1),
                }
              })
          : []
        addItem({
          id: String(item.product_id || item.id || `reorder-${Date.now()}-${secureRandomHex(6)}`),
          name: item.name || item.product_name,
          price: Number(item.price || item.product_price || 0),
          image: item.image || item.image_url || "/brand/logo.png",
          quantity: Number(item.quantity) || 1,
          category: item.category || "batata",
          pastaType: item.pastaType || undefined,
          observacoes,
          adicionais,
        })
      })
      router.push("/checkout")
    },
    [router, addItem, clearCart]
  )
}

// ─── Cartão da lista (coluna esquerda) ────────────────────────────────────────
function OrderListCard({
  order,
  selected,
  feedbackRating,
  onSelect,
  onOpenFeedback,
  onReorder,
}: {
  order: Order
  selected: boolean
  feedbackRating?: number
  onSelect: (order: Order) => void
  onOpenFeedback: (order: Order, star: number) => void
  onReorder: (order: Order) => void
}) {
  const status = getListStatus(order)
  const awaitingPix = isOrderAwaitingPix(order)
  const isDelivered = order.status === "delivered"
  const isCancelled = order.status === "cancelled"
  const active = isActiveOrder(order)
  const summary = itemsSummary(order)
  const date = formatOrderListDate(order.createdAt)

  return (
    <div
      role="link"
      tabIndex={0}
      aria-current={selected ? "page" : undefined}
      onClick={() => onSelect(order)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault()
          onSelect(order)
        }
      }}
      className={`cursor-pointer select-none rounded-[20px] bg-white px-[18px] py-[18px] shadow-b-card transition-shadow hover:shadow-b-navbar focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-b-red ${
        selected ? "border-[3px] border-b-yellow px-[15px] py-[15px]" : ""
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-[12.5px] font-semibold text-b-ink-secondary">
          Pedido #{getOrderNumber(order)}
          {date ? ` · ${date}` : ""}
        </p>
        <p className="shrink-0 text-[14.5px] font-black text-b-ink">{money(order.total)}</p>
      </div>

      <div className="mt-2 flex items-center gap-2">
        <span aria-hidden="true" className={`h-2.5 w-2.5 shrink-0 rounded-full ${status.dot}`} />
        <h3 className="min-w-0 font-b-display text-[18px] leading-6 text-b-ink">{status.title}</h3>
      </div>
      {status.subtitle && <p className="mt-1 text-[13px] font-semibold text-b-ink-secondary">{status.subtitle}</p>}
      {summary && (
        <p className="mt-2 line-clamp-2 text-[12.5px] leading-[18px] font-semibold text-b-ink-secondary">{summary}</p>
      )}

      {active && (
        <span
          className={`mt-3 inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-[13px] font-extrabold ${
            selected ? "bg-b-red text-white" : "bg-b-cream text-b-red"
          }`}
        >
          {awaitingPix && !selected ? "Ver código e pagar Pix" : "Acompanhar detalhes do pedido"}
          <ChevronRight aria-hidden="true" className="h-4 w-4" />
        </span>
      )}

      {(isDelivered || isCancelled) && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            onReorder(order)
          }}
          className="mt-3 inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-b-cream px-4 text-[13px] font-extrabold text-b-red transition-colors hover:bg-b-cream-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-b-red"
        >
          Pedir novamente
          <ChevronRight aria-hidden="true" className="h-4 w-4" />
        </button>
      )}

      {isDelivered && (
        <div className="mt-3 flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
          {feedbackRating ? (
            <>
              <span className="flex items-center gap-0.5" aria-hidden="true">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star
                    key={s}
                    className={`h-4 w-4 ${s <= feedbackRating ? "fill-b-yellow text-b-yellow" : "text-b-border"}`}
                  />
                ))}
              </span>
              <span className="text-[12.5px] font-extrabold text-b-ink">Avaliação enviada</span>
            </>
          ) : (
            <>
              <span className="flex items-center">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => onOpenFeedback(order, star)}
                    aria-label={`Avaliar ${star} estrelas`}
                    className="cursor-pointer p-0.5 transition-transform hover:scale-125 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-b-red rounded"
                  >
                    <Star className="h-4 w-4 fill-b-yellow text-b-yellow" />
                  </button>
                ))}
              </span>
              <span className="text-[12.5px] font-extrabold text-b-ink">Avalie seu pedido</span>
            </>
          )}
        </div>
      )}
    </div>
  )
}

// ─── Layout desktop: título + abas + lista + detalhe ─────────────────────────
export function PedidosDesktopView({
  orders,
  feedbackMap,
  selectedId,
  detail,
  onFeedbackSaved,
}: {
  orders: Order[]
  feedbackMap: Record<string, number>
  selectedId: string | null
  detail: ReactNode
  onFeedbackSaved?: () => void
}) {
  const router = useRouter()
  const reorder = useReorder()
  const activeOrders = useMemo(() => orders.filter(isActiveOrder), [orders])
  const historyOrders = useMemo(() => orders.filter((o) => ["delivered", "cancelled"].includes(o.status)), [orders])

  const selectedOrder = orders.find((o) => o.id === selectedId)
  const defaultTab: "active" | "history" =
    selectedOrder ? (isActiveOrder(selectedOrder) ? "active" : "history") : activeOrders.length > 0 ? "active" : "history"
  const [tab, setTab] = useState<"active" | "history">(defaultTab)
  const syncKey = `${selectedId}|${orders.length > 0}`
  const lastSyncRef = useRef(syncKey)
  useEffect(() => {
    // Ao trocar o pedido aberto (ou quando a lista chega), segue a aba do pedido selecionado.
    if (lastSyncRef.current !== syncKey) {
      lastSyncRef.current = syncKey
      setTab(defaultTab)
    }
  }, [syncKey, defaultTab])

  const [feedbackOrder, setFeedbackOrder] = useState<Order | null>(null)
  const [feedbackRating, setFeedbackRating] = useState(5)

  const list = tab === "active" ? activeOrders : historyOrders

  const tabClass = (on: boolean) =>
    `h-10 cursor-pointer rounded-full px-5 text-[14px] font-extrabold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-b-red disabled:cursor-not-allowed disabled:opacity-50 ${
      on ? "bg-b-red text-white" : "text-b-ink-secondary hover:text-b-ink"
    }`

  return (
    <div className="mx-auto w-full max-w-[1344px] px-8 pt-10 pb-16">
      <div className="flex items-center justify-between gap-6">
        <h1 className="font-b-display text-[52px] leading-[60px] tracking-[-0.5px] text-b-ink">Pedidos</h1>
        <div role="tablist" aria-label="Filtrar pedidos" className="flex items-center gap-1 rounded-full border border-(--b-border) bg-white p-1">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "active"}
            disabled={activeOrders.length === 0}
            onClick={() => setTab("active")}
            className={tabClass(tab === "active")}
          >
            Em andamento
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "history"}
            disabled={historyOrders.length === 0}
            onClick={() => setTab("history")}
            className={tabClass(tab === "history")}
          >
            Histórico
          </button>
        </div>
      </div>

      <div className="mt-7 grid grid-cols-[360px_minmax(0,1fr)] items-start gap-7 xl:grid-cols-[440px_minmax(0,1fr)]">
        <div className="space-y-4" role="tabpanel">
          {list.map((order) => (
            <OrderListCard
              key={order.id}
              order={order}
              selected={order.id === selectedId}
              feedbackRating={feedbackMap[order.id]}
              onSelect={(o) => router.push(`/pedidos/${o.id}`)}
              onOpenFeedback={(o, star) => {
                setFeedbackRating(star)
                setFeedbackOrder(o)
              }}
              onReorder={reorder}
            />
          ))}
        </div>
        <div className="min-w-0">{detail}</div>
      </div>

      {feedbackOrder && (
        <FeedbackModal
          orderId={feedbackOrder.id}
          orderNumber={getOrderNumber(feedbackOrder)}
          initialRating={feedbackRating}
          onClose={() => setFeedbackOrder(null)}
          onSuccess={() => onFeedbackSaved?.()}
        />
      )}
    </div>
  )
}

// ─── Mesma busca da lista de /pedidos (realtime + polling 30s), para /pedidos/[id] ──
function useUserOrders(uid: string | undefined) {
  const [orders, setOrders] = useState<Order[]>([])
  const [feedbackMap, setFeedbackMap] = useState<Record<string, number>>({})

  const fetchFeedbacks = useCallback(async (userId: string) => {
    try {
      const supabase = getSupabaseBrowserClient()
      const { data } = await supabase.from("feedbacks").select("order_id, rating").eq("user_id", userId)
      const map: Record<string, number> = {}
      data?.forEach((fb: any) => {
        if (fb.order_id && fb.rating != null) map[fb.order_id] = Number(fb.rating)
      })
      setFeedbackMap(map)
    } catch (err) {
      console.warn("Erro ao carregar avaliações:", err)
    }
  }, [])

  const fetchOrders = useCallback(
    async (userId: string) => {
      try {
        setOrders(await ordersManager.getUserOrders(userId))
        await fetchFeedbacks(userId)
      } catch (err) {
        console.error("Erro ao carregar pedidos:", err)
      }
    },
    [fetchFeedbacks]
  )

  useEffect(() => {
    if (!uid) return
    fetchOrders(uid)
    let supabase: ReturnType<typeof getSupabaseBrowserClient> | null = null
    let channel: ReturnType<ReturnType<typeof getSupabaseBrowserClient>["channel"]> | null = null
    try {
      supabase = getSupabaseBrowserClient()
      channel = supabase
        .channel(`orders-list-side-${uid}-${Date.now()}`)
        .on("postgres_changes", { event: "*", schema: "public", table: "orders", filter: `user_id=eq.${uid}` }, () =>
          fetchOrders(uid)
        )
        .subscribe()
    } catch (err) {
      console.warn("Erro ao iniciar assinatura realtime de pedidos:", err)
    }
    const poll = setInterval(() => fetchOrders(uid), 30000)
    return () => {
      if (supabase && channel) {
        try {
          supabase.removeChannel(channel)
        } catch {}
      }
      clearInterval(poll)
    }
  }, [uid, fetchOrders])

  return { orders, feedbackMap, refreshFeedbacks: () => uid && fetchFeedbacks(uid) }
}

/** /pedidos/[id] no desktop: busca a lista do usuário e mostra o detalhe recebido à direita. */
export function PedidosDesktopAuto({ selectedId, detail }: { selectedId: string; detail: ReactNode }) {
  const { user } = useAuth()
  const { orders, feedbackMap, refreshFeedbacks } = useUserOrders(user?.id)
  return (
    <PedidosDesktopView
      orders={orders}
      feedbackMap={feedbackMap}
      selectedId={selectedId}
      detail={detail}
      onFeedbackSaved={() => {
        refreshFeedbacks()
      }}
    />
  )
}
