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
    <div className="max-lg:hidden sticky top-0 z-30 bg-white border-b border-[#ECE7E0]">
      <div className="container mx-auto px-4 max-w-2xl h-14 flex items-center justify-between">
        <button
          onClick={() => router.push("/cardapio")}
          className="p-2 -ml-2 rounded-full hover:bg-gray-100 active:scale-95 transition-all text-[#1F1B16]"
          aria-label="Voltar"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
        <h1 className="text-base font-extrabold text-[#1F1B16] tracking-tight">{title}</h1>
        <div className="w-8" />
      </div>
    </div>
    </>
  )
}

// ─── Bolinha Pulsante Amarela ────────────────────────────────────────────────
function PulsingDot() {
  return (
    <span className="relative flex h-2.5 w-2.5">
      <span className="animate-ping motion-reduce:animate-none absolute inline-flex h-full w-full rounded-full max-lg:bg-b-red lg:bg-[#E3A008] opacity-75" />
      <span className="relative inline-flex rounded-full h-2.5 w-2.5 max-lg:bg-b-red lg:bg-[#E3A008]" />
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
              className="flex-1 max-lg:h-1.5 lg:h-1 rounded-full max-lg:bg-[#E9DFCC] lg:bg-[#E8E8E8] overflow-hidden relative"
            >
              {isCompleted ? (
                <div className="absolute inset-0 max-lg:bg-b-red lg:bg-[#E3A008]" />
              ) : isCurrent ? (
                <div className="absolute inset-0 max-lg:bg-b-red lg:bg-[#E3A008] animate-pulse motion-reduce:animate-none" />
              ) : null}
            </div>
          )
        })}
      </div>
      <p className="max-lg:text-[12.5px] max-lg:text-b-ink-secondary lg:text-xs font-bold lg:text-[#3E3E3E] mt-2">{statusText}</p>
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
      className="bg-white max-lg:rounded-[20px] lg:rounded-2xl border max-lg:border-(--b-border) lg:border-[#ECE7E0] p-4 lg:p-5 max-lg:shadow-b-card lg:shadow-xs lg:hover:shadow-md transition-all cursor-pointer select-none"
    >
      {/* Cabeçalho do Card */}
      <div className="flex items-center justify-between lg:pb-3 lg:border-b lg:border-[#F5F2ED]">
        <div className="flex items-center gap-3">
          <img
            src="/brand/logo.png"
            alt="Batata Top"
            className="w-[52px] h-[52px] lg:w-10 lg:h-10 lg:rounded-xl object-contain shrink-0"
          />
          <div>
            <h3 className="max-lg:font-b-display max-lg:text-[17px] max-lg:leading-[22px] max-lg:font-black max-lg:text-b-ink lg:text-sm lg:font-extrabold lg:text-[#1F1B16] lg:leading-tight">Batata Top</h3>
            <p className="max-lg:text-[12.5px] max-lg:font-bold max-lg:text-b-ink-secondary max-lg:mt-px lg:text-xs lg:font-semibold lg:text-[#6B6157]">
              Pedido #{num} • {deliveryTypeLabel}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="max-lg:text-[15.5px] max-lg:font-black max-lg:text-b-ink lg:text-sm lg:font-extrabold lg:text-[#1F1B16]">
            R$ {Number(order.total || 0).toFixed(2).replace(".", ",")}
          </span>
          <ChevronRight className="w-4 h-4 max-lg:text-b-ink-muted lg:text-[#9C9188]" />
        </div>
      </div>

      {/* Faixa de Status Estilo iFood */}
      <div className="mt-3">
        {underpaidReview ? (
          <div className="flex items-center gap-2 px-3 max-lg:py-[9px] lg:py-2 max-lg:rounded-[14px] lg:rounded-xl max-lg:text-[13px] max-lg:font-extrabold lg:text-xs lg:font-bold max-lg:bg-[#FFF0C2] max-lg:text-b-ink lg:bg-[#FEF3C7] lg:text-[#B45309]">
            <AlertCircle className="w-4 h-4 shrink-0 max-lg:text-b-cardboard lg:text-[#D97706]" />
            <span className="truncate">Pagamento em revisão • Em análise pela loja</span>
          </div>
        ) : awaitingPix ? (
          <div className="flex items-center gap-2 px-3 max-lg:py-[9px] lg:py-2 max-lg:rounded-[14px] lg:rounded-xl max-lg:text-[13px] max-lg:font-extrabold lg:text-xs lg:font-bold max-lg:bg-[#FDE3E1] max-lg:text-b-red lg:bg-[#FEF3C7] lg:text-[#B45309]">
            <Clock className="w-4 h-4 shrink-0 max-lg:text-b-red lg:text-[#D97706]" />
            <span className="truncate">Aguardando pagamento Pix • Toque para pagar</span>
          </div>
        ) : order.status === "out_for_delivery" ? (
          <div className="flex items-center gap-2 px-3 max-lg:py-[9px] lg:py-2 max-lg:rounded-[14px] lg:rounded-xl max-lg:text-[13px] max-lg:font-extrabold lg:text-xs lg:font-bold max-lg:bg-[#FFE7A1] max-lg:text-b-ink lg:bg-[#DBEAFE] lg:text-[#1E40AF]">
            <Bike className="w-4 h-4 shrink-0 max-lg:text-b-red lg:text-[#1E40AF]" />
            <span className="truncate">A Batata Top saiu para entrega!</span>
          </div>
        ) : order.status === "ready" ? (
          <div className="flex items-center gap-2 px-3 max-lg:py-[9px] lg:py-2 max-lg:rounded-[14px] lg:rounded-xl max-lg:text-[13px] max-lg:font-extrabold lg:text-xs lg:font-bold max-lg:bg-[#E3F3E8] max-lg:text-b-green lg:bg-emerald-50 lg:text-emerald-700">
            <CheckCircle2 className="w-4 h-4 shrink-0 max-lg:text-b-green lg:text-emerald-600" />
            <span className="truncate">Pedido pronto!</span>
          </div>
        ) : order.status === "pending" || order.status === "confirmed" ? (
          <div className="flex items-center gap-2 px-3 max-lg:py-[9px] lg:py-2 max-lg:rounded-[14px] lg:rounded-xl max-lg:text-[13px] max-lg:font-extrabold lg:text-xs lg:font-bold max-lg:bg-[#FFF0C2] max-lg:text-b-ink lg:bg-[#FEF3C7] lg:text-[#B45309]">
            <PulsingDot />
            <span className="truncate">Pedido recebido • Aguardando preparo</span>
          </div>
        ) : (
          <div className="flex items-center gap-2 px-3 max-lg:py-[9px] lg:py-2 max-lg:rounded-[14px] lg:rounded-xl max-lg:text-[13px] max-lg:font-extrabold lg:text-xs lg:font-bold max-lg:bg-[#FFE7A1] max-lg:text-b-ink lg:bg-[#FEF3C7] lg:text-[#B45309]">
            <PulsingDot />
            <span className="truncate">Seu pedido está sendo preparado</span>
          </div>
        )}
      </div>

      {/* Barra de Progresso Segmentada iFood */}
      <SegmentedProgressBar status={order.status} isUnderpaidReview={underpaidReview} />

      {/* Lista de Itens Rica dentro do Card */}
      <div className="max-lg:mt-2.5 py-2.5 space-y-2 border-y max-lg:border-(--b-border) lg:border-[#F5F2ED]">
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
              <div key={idx} className="max-lg:text-[13.5px] lg:text-xs">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="max-lg:w-[22px] max-lg:h-[22px] lg:w-5 lg:h-5 max-lg:rounded-[8px] lg:rounded-md max-lg:bg-b-cream-dark max-lg:text-b-ink max-lg:text-xs lg:bg-[#FEF8EC] lg:text-[#A16207] lg:text-[11px] font-black flex items-center justify-center shrink-0">
                      {item.quantity}
                    </span>
                    <span className="font-bold max-lg:text-b-ink lg:text-[#1F1B16] truncate">{item.name}</span>
                  </div>
                  <span className="font-bold max-lg:text-b-ink lg:text-[#1F1B16] shrink-0">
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
                        <p key={aIdx} className="max-lg:text-xs max-lg:font-semibold max-lg:text-b-ink-secondary lg:text-[11px] lg:text-[#6B6157] flex items-center justify-between">
                          <span>+ {aQty}x {getAdicionalLabel(a) || "Adicional"}</span>
                          {aPrice > 0 && (
                            <span className="max-lg:text-b-green lg:text-emerald-700 font-bold ml-1">
                              + R$ {(aPrice * aQty).toFixed(2).replace(".", ",")}
                            </span>
                          )}
                        </p>
                      )
                    })}
                  </div>
                )}
                {item.notes && (
                  <p className="max-lg:text-[11.5px] max-lg:text-b-ink-muted lg:text-[11px] lg:text-[#9C9188] italic pl-7 mt-0.5">Obs: {item.notes}</p>
                )}
              </div>
            )
          })
        ) : (
          <p className="max-lg:text-[12.5px] max-lg:text-b-ink-muted lg:text-xs lg:text-[#9C9188] italic">Itens indisponíveis</p>
        )}
      </div>

      {/* Linha Sutil de Resumo */}
      <div className="pt-2 max-lg:text-[12.5px] max-lg:font-semibold max-lg:text-b-ink-secondary lg:text-xs lg:text-[#6B6157] lg:font-medium">
        Pagamento: {paymentLabel} • Entrega: {freteText}
      </div>

      {/* Toque para Acompanhar */}
      <div className="mt-3 max-lg:min-h-11 max-lg:px-4 max-lg:rounded-b-pill max-lg:border-[1.5px] max-lg:border-b-red max-lg:text-b-red max-lg:text-[14.5px] max-lg:font-extrabold lg:pt-2.5 lg:border-t lg:border-[#F5F2ED] flex items-center justify-between lg:text-xs lg:font-bold lg:text-[#B45309]">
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
      className="bg-white max-lg:rounded-[20px] lg:rounded-2xl border max-lg:border-(--b-border) lg:border-[#ECE7E0] p-4 lg:p-5 max-lg:shadow-b-card lg:shadow-xs lg:hover:shadow-md transition-all cursor-pointer select-none"
    >
      {/* Cabeçalho do Card */}
      <div className="flex items-center justify-between lg:pb-3 lg:border-b lg:border-[#F5F2ED]">
        <div className="flex items-center gap-3">
          <img
            src="/brand/logo.png"
            alt="Batata Top"
            className="w-[52px] h-[52px] lg:w-10 lg:h-10 lg:rounded-xl object-contain shrink-0"
          />
          <div>
            <h3 className="max-lg:font-b-display max-lg:text-[17px] max-lg:leading-[22px] max-lg:font-black max-lg:text-b-ink lg:text-sm lg:font-extrabold lg:text-[#1F1B16] lg:leading-tight">Batata Top</h3>
            <p className="max-lg:text-[12.5px] max-lg:font-bold max-lg:text-b-ink-secondary max-lg:mt-px lg:text-xs lg:font-semibold lg:text-[#6B6157]">
              Pedido #{num} • {deliveryTypeLabel}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="max-lg:text-[15.5px] max-lg:font-black max-lg:text-b-ink lg:text-sm lg:font-extrabold lg:text-[#1F1B16]">
            R$ {Number(order.total || 0).toFixed(2).replace(".", ",")}
          </span>
          <ChevronRight className="w-4 h-4 max-lg:text-b-ink-muted lg:text-[#9C9188]" />
        </div>
      </div>

      {/* Faixa de Status */}
      <div className="mt-3">
        <div
          className={`flex items-center gap-2 px-3 max-lg:py-[9px] lg:py-2 max-lg:rounded-[14px] lg:rounded-xl max-lg:text-[13px] max-lg:font-extrabold lg:text-xs lg:font-bold ${
            isCancelled
              ? "max-lg:bg-b-cream-dark max-lg:text-b-ink lg:bg-[#FEE2E2] lg:text-[#DC2626]"
              : "max-lg:bg-[#E3F3E8] max-lg:text-b-green lg:bg-[#DCFCE7] lg:text-[#16A34A]"
          }`}
        >
          {isCancelled ? (
            <XCircle className="w-4 h-4 shrink-0 max-lg:text-b-ink-secondary lg:text-[#DC2626]" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0 max-lg:text-b-green lg:text-[#16A34A]" />
          )}
          <span className="truncate">
            {isCancelled ? "Pedido cancelado" : `Pedido concluído às ${formattedTime}`}
          </span>
        </div>
      </div>

      {/* Lista de Itens Rica dentro do Card */}
      <div className="mt-3 py-2.5 space-y-2 border-y max-lg:border-(--b-border) lg:border-[#F5F2ED]">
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
              <div key={idx} className="max-lg:text-[13.5px] lg:text-xs">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="max-lg:w-[22px] max-lg:h-[22px] lg:w-5 lg:h-5 max-lg:rounded-[8px] lg:rounded-md max-lg:bg-b-cream-dark max-lg:text-b-ink max-lg:text-xs lg:bg-[#F7F4EF] lg:text-[#6B6157] lg:text-[11px] font-black flex items-center justify-center shrink-0">
                      {item.quantity}
                    </span>
                    <span className="font-bold max-lg:text-b-ink lg:text-[#1F1B16] truncate">{item.name}</span>
                  </div>
                  <span className="font-bold max-lg:text-b-ink lg:text-[#1F1B16] shrink-0">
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
                        <p key={aIdx} className="max-lg:text-xs max-lg:font-semibold max-lg:text-b-ink-secondary lg:text-[11px] lg:text-[#6B6157] flex items-center justify-between">
                          <span>+ {aQty}x {getAdicionalLabel(a) || "Adicional"}</span>
                          {aPrice > 0 && (
                            <span className="max-lg:text-b-green lg:text-emerald-700 font-bold ml-1">
                              + R$ {(aPrice * aQty).toFixed(2).replace(".", ",")}
                            </span>
                          )}
                        </p>
                      )
                    })}
                  </div>
                )}
                {item.notes && (
                  <p className="max-lg:text-[11.5px] max-lg:text-b-ink-muted lg:text-[11px] lg:text-[#9C9188] italic pl-7 mt-0.5">Obs: {item.notes}</p>
                )}
              </div>
            )
          })
        ) : (
          <p className="max-lg:text-[12.5px] max-lg:text-b-ink-muted lg:text-xs lg:text-[#9C9188] italic">Itens indisponíveis</p>
        )}
      </div>

      {/* Linha Sutil de Resumo */}
      <div className="pt-2 max-lg:text-[12.5px] max-lg:font-semibold max-lg:text-b-ink-secondary lg:text-xs lg:text-[#6B6157] lg:font-medium">
        Pagamento: {paymentLabel} • Entrega: {freteText}
      </div>

      {/* Faixa de Avaliação se Entregue */}
      {!isCancelled && (
        <div className="mt-3 max-lg:rounded-[14px] max-lg:bg-b-cream max-lg:px-3 max-lg:py-2.5 lg:pt-2.5 lg:border-t lg:border-[#F5F2ED]">
          {feedbackRating ? (
            <div className="flex items-center justify-between max-lg:text-[13.5px] lg:text-xs">
              <span className="max-lg:font-bold max-lg:text-b-ink-secondary lg:font-semibold lg:text-[#6B6157]">Avaliação enviada</span>
              <div className="flex items-center gap-1 max-lg:bg-[#FFF0C2] max-lg:text-b-ink max-lg:font-black max-lg:px-2.5 max-lg:py-1 lg:bg-[#FEF8EC] lg:border lg:border-[#E3A008]/40 lg:px-2 lg:py-0.5 rounded-full lg:text-[#A16207] lg:font-bold">
                <Star className="w-3.5 h-3.5 fill-[#FFB800] text-[#FFB800]" />
                <span>{feedbackRating}</span>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between max-lg:text-[13.5px] lg:text-xs">
              <span className="max-lg:font-extrabold max-lg:text-b-ink lg:font-bold lg:text-[#1F1B16]">Avalie seu pedido</span>
              <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => onOpenFeedback(order, star)}
                    className="p-1 max-lg:p-1.5 lg:hover:scale-125 transition-transform max-lg:text-b-yellow lg:text-[#FFB800]"
                    aria-label={`Avaliar ${star} estrelas`}
                  >
                    <Star className="w-4 h-4 max-lg:w-5 max-lg:h-5 max-lg:text-b-cardboard lg:text-[#FFB800]" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Rodapé Duplo */}
      <div className="mt-3 pt-3 border-t max-lg:border-(--b-border) lg:border-[#F5F2ED] flex items-center justify-end gap-2.5">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            onHelp(order)
          }}
          className="max-lg:min-h-11 max-lg:px-[18px] max-lg:rounded-b-pill max-lg:border-[1.5px] max-lg:border-(--b-border) max-lg:bg-white max-lg:text-[13.5px] max-lg:font-extrabold max-lg:text-b-ink-secondary lg:px-4 lg:py-2 lg:rounded-xl border lg:border-[#ECE7E0] lg:hover:bg-gray-50 active:scale-95 lg:text-xs lg:font-bold lg:text-[#1F1B16] transition-all flex items-center gap-1.5"
        >
          <MessageSquare className="w-3.5 h-3.5 max-lg:text-b-ink-secondary lg:text-gray-500" />
          <span>Ajuda</span>
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            onReorder(order)
          }}
          className="max-lg:min-h-11 max-lg:px-[18px] max-lg:rounded-b-pill max-lg:bg-b-ink max-lg:text-b-yellow max-lg:text-[13.5px] lg:px-4 lg:py-2 lg:rounded-xl lg:bg-[#FEF8EC] lg:border lg:border-[#E3A008]/40 lg:hover:bg-[#E3A008] lg:hover:text-white active:scale-95 lg:text-xs font-extrabold lg:text-[#A16207] transition-all flex items-center gap-1.5"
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

  return (
    <div className="min-h-screen flex flex-col max-lg:bg-b-cream max-lg:font-b-body lg:bg-[#F7F4EF]">
      <MinimalHeader title="Pedidos" />

      <main className="flex-1 pb-24 lg:pb-12">
        <div className="container mx-auto px-4 max-w-2xl max-lg:pt-2 max-lg:pb-5 lg:py-5">
          {user && loadError && orders.length === 0 ? (
            <div role="alert" className="flex flex-col items-center justify-center py-16 text-center">
              <h2 className="text-xl font-black max-lg:font-b-display max-lg:text-b-ink lg:text-[#1F1B16] mb-2">{loadError}</h2>
              <p className="text-sm max-lg:text-b-ink-secondary max-lg:font-semibold lg:text-[#6B6157] mb-6 lg:font-medium">Verifique sua conexão e tente novamente.</p>
              <button
                type="button"
                onClick={() => user?.id && fetchOrders(user.id)}
                className="max-lg:bg-b-red max-lg:text-white max-lg:rounded-b-pill max-lg:shadow-b-card lg:bg-[#E3A008] lg:hover:bg-[#B5860A] lg:text-[#1F1B16] font-extrabold px-8 py-3.5 lg:rounded-xl transition-all lg:shadow-md active:scale-95"
              >
                Tentar novamente
              </button>
            </div>
          ) : !user || orders.length === 0 ? (
            /* Estado Vazio Idêntico ao App Mobile */
            <ScrollReveal className="flex flex-col items-center justify-center py-12 lg:py-20 text-center">
              <img
                src="/assets/batatadormindo.png"
                alt="Poxa, você não tem nenhum pedido"
                className="w-48 h-48 object-contain mx-auto mb-4"
              />
              <h2 className="text-xl font-black max-lg:font-b-display max-lg:text-[22px] max-lg:leading-7 max-lg:text-b-ink lg:text-[#1F1B16] text-center mb-2">
                Poxa, você não tem nenhum pedido
              </h2>
              <p className="text-sm max-lg:text-b-ink-secondary max-lg:font-semibold lg:text-[#6B6157] text-center max-w-sm mb-6 lg:font-medium">
                Seus pedidos vão aparecer aqui quando você fizer. Que tal aproveitar as ofertas pra pedir agora?
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => router.push("/cardapio")}
                  className="w-full sm:w-auto max-lg:bg-b-red max-lg:text-white max-lg:rounded-b-pill max-lg:shadow-b-card lg:bg-[#E3A008] lg:hover:bg-[#B5860A] lg:text-[#1F1B16] font-extrabold px-8 py-3.5 lg:rounded-xl transition-all lg:shadow-md active:scale-95"
                >
                  Fazer pedido
                </button>
                {!user && (
                  <button
                    type="button"
                    onClick={() => router.push("/login?returnUrl=/pedidos")}
                    className="w-full sm:w-auto max-lg:border-[1.5px] max-lg:border-b-red max-lg:text-b-red max-lg:bg-white max-lg:rounded-b-pill lg:border lg:border-[#E3A008] lg:text-[#E3A008] lg:hover:bg-[#E3A008]/10 font-extrabold px-6 py-3.5 lg:rounded-xl transition-all"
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
                  <h2 className="max-lg:font-b-display max-lg:text-[21px] max-lg:leading-[26px] max-lg:tracking-[-0.2px] max-lg:text-b-ink lg:text-xs font-black lg:text-[#6B6157] lg:uppercase lg:tracking-wider px-1">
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
                  <h2 className="max-lg:font-b-display max-lg:text-[21px] max-lg:leading-[26px] max-lg:tracking-[-0.2px] max-lg:text-b-ink lg:text-xs font-black lg:text-[#6B6157] lg:uppercase lg:tracking-wider px-1">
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
