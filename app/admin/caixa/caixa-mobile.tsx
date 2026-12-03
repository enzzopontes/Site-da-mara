"use client"

import {
  ChevronDown,
  ChevronUp,
  Download,
  Eye,
  EyeOff,
  MessageCircle,
  Receipt,
  RefreshCw,
  Trash2,
  WifiOff,
} from "lucide-react"
import { useEffect, useState } from "react"
import {
  AdminButton,
  AdminChips,
  AdminEmptyState,
  AdminErrorBanner,
  AdminHeader,
  AdminHeaderAction,
  AdminPill,
  AdminScreen,
  AdminSectionTitle,
  AdminSkeleton,
  AdminStatCard,
  GlassCard,
  adminButtonClass,
  adminFocus,
} from "@/components/admin/admin-kit"
import { AdminSheet, AdminSheetBlock, AdminSheetButton } from "@/components/admin/admin-sheet"
import { AdminListSkeleton } from "@/components/admin/admin-screen-skeleton"
import { formatBRL, getWhatsAppUrl } from "@/components/admin/admin-format"
import type { DailySales, Order } from "@/lib/orders-manager"
import { cn } from "@/lib/utils"

export type CaixaDateFilter = "all" | "7d" | "30d" | "today"

export interface PaymentBreakdown {
  pix: number
  dinheiro: number
  cartao: number
  outros: number
  total: number
  ticket: number
  discounts: number
  count: number
  cancelledCount: number
}

const HIDDEN = "••••"

const FILTERS: { value: CaixaDateFilter; label: string }[] = [
  { value: "today", label: "Hoje" },
  { value: "7d", label: "7 dias" },
  { value: "30d", label: "30 dias" },
  { value: "all", label: "Tudo" },
]

const STATUS_LABEL: Record<string, string> = {
  awaiting_payment: "Aguardando Pix",
  pending: "Pendente",
  preparing: "Em preparo",
  ready: "Pronto",
  out_for_delivery: "Em rota",
  delivered: "Entregue",
  cancelled: "Cancelado",
}

const dayLabel = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Date(`${date}T12:00:00`).toLocaleDateString("pt-BR", options)

const timeLabel = (order: Order) =>
  new Date(order.createdAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })

function PaymentCard({ title, breakdown, show }: { title: string; breakdown: PaymentBreakdown; show: boolean }) {
  const rows = [
    { label: "Pix", value: breakdown.pix, bar: "bg-[#14B8A6]" },
    { label: "Cartão", value: breakdown.cartao, bar: "bg-[#2563EB]" },
    { label: "Dinheiro", value: breakdown.dinheiro, bar: "bg-[#15803D]" },
    ...(breakdown.outros > 0 ? [{ label: "Outros", value: breakdown.outros, bar: "bg-[#9C9188]" }] : []),
  ]
  return (
    <GlassCard>
      <h2 className="text-[14px] font-extrabold">{title}</h2>
      {rows.map((row) => {
        const percent = breakdown.total > 0 ? (row.value / breakdown.total) * 100 : 0
        return (
          <div key={row.label} className="flex flex-col gap-1.5">
            <div className="flex justify-between gap-3 text-[13px]">
              <span className="font-bold">{row.label}</span>
              <span className="font-semibold tabular-nums text-[#6B6157]">
                {show ? formatBRL(row.value) : HIDDEN} · {percent.toFixed(0)}%
              </span>
            </div>
            <div aria-hidden className="h-2 overflow-hidden rounded-full bg-[#1F1B16]/[0.07]">
              <div className={cn("h-full rounded-full", row.bar)} style={{ width: `${percent}%` }} />
            </div>
          </div>
        )
      })}
    </GlassCard>
  )
}

export function CaixaMobile({
  loaded,
  loadError,
  refreshing,
  onRefresh,
  onExport,
  filter,
  onFilterChange,
  showRevenue,
  onToggleRevenue,
  metrics,
  stats,
  days,
  todayKey,
  todayOrders,
  expandedDate,
  onToggleDate,
  dateOrders,
  loadingOrders,
  getBreakdown,
  onOrderClick,
  onDeleteClick,
}: {
  loaded: boolean
  loadError: boolean
  refreshing: boolean
  onRefresh: () => void
  onExport: () => void
  filter: CaixaDateFilter
  onFilterChange: (filter: CaixaDateFilter) => void
  showRevenue: boolean
  onToggleRevenue: () => void
  metrics: { totalRevenue: number; totalCompleted: number; avgTicket: number }
  stats: { totalOrders: number; pendingOrders: number; completedOrders: number; totalSales: number }
  days: DailySales[]
  todayKey: string
  todayOrders: Order[] | undefined
  expandedDate: string | null
  onToggleDate: (date: string) => void
  dateOrders: Record<string, Order[]>
  loadingOrders: string | null
  getBreakdown: (orders: Order[]) => PaymentBreakdown
  onOrderClick: (order: Order) => void
  onDeleteClick: (e: React.MouseEvent, order: Order) => void
}) {
  const [offline, setOffline] = useState(false)
  useEffect(() => {
    const sync = () => setOffline(!navigator.onLine)
    sync()
    window.addEventListener("online", sync)
    window.addEventListener("offline", sync)
    return () => {
      window.removeEventListener("online", sync)
      window.removeEventListener("offline", sync)
    }
  }, [])

  const money = (value: number) => (showRevenue ? formatBRL(value) : HIDDEN)
  const todayTicket = stats.completedOrders > 0 ? stats.totalSales / stats.completedOrders : 0

  return (
    <AdminScreen
      header={
        <AdminHeader
          kicker={refreshing ? "Sincronizando..." : "Fechamento diário"}
          title="Caixa"
          action={
            <>
              <AdminHeaderAction icon={Download} label="Exportar CSV" onClick={onExport} />
              <AdminHeaderAction
                icon={RefreshCw}
                label="Atualizar dados"
                onClick={() => {
                  if (!refreshing) onRefresh()
                }}
                className={refreshing ? "[&>svg]:animate-spin" : undefined}
              />
            </>
          }
        />
      }
    >
      {offline && (
        <div role="status" className="flex items-start gap-3 rounded-[18px] border border-[#E3A008]/30 bg-[#E3A008]/10 p-3.5">
          <WifiOff aria-hidden className="h-5 w-5 shrink-0 text-[#A16207]" />
          <p className="text-[12px] font-semibold">Você está offline. Os valores exibidos podem estar desatualizados.</p>
        </div>
      )}
      {loadError && (
        <AdminErrorBanner
          title="Não foi possível carregar os dados financeiros"
          description="Verifique sua conexão e tente novamente. Os valores exibidos podem estar desatualizados."
          onRetry={onRefresh}
        />
      )}
      <AdminChips ariaLabel="Período de análise" options={FILTERS} value={filter} onChange={onFilterChange} />

      {!loaded ? (
        <>
          <AdminSkeleton className="h-[160px] w-full rounded-[28px]" />
          <AdminListSkeleton count={3} />
        </>
      ) : (
        <>
          <section className="flex flex-col gap-3 rounded-[28px] border border-[#FFC53D]/35 bg-gradient-to-br from-[#2A2119] to-[#4A2A12] p-5 text-white shadow-[0_18px_40px_rgba(90,48,0,0.3)]">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-[12px] font-semibold text-[#D9CBB8]">Faturamento no período</h2>
              <button
                type="button"
                onClick={onToggleRevenue}
                aria-label={showRevenue ? "Ocultar valores" : "Mostrar valores"}
                className={cn("-m-2 flex h-11 w-11 items-center justify-center rounded-full text-[#FFC53D]", adminFocus)}
              >
                {showRevenue ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>
            <p className="break-words text-[40px] font-extrabold leading-none tabular-nums">{money(metrics.totalRevenue)}</p>
            <p className="text-[12px] font-semibold text-[#86EFAC]">
              Volume entregue · {metrics.totalCompleted} pedidos
            </p>
            <p className="-mt-2 text-[12px] font-semibold text-[#D9CBB8]">
              Ticket médio consolidado · {money(metrics.avgTicket)}
            </p>
          </section>

          <div className="grid grid-cols-2 gap-3">
            <AdminStatCard label="Pedidos hoje" value={stats.totalOrders} detail={`${stats.pendingOrders} pendentes`} />
            <AdminStatCard
              label="Entregues hoje"
              tone="green"
              value={stats.completedOrders}
              detail={
                stats.totalOrders > 0
                  ? `${Math.round((stats.completedOrders / stats.totalOrders) * 100)}% de sucesso`
                  : "Aguardando"
              }
            />
            <AdminStatCard label="Ticket médio hoje" value={money(todayTicket)} detail="Por pedido entregue" />
            <AdminStatCard label="Faturamento bruto" value={money(stats.totalSales)} detail="Vendas concluídas hoje" />
          </div>

          {todayOrders && (
            <PaymentCard title="Formas de pagamento · hoje" breakdown={getBreakdown(todayOrders)} show={showRevenue} />
          )}

          <div className="flex items-center justify-between gap-3">
            <AdminSectionTitle title="Fechamentos" />
            <span className="text-[12px] font-bold text-[#A16207]">
              {days.length} {days.length === 1 ? "dia" : "dias"}
            </span>
          </div>

          {days.length === 0 ? (
            <GlassCard>
              <AdminEmptyState
                icon={Receipt}
                title="Nenhum fechamento no período"
                description="Altere os filtros acima ou aguarde novos pedidos serem marcados como entregues."
                action={
                  filter !== "all" ? (
                    <AdminButton variant="ghost" onClick={() => onFilterChange("all")}>
                      Ver todo o período
                    </AdminButton>
                  ) : undefined
                }
              />
            </GlassCard>
          ) : (
            <ul className="flex flex-col gap-3">
              {days.map((day) => {
                const expanded = expandedDate === day.date
                const orders = dateOrders[day.date]
                const breakdown = expanded && orders ? getBreakdown(orders) : null
                return (
                  <li key={day.date} className="flex flex-col gap-3">
                    <GlassCard padded={false}>
                      <button
                        type="button"
                        onClick={() => onToggleDate(day.date)}
                        aria-expanded={expanded}
                        className={cn("flex w-full items-center gap-3 rounded-[22px] p-4 text-left", adminFocus)}
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block text-[14px] font-extrabold">
                            {day.date === todayKey ? "Hoje, " : ""}
                            {dayLabel(day.date, { day: "2-digit", month: "2-digit" })}
                            <span className="font-medium text-[#9C9188]"> · {dayLabel(day.date, { weekday: "short" })}</span>
                          </span>
                          <span className="block text-[12px] font-medium text-[#6B6157]">
                            {day.count} {day.count === 1 ? "pedido" : "pedidos"} · Méd{" "}
                            {money(day.count > 0 ? day.total / day.count : 0)}
                          </span>
                        </span>
                        <span className="text-[14px] font-extrabold tabular-nums">{money(day.total)}</span>
                        {expanded ? (
                          <ChevronUp aria-hidden className="h-4 w-4 shrink-0 text-[#9C9188]" />
                        ) : (
                          <ChevronDown aria-hidden className="h-4 w-4 shrink-0 text-[#9C9188]" />
                        )}
                      </button>
                    </GlassCard>

                    {expanded &&
                      (loadingOrders === day.date ? (
                        <div role="status" aria-label="Carregando pedidos do dia">
                          <AdminSkeleton className="h-[72px] w-full rounded-[18px]" />
                        </div>
                      ) : !orders ? (
                        <AdminErrorBanner
                          title="Não foi possível carregar os pedidos do dia"
                          description="Feche e abra o dia para tentar novamente."
                        />
                      ) : (
                        <>
                          {breakdown && <PaymentCard title="Formas de pagamento do dia" breakdown={breakdown} show={showRevenue} />}
                          <p className="px-1 text-[11px] font-bold text-[#6B6157]">Pedidos detalhados ({orders.length})</p>
                          {orders.map((order) => (
                            <GlassCard key={order.id} padded={false} className="flex items-center gap-1 rounded-[18px] pr-1.5">
                              <button
                                type="button"
                                onClick={() => onOrderClick(order)}
                                className={cn("flex min-w-0 flex-1 items-center gap-3 rounded-[18px] p-3 text-left", adminFocus)}
                              >
                                <span className="min-w-0 flex-1">
                                  <span className="block break-words text-[13px] font-extrabold">
                                    #{order.orderNumber} · {order.customerName}
                                  </span>
                                  <span className="block text-[11px] font-medium text-[#6B6157]">
                                    {timeLabel(order)} · {(order.paymentMethod || "Dinheiro").toUpperCase()} ·{" "}
                                    {order.deliveryType === "delivery" ? "Entrega" : "Retirada"}
                                  </span>
                                </span>
                                <span className="shrink-0 text-right">
                                  <span className="block text-[13px] font-extrabold tabular-nums">{formatBRL(order.total)}</span>
                                  {order.discountAmount ? (
                                    <span className="block text-[10px] font-bold text-[#15803D]">
                                      Desc. -{formatBRL(order.discountAmount)}
                                    </span>
                                  ) : null}
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={(e) => onDeleteClick(e, order)}
                                aria-label={`Excluir pedido ${order.orderNumber ?? ""}`}
                                className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] text-[#C1440E]", adminFocus)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </GlassCard>
                          ))}
                        </>
                      ))}
                  </li>
                )
              })}
            </ul>
          )}
        </>
      )}
    </AdminScreen>
  )
}

function Line({ label, value }: { label: React.ReactNode; value: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-3 text-[13px]">
      <span className="min-w-0 break-words font-medium text-[#6B6157]">{label}</span>
      <span className="max-w-[65%] break-words text-right font-bold">{value}</span>
    </div>
  )
}

/** Detalhe de um pedido do fechamento (popup P14). */
export function CaixaOrderSheet({
  open,
  onOpenChange,
  order,
  troco,
  onDelete,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  order: Order | null
  troco: string | null
  onDelete: (e: React.MouseEvent, order: Order) => void
}) {
  const delivery = order?.deliveryType === "delivery"
  const whatsappUrl = order ? getWhatsAppUrl(order.customerPhone, order.customerName, order.orderNumber) : null

  return (
    <AdminSheet
      open={open}
      onOpenChange={onOpenChange}
      title={`Pedido #${order?.orderNumber ?? ""}`}
      subtitle={`${STATUS_LABEL[order?.status ?? ""] || order?.status || ""} · ${delivery ? "Entrega" : "Retirada no balcão"}`}
      footer={
        order ? (
          <AdminSheetButton variant="ghost" className="text-[#C1440E]" onClick={(e) => onDelete(e, order)}>
            Excluir pedido do caixa
          </AdminSheetButton>
        ) : undefined
      }
    >
      {order && (
        <>
          {whatsappUrl && (
            <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className={adminButtonClass("ghost", "shrink-0")}>
              <MessageCircle aria-hidden className="h-4 w-4" /> WhatsApp
            </a>
          )}
          <AdminSheetBlock>
            <Line label="Cliente" value={order.customerName} />
            <Line label="Telefone" value={order.customerPhone} />
            <Line label="Horário" value={timeLabel(order)} />
            <Line label="Endereço" value={order.address} />
            <Line label="Pagamento" value={(order.paymentMethod || "Dinheiro").toUpperCase()} />
            {troco && <Line label="Troco para" value={`R$ ${troco}`} />}
          </AdminSheetBlock>
          <AdminSheetBlock>
            {order.items.map((item, i) => {
              const adicsTotal = (item.adicionais || []).reduce(
                (s: number, a: any) => s + Number(a.price || a.preco || 0) * Number(a.quantity || 1),
                0,
              )
              return (
                <div key={i} className="flex flex-col gap-1">
                  <Line
                    label={`${item.quantity}× ${item.name}`}
                    value={formatBRL((Number(item.price || 0) + adicsTotal) * Number(item.quantity || 1))}
                  />
                  {item.pastaType && <p className="pl-2 text-[11px] font-bold text-[#A16207]">Tipo: {item.pastaType}</p>}
                  {item.adicionais?.map((a: any, j: number) => {
                    const price = Number(a.price || a.preco || 0)
                    const qty = Number(a.quantity || 1)
                    return (
                      <p key={j} className="pl-2 text-[11px] font-medium text-[#6B6157]">
                        + {qty}× {a.name || a.nome} {price > 0 ? `(+ ${formatBRL(price * qty)})` : ""}
                      </p>
                    )
                  })}
                </div>
              )
            })}
            {order.notes && <Line label="Observações" value={order.notes} />}
          </AdminSheetBlock>
          <AdminSheetBlock>
            <Line label="Subtotal" value={formatBRL((order.total || 0) + (order.discountAmount || 0))} />
            <Line
              label={order.discountAmount ? `Desconto (${order.couponCode || "Cupom"})` : "Desconto"}
              value={order.discountAmount ? `- ${formatBRL(order.discountAmount)}` : formatBRL(0)}
            />
            <Line label="Total liquidado" value={formatBRL(order.total)} />
          </AdminSheetBlock>
        </>
      )}
    </AdminSheet>
  )
}
