"use client"

import { useEffect, useState, useCallback, useRef, useMemo } from "react"
import { useRouter } from "next/navigation"
import { Footer } from "@/components/footer"
import { OrderSummary } from "@/components/order-summary"
import { useAuth } from "@/lib/auth-context"
import { useCart } from "@/lib/cart-context"
import { secureRandomHex } from "@/lib/secure-random"
import { ordersManager, type Order } from "@/lib/orders-manager"
import { getSupabaseBrowserClient } from "@/lib/supabase/client"
import { isOrderAwaitingPix, isOrderUnderpaidReview } from "@/lib/order-status-helpers"
import { FeedbackModal } from "@/components/feedback-modal"
import { ScrollReveal } from "@/components/ui/scroll-reveal"
import { PedidosSkeleton } from "@/components/skeletons/pedidos-skeleton"
import { BAccountHeader } from "@/components/b-account-header"
import { DesktopHeaderB } from "@/components/desktop-b-chrome"
import { PedidosDesktopView, useIsDesktop } from "@/components/pedidos/pedidos-desktop"
import { OrderDetailView } from "@/components/pedidos/order-detail-view"
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Bike,
  CheckCircle2,
  XCircle,
  Star,
  MessageSquare,
  RotateCcw,
  AlertCircle,
  ShoppingBag,
  User,
} from "lucide-react"

// ─── Helper seguro para label de adicional ────────────────────────────────────
function getAdicionalLabel(a: any): string {
  return typeof a === "string"
    ? a.trim()
    : typeof a?.name === "string"
    ? a.name.trim()
    : typeof a?.nome === "string"
    ? a.nome.trim()
    : ""
}

// ─── Título do grupo de data do histórico (mesmo formato do app) ──────────────
function formatOrderDateGroup(date?: Date | string | null): string {
  if (!date) return ""
  const d = new Date(date)
  if (Number.isNaN(d.getTime())) return ""
  const opts = { timeZone: "America/Sao_Paulo" } as const
  const weekday = d.toLocaleDateString("pt-BR", { ...opts, weekday: "short" })
  const capitalizedWeekday = weekday.charAt(0).toUpperCase() + weekday.slice(1)
  const day = d.toLocaleDateString("pt-BR", { ...opts, day: "numeric" })
  const month = d.toLocaleDateString("pt-BR", { ...opts, month: "long" })
  const year = d.toLocaleDateString("pt-BR", { ...opts, year: "numeric" })
  return `${capitalizedWeekday}, ${day} de ${month} de ${year}`
}

// ─── Header Minimalista Padrão (Estilo iFood) ─────────────────────────────────
function MinimalHeader({ title = "Pedidos" }: { title?: string }) {
  const router = useRouter()
  return (
    <>
    {/* Redesign B (< 1024px): topo vermelho com queijo (port de Batatop-app/components/orders/OrderHeaderB.js) */}
    <BAccountHeader title={title} onBack={() => router.push("/cardapio")} />
    {/* Redesign B desktop (>= 1024px): header global com queijo + título grande da página */}
    <DesktopHeaderB />
    <div className="max-lg:hidden">
      <div className="mx-auto w-full max-w-[880px] px-8 pt-10 pb-6 flex items-center gap-4">
        <button
          onClick={() => router.push("/cardapio")}
          className="w-11 h-11 shrink-0 flex items-center justify-center rounded-full bg-white shadow-b-card hover:bg-b-cream-dark active:scale-95 transition-all text-b-ink cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-b-red"
          aria-label="Voltar"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
        <h1 className="font-b-display text-[52px] leading-[60px] tracking-[-0.5px] text-b-ink">{title}</h1>
      </div>
    </div>
    </>
  )
}

// ─── Bolinha Pulsante Amarela ────────────────────────────────────────────────
function PulsingDot() {
  return (
    <span className="relative flex h-2.5 w-2.5">
      <span className="animate-ping motion-reduce:animate-none absolute inline-flex h-full w-full rounded-full bg-b-red opacity-75" />
      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-b-red" />
    </span>
  )
}

// ─── Barra de Progresso Segmentada Estilo iFood ──────────────────────────────
function SegmentedProgressBar({
  status,
  isUnderpaidReview = false,
}: {
  status: string
  isUnderpaidReview?: boolean
}) {
  // 1: Confirmado | 2: Preparo | 3: A caminho | 4: Entregue
  let currentStep = 1
  let statusText = "Pedido confirmado"

  if (isUnderpaidReview) {
    currentStep = 1
    statusText = "Pagamento em revisão"
  } else if (status === "awaiting_payment") {
    currentStep = 1
    statusText = "Aguardando pagamento Pix"
  } else if (status === "pending" || status === "confirmed") {
    currentStep = 1
    statusText = "Pedido confirmado"
  } else if (status === "preparing" || status === "preparo") {
    currentStep = 2
    statusText = "Seu pedido está sendo preparado"
  } else if (status === "ready") {
    currentStep = 3
    statusText = "Pronto para sair"
  } else if (status === "out_for_delivery") {
    currentStep = 3
    statusText = "A Batata Top saiu para entrega!"
  } else if (status === "delivered") {
    currentStep = 4
    statusText = "Pedido entregue"
  }

  return (
    <div className="mt-3 mb-2">
      <div className="flex items-center gap-1.5">
        {[1, 2, 3, 4].map((stepIdx) => {
          const isCompleted = stepIdx < currentStep
          const isCurrent = stepIdx === currentStep

          return (
            <div
              key={stepIdx}
              className="flex-1 max-lg:h-1.5 lg:h-1 rounded-full bg-[#E9DFCC] overflow-hidden relative"
            >
              {isCompleted ? (
                <div className="absolute inset-0 bg-b-red" />
              ) : isCurrent ? (
                <div className="absolute inset-0 bg-b-red animate-pulse motion-reduce:animate-none" />
              ) : null}
            </div>
          )
        })}
      </div>
      <p className="text-[12.5px] text-b-ink-secondary font-bold mt-2">{statusText}</p>
    </div>
  )
}

// ─── Card de Pedido em Andamento (Design Rico iFood) ─────────────────────────
function ActiveOrderCard({
  order,
  onDetails,
}: {
  order: Order
  onDetails: (id: string) => void
}) {
  const num = String(order.orderNumber || String(order.id || "").slice(-4).toUpperCase())
  const underpaidReview =
    isOrderUnderpaidReview(order) &&
    !Boolean(order.metadata?.paid_at) &&
    !["cancelled", "preparing", "preparo", "ready", "out_for_delivery", "delivered"].includes(order.status)
  const awaitingPix = isOrderAwaitingPix(order)
  const isPickup = order.deliveryType === "pickup" || (order.deliveryType as string) === "retirada"
  const deliveryTypeLabel = isPickup ? "Retirada" : "Delivery"
  const paymentLabel =
    order.paymentMethod === "pix"
      ? "Pix"
      : order.paymentMethod?.toLowerCase?.().includes("cart")
      ? "Cartão"
      : "Dinheiro"

  const rawFrete = order.metadata?.delivery_fee ?? order.metadata?.deliveryFee
  const freteText =
    isPickup
      ? "Grátis"
      : rawFrete != null
      ? Number(rawFrete) === 0
        ? "Grátis"
        : `R$ ${Number(rawFrete).toFixed(2).replace(".", ",")}`
      : "Grátis"

  return (
    <div
      onClick={() => onDetails(order.id)}
      className="bg-white rounded-[20px] border border-(--b-border) p-4 lg:p-5 shadow-b-card transition-all cursor-pointer select-none"
    >
      {/* Cabeçalho do Card */}
      <div className="flex items-center justify-between lg:pb-3">
        <div className="flex items-center gap-3">
          <img
            src="/brand/logo.png"
            alt="Batata Top"
            className="w-[52px] h-[52px] lg:w-10 lg:h-10 object-contain shrink-0"
          />
          <div>
            <h3 className="font-b-display text-[17px] leading-[22px] font-black text-b-ink">Batata Top</h3>
            <p className="text-[12.5px] font-bold text-b-ink-secondary max-lg:mt-px">
              Pedido #{num} • {deliveryTypeLabel}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[15.5px] font-black text-b-ink">
            R$ {Number(order.total || 0).toFixed(2).replace(".", ",")}
          </span>
          <ChevronRight className="w-4 h-4 text-b-ink-muted" />
        </div>
      </div>

      {/* Faixa de Status Estilo iFood */}
      <div className="mt-3">
        {underpaidReview ? (
          <div className="flex items-center gap-2 px-3 max-lg:py-[9px] lg:py-2 rounded-[14px] text-[13px] font-extrabold bg-[#FFF0C2] text-b-ink">
            <AlertCircle className="w-4 h-4 shrink-0 text-b-cardboard" />
            <span className="truncate">Pagamento em revisão • Em análise pela loja</span>
          </div>
        ) : awaitingPix ? (
          <div className="flex items-center gap-2 px-3 max-lg:py-[9px] lg:py-2 rounded-[14px] text-[13px] font-extrabold bg-[#FDE3E1] text-b-red">
            <Clock className="w-4 h-4 shrink-0 text-b-red" />
            <span className="truncate">Aguardando pagamento Pix • Toque para pagar</span>
          </div>
        ) : order.status === "out_for_delivery" ? (
          <div className="flex items-center gap-2 px-3 max-lg:py-[9px] lg:py-2 rounded-[14px] text-[13px] font-extrabold bg-[#FFE7A1] text-b-ink">
            <Bike className="w-4 h-4 shrink-0 text-b-red" />
            <span className="truncate">A Batata Top saiu para entrega!</span>
          </div>
        ) : order.status === "ready" ? (
          <div className="flex items-center gap-2 px-3 max-lg:py-[9px] lg:py-2 rounded-[14px] text-[13px] font-extrabold bg-[#E3F3E8] text-b-green">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-b-green" />
            <span className="truncate">Pedido pronto!</span>
          </div>
        ) : order.status === "pending" || order.status === "confirmed" ? (
          <div className="flex items-center gap-2 px-3 max-lg:py-[9px] lg:py-2 rounded-[14px] text-[13px] font-extrabold bg-[#FFF0C2] text-b-ink">
            <PulsingDot />
            <span className="truncate">Pedido recebido • Aguardando preparo</span>
          </div>
        ) : (
          <div className="flex items-center gap-2 px-3 max-lg:py-[9px] lg:py-2 rounded-[14px] text-[13px] font-extrabold bg-[#FFE7A1] text-b-ink">
            <PulsingDot />
            <span className="truncate">Seu pedido está sendo preparado</span>
          </div>
        )}
      </div>

      {/* Barra de Progresso Segmentada iFood */}
      <SegmentedProgressBar status={order.status} isUnderpaidReview={underpaidReview} />

      {/* Lista de Itens Rica dentro do Card */}
      <div className="max-lg:mt-2.5 py-2.5 space-y-2 border-y border-(--b-border)">
        {Array.isArray(order.items) && order.items.length > 0 ? (
          order.items.map((item: any, idx: number) => {
            if (!item || typeof item !== "object") return null
            const adicionais = Array.isArray(item.adicionais) ? item.adicionais : []
            const adicsTotal = adicionais.reduce(
              (s: number, a: any) =>
                s +
                Number((a && typeof a === "object" ? a.price ?? a.preco : 0) || 0) *
                  Number((a && typeof a === "object" ? a.quantity : 1) || 1),
              0
            )
            const itemTotal = (Number(item.price || 0) + adicsTotal) * Number(item.quantity || 1)

            return (
              <div key={idx} className="text-[13.5px]">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="max-lg:w-[22px] max-lg:h-[22px] lg:w-5 lg:h-5 rounded-[8px] bg-b-cream-dark text-b-ink text-xs font-black flex items-center justify-center shrink-0">
                      {item.quantity}
                    </span>
                    <span className="font-bold text-b-ink truncate">{item.name}</span>
                  </div>
                  <span className="font-bold text-b-ink shrink-0">
                    R$ {itemTotal.toFixed(2).replace(".", ",")}
                  </span>
                </div>
                {adicionais.length > 0 && (
                  <div className="pl-7 mt-0.5 space-y-0.5">
                    {adicionais.map((a: any, aIdx: number) => {
                      const isObj = Boolean(a && typeof a === "object")
                      const aPrice = Number((isObj ? a.price ?? a.preco : 0) || 0)
                      const aQty = Number((isObj ? a.quantity : 1) || 1)
                      return (
                        <p key={aIdx} className="text-xs font-semibold text-b-ink-secondary flex items-center justify-between">
                          <span>+ {aQty}x {getAdicionalLabel(a) || "Adicional"}</span>
                          {aPrice > 0 && (
                            <span className="text-b-green font-bold ml-1">
                              + R$ {(aPrice * aQty).toFixed(2).replace(".", ",")}
                            </span>
                          )}
                        </p>
                      )
                    })}
                  </div>
                )}
                {item.notes && (
                  <p className="text-[11.5px] text-b-ink-muted italic pl-7 mt-0.5">Obs: {item.notes}</p>
                )}
              </div>
            )
          })
        ) : (
          <p className="text-[12.5px] text-b-ink-muted italic">Itens indisponíveis</p>
        )}
      </div>

      {/* Linha Sutil de Resumo */}
      <div className="pt-2 text-[12.5px] font-semibold text-b-ink-secondary">
        Pagamento: {paymentLabel} • Entrega: {freteText}
      </div>

      {/* Toque para Acompanhar */}
      <div className="mt-3 max-lg:min-h-11 max-lg:px-4 max-lg:rounded-b-pill border-[1.5px] border-b-red text-b-red text-[14.5px] font-extrabold lg:min-h-11 lg:px-4 flex items-center justify-between lg:rounded-[24px]">
        <span>
          {underpaidReview
            ? "Ver detalhes da revisão do pagamento"
            : awaitingPix
            ? "Ver código e pagar Pix"
            : "Acompanhar detalhes do pedido"}
        </span>
        <ChevronRight className="w-4 h-4" />
      </div>
    </div>
  )
}

// ─── Card de Histórico Concluído (Design Rico iFood) ──────────────────────────
function CompletedOrderCard({
  order,
  onDetails,
  onOpenFeedback,
  feedbackRating,
  onReorder,
  onHelp,
}: {
  order: Order
  onDetails: (id: string) => void
  onOpenFeedback: (order: Order, star: number) => void
  feedbackRating?: number
  onReorder: (order: Order) => void
  onHelp: (order: Order) => void
}) {
  const isCancelled = order.status === "cancelled"
  const num = String(order.orderNumber || String(order.id || "").slice(-4).toUpperCase())
  const isPickup = order.deliveryType === "pickup" || (order.deliveryType as string) === "retirada"
  const deliveryTypeLabel = isPickup ? "Retirada" : "Delivery"
  const paymentLabel =
    order.paymentMethod === "pix"
      ? "Pix"
      : order.paymentMethod?.toLowerCase?.().includes("cart")
      ? "Cartão"
      : "Dinheiro"

  const rawFrete = order.metadata?.delivery_fee ?? order.metadata?.deliveryFee
  const freteText =
    isPickup
      ? "Grátis"
      : rawFrete != null
      ? Number(rawFrete) === 0
        ? "Grátis"
        : `R$ ${Number(rawFrete).toFixed(2).replace(".", ",")}`
      : "Grátis"

  const formattedTime = useMemo(() => {
    if (!order.createdAt) return ""
    return new Date(order.createdAt).toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
    })
  }, [order.createdAt])

  return (
    <div
      onClick={() => onDetails(order.id)}
      className="bg-white rounded-[20px] border border-(--b-border) p-4 lg:p-5 shadow-b-card transition-all cursor-pointer select-none"
    >
      {/* Cabeçalho do Card */}
      <div className="flex items-center justify-between lg:pb-3">
        <div className="flex items-center gap-3">
          <img
            src="/brand/logo.png"
            alt="Batata Top"
            className="w-[52px] h-[52px] lg:w-10 lg:h-10 object-contain shrink-0"
          />
          <div>
            <h3 className="font-b-display text-[17px] leading-[22px] font-black text-b-ink">Batata Top</h3>
            <p className="text-[12.5px] font-bold text-b-ink-secondary max-lg:mt-px">
              Pedido #{num} • {deliveryTypeLabel}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[15.5px] font-black text-b-ink">
            R$ {Number(order.total || 0).toFixed(2).replace(".", ",")}
          </span>
          <ChevronRight className="w-4 h-4 text-b-ink-muted" />
        </div>
      </div>

      {/* Faixa de Status */}
      <div className="mt-3">
        <div
          className={`flex items-center gap-2 px-3 max-lg:py-[9px] lg:py-2 rounded-[14px] text-[13px] font-extrabold ${
            isCancelled
              ? "bg-b-cream-dark text-b-ink"
              : "bg-[#E3F3E8] text-b-green"
          }`}
        >
          {isCancelled ? (
            <XCircle className="w-4 h-4 shrink-0 text-b-ink-secondary" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0 text-b-green" />
          )}
          <span className="truncate">
            {isCancelled ? "Pedido cancelado" : `Pedido concluído às ${formattedTime}`}
          </span>
        </div>
      </div>

      {/* Lista de Itens Rica dentro do Card */}
      <div className="mt-3 py-2.5 space-y-2 border-y border-(--b-border)">
        {Array.isArray(order.items) && order.items.length > 0 ? (
          order.items.map((item: any, idx: number) => {
            if (!item || typeof item !== "object") return null
            const adicionais = Array.isArray(item.adicionais) ? item.adicionais : []
            const adicsTotal = adicionais.reduce(
              (s: number, a: any) =>
                s +
                Number((a && typeof a === "object" ? a.price ?? a.preco : 0) || 0) *
                  Number((a && typeof a === "object" ? a.quantity : 1) || 1),
              0
            )
            const itemTotal = (Number(item.price || 0) + adicsTotal) * Number(item.quantity || 1)

            return (
              <div key={idx} className="text-[13.5px]">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="max-lg:w-[22px] max-lg:h-[22px] lg:w-5 lg:h-5 rounded-[8px] bg-b-cream-dark text-b-ink text-xs font-black flex items-center justify-center shrink-0">
                      {item.quantity}
                    </span>
                    <span className="font-bold text-b-ink truncate">{item.name}</span>
                  </div>
                  <span className="font-bold text-b-ink shrink-0">
                    R$ {itemTotal.toFixed(2).replace(".", ",")}
                  </span>
                </div>
                {adicionais.length > 0 && (
                  <div className="pl-7 mt-0.5 space-y-0.5">
                    {adicionais.map((a: any, aIdx: number) => {
                      const isObj = Boolean(a && typeof a === "object")
                      const aPrice = Number((isObj ? a.price ?? a.preco : 0) || 0)
                      const aQty = Number((isObj ? a.quantity : 1) || 1)
                      return (
                        <p key={aIdx} className="text-xs font-semibold text-b-ink-secondary flex items-center justify-between">
                          <span>+ {aQty}x {getAdicionalLabel(a) || "Adicional"}</span>
                          {aPrice > 0 && (
                            <span className="text-b-green font-bold ml-1">
                              + R$ {(aPrice * aQty).toFixed(2).replace(".", ",")}
                            </span>
                          )}
                        </p>
                      )
                    })}
                  </div>
                )}
                {item.notes && (
                  <p className="text-[11.5px] text-b-ink-muted italic pl-7 mt-0.5">Obs: {item.notes}</p>
                )}
              </div>
            )
          })
        ) : (
          <p className="text-[12.5px] text-b-ink-muted italic">Itens indisponíveis</p>
        )}
      </div>

      {/* Linha Sutil de Resumo */}
      <div className="pt-2 text-[12.5px] font-semibold text-b-ink-secondary">
        Pagamento: {paymentLabel} • Entrega: {freteText}
      </div>

      {/* Faixa de Avaliação se Entregue */}
      {!isCancelled && (
        <div className="mt-3 rounded-[14px] bg-b-cream max-lg:px-3 max-lg:py-2.5 lg:pt-2.5">
          {feedbackRating ? (
            <div className="flex items-center justify-between text-[13.5px]">
              <span className="font-bold text-b-ink-secondary">Avaliação enviada</span>
              <div className="flex items-center gap-1 bg-[#FFF0C2] text-b-ink font-black max-lg:px-2.5 max-lg:py-1 lg:px-2 lg:py-0.5 rounded-full">
                <Star className="w-3.5 h-3.5 fill-[#FFB800] text-[#FFB800]" />
                <span>{feedbackRating}</span>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between text-[13.5px]">
              <span className="font-extrabold text-b-ink">Avalie seu pedido</span>
              <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => onOpenFeedback(order, star)}
                    className="p-1 max-lg:p-1.5 lg:hover:scale-125 transition-transform text-b-yellow"
                    aria-label={`Avaliar ${star} estrelas`}
                  >
                    <Star className="w-4 h-4 max-lg:w-5 max-lg:h-5 text-b-cardboard" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Rodapé Duplo */}
      <div className="mt-3 pt-3 border-t border-(--b-border) flex items-center justify-end gap-2.5">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            onHelp(order)
          }}
          className="max-lg:min-h-11 max-lg:px-[18px] max-lg:rounded-b-pill border-[1.5px] border-(--b-border) bg-white text-[13.5px] font-extrabold text-b-ink-secondary lg:px-4 lg:py-2 active:scale-95 transition-all flex items-center gap-1.5 lg:rounded-[24px]"
        >
          <MessageSquare className="w-3.5 h-3.5 text-b-ink-secondary" />
          <span>Ajuda</span>
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            onReorder(order)
          }}
          className="max-lg:min-h-11 max-lg:px-[18px] max-lg:rounded-b-pill bg-b-ink text-b-yellow text-[13.5px] lg:px-4 lg:py-2 active:scale-95 font-extrabold transition-all flex items-center gap-1.5 lg:rounded-[24px]"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Pedir novamente</span>
        </button>
      </div>
    </div>
  )
}

// ─── Tela Principal de Pedidos ────────────────────────────────────────────────
export default function PedidosPage() {
  const router = useRouter()
  const { user, loading: authLoading } = useAuth()
  const { addItem, clearCart } = useCart()
  const isDesktop = useIsDesktop()

  const [orders, setOrders] = useState<Order[]>([])
  const [initialLoading, setInitialLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [feedbackMap, setFeedbackMap] = useState<Record<string, number>>({})

  // Modais de Feedback
  const [feedbackModalOrder, setFeedbackModalOrder] = useState<Order | null>(null)
  const [feedbackInitialRating, setFeedbackInitialRating] = useState(5)

  // Carrega feedbacks do usuário
  const fetchFeedbacks = useCallback(async (uid: string) => {
    if (!uid) return
    try {
      const supabase = getSupabaseBrowserClient()
      const { data } = await supabase
        .from("feedbacks")
        .select("order_id, rating")
        .eq("user_id", uid)

      const map: Record<string, number> = {}
      if (data) {
        data.forEach((fb: any) => {
          if (fb.order_id && fb.rating != null) map[fb.order_id] = Number(fb.rating)
        })
      }
      setFeedbackMap(map)
    } catch (err) {
      console.warn("Erro ao carregar avaliações:", err)
    }
  }, [])

  // Busca lista de pedidos
  const fetchOrders = useCallback(
    async (uid: string, { silent = false } = {}) => {
      if (!uid) {
        setOrders([])
        setInitialLoading(false)
        return
      }
      if (!silent) {
        setLoadError(null)
      }
      if (!silent && orders.length === 0) {
        setInitialLoading(true)
      }
      try {
        const userOrders = await ordersManager.getUserOrders(uid)
        setLoadError(null)
        setOrders(userOrders)
        await fetchFeedbacks(uid)
      } catch (err) {
        console.error("Erro ao carregar pedidos:", err)
        if (!silent) setLoadError("Não foi possível carregar seus pedidos.")
      } finally {
        setInitialLoading(false)
      }
    },
    [fetchFeedbacks, orders.length]
  )

  const fetchOrdersRef = useRef(fetchOrders)
  useEffect(() => {
    fetchOrdersRef.current = fetchOrders
  }, [fetchOrders])

  // Assinatura Realtime + Polling 30s
  useEffect(() => {
    if (!user?.id) {
      if (!authLoading) setInitialLoading(false)
      return
    }

    const uid = user.id
    fetchOrdersRef.current(uid)

    let supabase: ReturnType<typeof getSupabaseBrowserClient> | null = null
    let channel: ReturnType<ReturnType<typeof getSupabaseBrowserClient>["channel"]> | null = null

    try {
      supabase = getSupabaseBrowserClient()
      const channelName = `orders-list-${uid}-${Date.now()}`
      channel = supabase
        .channel(channelName)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "orders",
            filter: `user_id=eq.${uid}`,
          },
          () => {
            fetchOrdersRef.current(uid, { silent: true })
          }
        )
        .subscribe()
    } catch (err) {
      console.warn("Erro ao iniciar assinatura realtime de pedidos:", err)
    }

    // Polling a cada 30 segundos
    const pollInterval = setInterval(() => {
      fetchOrdersRef.current(uid, { silent: true })
    }, 30000)

    return () => {
      if (supabase && channel) {
        try {
          supabase.removeChannel(channel)
        } catch (err) {
          console.warn("Erro ao remover canal realtime de pedidos:", err)
        }
      }
      clearInterval(pollInterval)
    }
  }, [user?.id, authLoading])

  // Ações dos cards
  const handleDetails = (id: string) => {
    router.push(`/pedidos/${id}`)
  }

  const handleOpenFeedback = (order: Order, star: number) => {
    setFeedbackInitialRating(star)
    setFeedbackModalOrder(order)
  }

  const handleReorder = (order: Order) => {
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
  }

  const handleHelp = (order: Order) => {
    const num = order.orderNumber || String(order.id || "").slice(-4).toUpperCase()
    const msg = `Olá! Preciso de ajuda com meu pedido #${num}.`
    window.open(`https://wa.me/5514997361015?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer")
  }

  // Divisão em pedidos ativos e anteriores
  const activeOrders = useMemo(() => {
    return orders.filter((o) =>
      ["awaiting_payment", "pending", "confirmed", "preparing", "preparo", "ready", "out_for_delivery"].includes(
        o.status
      )
    )
  }, [orders])

  const completedOrders = useMemo(() => {
    return orders.filter((o) => ["delivered", "cancelled"].includes(o.status))
  }, [orders])

  // Redesign B (< 1024px): histórico agrupado por data, igual ao app (formatOrderDate).
  // No desktop os títulos de data ficam ocultos e os grupos mantêm o mesmo espaçamento da lista.
  const completedGroups = useMemo(() => {
    const groups: { key: string; orders: Order[] }[] = []
    for (const order of completedOrders) {
      const key = formatOrderDateGroup(order.createdAt)
      const last = groups[groups.length - 1]
      if (last && last.key === key) last.orders.push(order)
      else groups.push({ key, orders: [order] })
    }
    return groups
  }, [completedOrders])

  if (authLoading || initialLoading) {
    return <PedidosSkeleton />
  }

  // Redesign B desktop (Figma 60:385): pedido aberto à direita = 1º em andamento (sem Pix pendente), senão o mais recente.
  const desktopSelectedId =
    (activeOrders.find((o) => !isOrderAwaitingPix(o)) || activeOrders[0] || orders[0])?.id ?? null

  // Estado vazio desktop (Figma 68:2085): cartão branco com a mesma mensagem e ações do mobile.
  const desktopEmptyCard = (
    <div className="rounded-[24px] bg-white px-10 py-14 shadow-b-card text-center">
      <div className="mx-auto flex h-[100px] w-[100px] items-center justify-center rounded-full bg-b-yellow text-b-red">
        <ShoppingBag aria-hidden="true" className="h-9 w-9" />
      </div>
      <h2 className="mt-5 font-b-display text-[30px] leading-9 text-b-ink">Poxa, você não tem nenhum pedido</h2>
      <p className="mx-auto mt-3 max-w-[540px] text-[16px] leading-6 font-semibold text-b-ink-secondary">
        Seus pedidos vão aparecer aqui quando você fizer. Que tal aproveitar as ofertas pra pedir agora?
      </p>
      <div className="mt-6 flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => router.push("/cardapio")}
          className="h-[54px] cursor-pointer rounded-full bg-b-red px-7 text-[16px] font-extrabold text-white transition hover:bg-b-red-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-b-red focus-visible:ring-offset-2"
        >
          Fazer pedido
        </button>
        {!user && (
          <button
            type="button"
            onClick={() => router.push("/login?returnUrl=/pedidos")}
            className="h-[54px] cursor-pointer rounded-full border-2 border-b-red bg-white px-7 text-[16px] font-extrabold text-b-red transition hover:bg-b-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-b-red focus-visible:ring-offset-2"
          >
            Entrar na conta
          </button>
        )}
      </div>
    </div>
  )

  const desktopTitle = (
    <h1 className="font-b-display text-[52px] leading-[60px] tracking-[-0.5px] text-b-ink">Pedidos</h1>
  )

  const desktopContent =
    user && loadError && orders.length === 0 ? (
      <div className="mx-auto w-full max-w-[1344px] px-8 pt-10 pb-16">
        {desktopTitle}
        <div role="alert" className="mt-7 rounded-[24px] bg-white px-10 py-14 shadow-b-card text-center">
          <h2 className="text-xl font-black font-b-display text-b-ink mb-2">{loadError}</h2>
          <p className="text-sm text-b-ink-secondary font-semibold mb-6">Verifique sua conexão e tente novamente.</p>
          <button
            type="button"
            onClick={() => user?.id && fetchOrders(user.id)}
            className="cursor-pointer bg-b-red text-white rounded-full shadow-b-card font-extrabold px-8 py-3.5 transition-all active:scale-95"
          >
            Tentar novamente
          </button>
        </div>
      </div>
    ) : !user ? (
      <div className="mx-auto grid w-full max-w-[1344px] grid-cols-[340px_minmax(0,1fr)] items-start gap-7 px-8 pt-12 pb-20">
        {/* Barra lateral do visitante (mesmos textos e ações do Perfil) */}
        <aside className="space-y-4">
          <div className="rounded-[24px] bg-b-red px-7 py-7 text-white shadow-b-card">
            <div className="flex h-24 w-24 items-center justify-center rounded-full bg-b-yellow text-b-ink">
              <User aria-hidden="true" className="h-10 w-10" />
            </div>
            <p className="mt-4 font-b-display text-[28px] leading-[34px]">Olá, visitante</p>
            <p className="mt-1.5 text-[14px] font-bold text-white/90">Falta pouco para matar sua fome!</p>
            <button
              type="button"
              onClick={() => router.push("/login?returnUrl=/pedidos")}
              className="mt-5 h-[54px] w-full cursor-pointer rounded-full bg-b-yellow text-[16px] font-extrabold text-b-ink transition hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-b-red"
            >
              Entrar ou cadastrar
            </button>
          </div>
          <div className="rounded-[24px] bg-white px-7 py-6 shadow-b-card">
            <p className="text-[15px] font-extrabold text-b-ink">Notificações</p>
            <p className="mt-2 text-[13.5px] leading-5 font-semibold text-b-ink-secondary">
              Entre na sua conta para gerenciar suas preferências de notificações de pedidos e promoções.
            </p>
            <button
              type="button"
              onClick={() => router.push("/login?returnUrl=/pedidos")}
              className="mt-4 h-12 w-full cursor-pointer rounded-full border-2 border-b-red bg-white text-[15px] font-extrabold text-b-red transition hover:bg-b-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-b-red focus-visible:ring-offset-2"
            >
              Entrar na conta
            </button>
          </div>
        </aside>
        <div className="min-w-0">
          {desktopTitle}
          <div className="mt-5">{desktopEmptyCard}</div>
        </div>
      </div>
    ) : orders.length === 0 ? (
      <div className="mx-auto w-full max-w-[1344px] px-8 pt-10 pb-16">
        {desktopTitle}
        <div className="mt-7">{desktopEmptyCard}</div>
      </div>
    ) : (
      <PedidosDesktopView
        orders={orders}
        feedbackMap={feedbackMap}
        selectedId={desktopSelectedId}
        onFeedbackSaved={() => {
          if (user?.id) fetchFeedbacks(user.id)
        }}
        detail={desktopSelectedId ? <OrderDetailView key={desktopSelectedId} orderId={desktopSelectedId} embedded /> : null}
      />
    )

  return (
    <div className="min-h-screen flex flex-col bg-b-cream font-b-body">
      {/* Redesign B desktop (>= 1024px): lista + detalhe lado a lado (Figma 60:385) e visitante (Figma 68:2085) */}
      {isDesktop !== false && (
        <div className="max-lg:hidden flex-1">
          <DesktopHeaderB />
          {desktopContent}
        </div>
      )}

      {/* < 1024px: layout mobile intacto */}
      {isDesktop !== true && (
      <div className="contents lg:hidden">
      <MinimalHeader title="Pedidos" />

      <main className="flex-1 pb-24 lg:pb-12">
        <div className="container mx-auto px-4 max-w-2xl max-lg:pt-2 max-lg:pb-5 lg:max-w-[880px] lg:px-8 lg:pt-0 lg:pb-10">
          {user && loadError && orders.length === 0 ? (
            <div role="alert" className="flex flex-col items-center justify-center py-16 text-center">
              <h2 className="text-xl font-black font-b-display text-b-ink mb-2">{loadError}</h2>
              <p className="text-sm text-b-ink-secondary font-semibold mb-6">Verifique sua conexão e tente novamente.</p>
              <button
                type="button"
                onClick={() => user?.id && fetchOrders(user.id)}
                className="bg-b-red text-white max-lg:rounded-b-pill shadow-b-card font-extrabold px-8 py-3.5 transition-all active:scale-95 lg:rounded-[24px]"
              >
                Tentar novamente
              </button>
            </div>
          ) : !user || orders.length === 0 ? (
            /* Estado Vazio Idêntico ao App Mobile */
            <ScrollReveal className="flex flex-col items-center justify-center py-12 lg:py-14 lg:px-10 text-center">
              <img
                src="/assets/batatadormindo.png"
                alt="Poxa, você não tem nenhum pedido"
                className="w-48 h-48 object-contain mx-auto mb-4"
              />
              <h2 className="font-black font-b-display text-[22px] leading-7 text-b-ink text-center mb-2">
                Poxa, você não tem nenhum pedido
              </h2>
              <p className="text-sm text-b-ink-secondary font-semibold text-center max-w-sm mb-6">
                Seus pedidos vão aparecer aqui quando você fizer. Que tal aproveitar as ofertas pra pedir agora?
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => router.push("/cardapio")}
                  className="w-full sm:w-auto bg-b-red text-white max-lg:rounded-b-pill shadow-b-card font-extrabold px-8 py-3.5 transition-all active:scale-95 lg:rounded-[24px]"
                >
                  Fazer pedido
                </button>
                {!user && (
                  <button
                    type="button"
                    onClick={() => router.push("/login?returnUrl=/pedidos")}
                    className="w-full sm:w-auto border-[1.5px] border-b-red text-b-red bg-white max-lg:rounded-b-pill font-extrabold px-6 py-3.5 transition-all lg:rounded-[24px]"
                  >
                    Entrar na conta
                  </button>
                )}
              </div>
            </ScrollReveal>
          ) : (
            <div className="space-y-6">
              {/* Seção Em Andamento */}
              {activeOrders.length > 0 && (
                <div className="space-y-3">
                  <h2 className="font-b-display text-[21px] leading-[26px] tracking-[-0.2px] text-b-ink font-black px-1">
                    Em andamento<span className="max-lg:hidden"> ({activeOrders.length})</span>
                  </h2>
                  <div className="space-y-3.5">
                    {activeOrders.map((order) => (
                      <ScrollReveal key={order.id}>
                        <ActiveOrderCard order={order} onDetails={handleDetails} />
                      </ScrollReveal>
                    ))}
                  </div>
                </div>
              )}

              {/* Seção Pedidos Anteriores */}
              {completedOrders.length > 0 && (
                <div className="space-y-3">
                  <h2 className="font-b-display text-[21px] leading-[26px] tracking-[-0.2px] text-b-ink font-black px-1">
                    <span className="lg:hidden">Histórico</span>
                    <span className="max-lg:hidden">Anteriores ({completedOrders.length})</span>
                  </h2>
                  <div className="space-y-3.5 max-lg:space-y-4">
                    {completedGroups.map((group) => (
                      <div key={group.key} className="space-y-3.5 max-lg:space-y-3">
                        {group.key && (
                          <h3 className="lg:hidden ml-1 text-[13px] leading-[18px] font-bold text-b-ink-secondary">{group.key}</h3>
                        )}
                        {group.orders.map((order) => (
                          <ScrollReveal key={order.id}>
                          <CompletedOrderCard
                            order={order}
                            onDetails={handleDetails}
                            onOpenFeedback={handleOpenFeedback}
                            feedbackRating={feedbackMap[order.id]}
                            onReorder={handleReorder}
                            onHelp={handleHelp}
                          />
                          </ScrollReveal>
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </main>
      </div>
      )}

      <Footer />
      <OrderSummary />

      {/* Modal de Avaliação com estrela pré-selecionada */}
      {feedbackModalOrder && (
        <FeedbackModal
          orderId={feedbackModalOrder.id}
          orderNumber={String(
            feedbackModalOrder.orderNumber || String(feedbackModalOrder.id || "").slice(-4).toUpperCase()
          )}
          initialRating={feedbackInitialRating}
          onClose={() => setFeedbackModalOrder(null)}
          onSuccess={() => {
            if (user?.id) fetchFeedbacks(user.id)
          }}
        />
      )}
    </div>
  )
}
