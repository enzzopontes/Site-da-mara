"use client"

// Caixa & Financeiro a partir de 1024px, no mesmo estilo "vidro claro" de Pedidos e Cardápio
// (SPEC-desktop.md). Só apresentação: carga, poll e exclusão continuam na página (page.tsx).

import type { MouseEvent } from "react"
import {
  Banknote,
  Calendar,
  CheckCircle,
  ChevronRight,
  CreditCard,
  Download,
  Eye,
  EyeOff,
  MapPin,
  MousePointerClick,
  Package,
  Phone,
  QrCode,
  Receipt,
  RefreshCw,
  Trash2,
  Wallet,
} from "lucide-react"
import {
  DesktopButton,
  DesktopCard,
  DesktopCardTitle,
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
  desktopCardClass,
  desktopFocus,
  type DesktopTone,
} from "@/components/admin/admin-desktop-kit"
import { AdminSkeleton } from "@/components/admin/admin-kit"
import { formatBRL } from "@/components/admin/admin-format"
import type { DailySales, Order } from "@/lib/orders-manager"
import { cn } from "@/lib/utils"

type DateFilter = "all" | "7d" | "30d" | "today"

interface Breakdown {
  pix: number
  dinheiro: number
  cartao: number
  outros: number
  total: number
  ticket: number
  discounts: number
  count: number
  cancelledCount: number
  pixPercent: number
  dinheiroPercent: number
}

const HIDDEN = "••••"

const longDate = (date: string) =>
  new Date(date + "T12:00:00").toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })

const timeOf = (order: Order) =>
  new Date(order.createdAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })

export function CaixaDesktop({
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
  expandedDate,
  onToggleDate,
  dateOrders,
  loadingOrders,
  breakdown,
  onOrderClick,
  onDeleteClick,
}: {
  loaded: boolean
  loadError: boolean
  refreshing: boolean
  onRefresh: () => void
  onExport: () => void
  filter: DateFilter
  onFilterChange: (filter: DateFilter) => void
  showRevenue: boolean
  onToggleRevenue: () => void
  metrics: { totalRevenue: number; totalCompleted: number; avgTicket: number }
  stats: { totalOrders: number; pendingOrders: number; preparingOrders: number; completedOrders: number; totalSales: number }
  days: DailySales[]
  todayKey: string
  expandedDate: string | null
  onToggleDate: (date: string) => void
  dateOrders: Record<string, Order[]>
  loadingOrders: string | null
  breakdown: Breakdown | null
  onOrderClick: (order: Order) => void
  onDeleteClick: (e: MouseEvent, order: Order) => void
}) {
  const money = (value: number) => (showRevenue ? formatBRL(value) : HIDDEN)
  const todayTicket = stats.completedOrders > 0 ? stats.totalSales / stats.completedOrders : 0
  const selectedDay = days.find((d) => d.date === expandedDate) ?? null

  return (
    <DesktopPage>
      <DesktopPageHeader
        kicker="Fechamento diário"
        title="Caixa & Financeiro"
        subtitle="Controle de faturamento, conciliação e fechamento diário"
        actions={
          <>
            <DesktopButton variant="ghost" onClick={onToggleRevenue} aria-pressed={!showRevenue}>
              {showRevenue ? <EyeOff aria-hidden className="h-4 w-4" /> : <Eye aria-hidden className="h-4 w-4" />}
              {showRevenue ? "Ocultar valores" : "Mostrar valores"}
            </DesktopButton>
            <DesktopButton variant="ghost" onClick={onExport}>
              <Download aria-hidden className="h-4 w-4" />
              Exportar CSV
            </DesktopButton>
            <DesktopButton onClick={onRefresh} disabled={refreshing}>
              <RefreshCw aria-hidden className={cn("h-4 w-4", refreshing && "animate-spin")} />
              {refreshing ? "Sincronizando..." : "Atualizar dados"}
            </DesktopButton>
          </>
        }
      />

      {loadError && (
        <DesktopNotice
          tone="error"
          title="Não foi possível carregar os dados financeiros"
          description="Verifique sua conexão e tente novamente. Os valores exibidos podem estar desatualizados."
          onRetry={refreshing ? undefined : onRefresh}
        />
      )}

      {!loaded ? (
        <div aria-busy="true" aria-label="Carregando dados financeiros" className="flex flex-col gap-5">
          <div className="grid grid-cols-4 gap-5">
            {Array.from({ length: 4 }).map((_, i) => (
              <AdminSkeleton key={i} className="h-[118px] rounded-[22px]" />
            ))}
          </div>
          <AdminSkeleton className="h-[168px] rounded-[22px]" />
          <div className="grid grid-cols-12 gap-5">
            <AdminSkeleton className="col-span-5 h-[420px] rounded-[22px]" />
            <AdminSkeleton className="col-span-7 h-[420px] rounded-[22px]" />
          </div>
        </div>
      ) : (
        <>
          {/* Hoje */}
          <div className="grid grid-cols-4 gap-5">
            <DesktopStatCard
              label="Pedidos hoje"
              value={stats.totalOrders}
              detail={`${stats.pendingOrders} pendentes`}
              icon={Package}
              iconTone="blue"
            />
            <DesktopStatCard
              label="Entregues hoje"
              value={stats.completedOrders}
              detail={
                stats.totalOrders > 0
                  ? `${Math.round((stats.completedOrders / stats.totalOrders) * 100)}% de sucesso`
                  : "Aguardando"
              }
              icon={CheckCircle}
              iconTone="green"
            />
            <DesktopStatCard
              label="Ticket médio hoje"
              value={money(todayTicket)}
              detail="Por pedido entregue"
              icon={Receipt}
              iconTone="purple"
            />
            <DesktopStatCard
              label="Faturamento bruto"
              value={money(stats.totalSales)}
              detail="Vendas concluídas"
              icon={Wallet}
              iconTone="amber"
              valueTone="red"
            />
          </div>

          {/* Período */}
          <DesktopCard>
            <DesktopCardTitle
              title="Período de análise"
              subtitle="Consolidado dos fechamentos no intervalo escolhido"
              aside={
                <DesktopChips
                  ariaLabel="Período de análise"
                  value={filter}
                  onChange={onFilterChange}
                  options={[
                    { value: "today", label: "Hoje" },
                    { value: "7d", label: "Últimos 7 dias" },
                    { value: "30d", label: "Últimos 30 dias" },
                    { value: "all", label: "Todo o período" },
                  ]}
                />
              }
            />
            <div className="grid grid-cols-3 divide-x divide-[#E3A008]/25 rounded-[18px] border border-[#E3A008]/35 bg-[#E3A008]/[0.08]">
              <PeriodMetric label="Receita acumulada" value={money(metrics.totalRevenue)} detail="Total apurado no intervalo selecionado" strong />
              <PeriodMetric
                label="Volume entregue"
                value={
                  <>
                    {metrics.totalCompleted} <span className="text-[13px] font-semibold text-[#6B6157]">pedidos</span>
                  </>
                }
                detail="Concluídos com sucesso"
              />
              <PeriodMetric label="Ticket médio consolidado" value={money(metrics.avgTicket)} detail="Média geral por pedido" />
            </div>
          </DesktopCard>

          {/* Fechamentos: lista + detalhe do dia */}
          <div className="grid grid-cols-12 items-start gap-5">
            <DesktopCard padded={false} className="col-span-5 flex max-h-[680px] flex-col overflow-hidden">
              <div className="flex shrink-0 items-center justify-between gap-3 px-5 pb-2 pt-4">
                <h2 className="flex items-center gap-2 text-[15px] font-extrabold text-[#1F1B16]">
                  <Calendar aria-hidden className="h-4 w-4 text-[#A16207]" />
                  Fechamentos diários de caixa
                </h2>
                <span className="text-[12px] font-medium text-[#9C9188] tabular-nums">
                  {days.length} {days.length === 1 ? "dia listado" : "dias listados"}
                </span>
              </div>
              {days.length === 0 ? (
                <div className="p-5">
                  <DesktopEmptyState
                    icon={Receipt}
                    title="Nenhum fechamento no período"
                    description="Altere o período acima ou aguarde novos pedidos serem marcados como entregues."
                    action={
                      filter !== "all" ? (
                        <DesktopButton variant="ghost" onClick={() => onFilterChange("all")}>
                          Ver todo o período
                        </DesktopButton>
                      ) : undefined
                    }
                  />
                </div>
              ) : (
                <ul aria-label="Dias" className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto overscroll-contain px-3 pb-3">
                  {days.map((day) => {
                    const selected = expandedDate === day.date
                    const ticket = day.count > 0 ? day.total / day.count : 0
                    return (
                      <li key={day.date}>
                        <button
                          type="button"
                          onClick={() => onToggleDate(day.date)}
                          aria-pressed={selected}
                          className={cn(
                            "flex w-full items-center gap-3 rounded-[18px] border-[1.5px] px-3.5 py-3 text-left transition-colors duration-150",
                            selected
                              ? "border-[#E3A008]/45 bg-[#E3A008]/10 shadow-[0_6px_16px_rgba(227,160,8,0.12)]"
                              : "border-transparent hover:bg-white/80",
                            desktopFocus,
                          )}
                        >
                          <DesktopIconChip icon={Calendar} tone={selected ? "amber" : "neutral"} />
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center gap-2">
                              <span className="truncate text-[14px] font-extrabold capitalize text-[#1F1B16]">{longDate(day.date)}</span>
                              {day.date === todayKey && <DesktopPill tone="amber">Hoje</DesktopPill>}
                            </span>
                            <span className="block truncate text-[12px] font-medium text-[#6B6157] tabular-nums">
                              {day.count} {day.count === 1 ? "pedido finalizado" : "pedidos finalizados"} · Ticket médio: {money(ticket)}
                            </span>
                          </span>
                          <span className="shrink-0 text-right">
                            <span className="block text-[10px] font-bold uppercase tracking-[0.04em] text-[#9C9188]">Fechamento do dia</span>
                            <span className="block text-[16px] font-extrabold text-[#1F1B16] tabular-nums">{money(day.total)}</span>
                          </span>
                          <ChevronRight aria-hidden className={cn("h-4 w-4 shrink-0 text-[#9C9188]", selected && "text-[#A16207]")} />
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}
            </DesktopCard>

            <div className={cn(desktopCardClass, "sticky top-0 col-span-7 flex max-h-[680px] flex-col overflow-y-auto overscroll-contain")}>
              {selectedDay ? (
                <DayDetail
                  day={selectedDay}
                  isToday={selectedDay.date === todayKey}
                  orders={dateOrders[selectedDay.date]}
                  loading={loadingOrders === selectedDay.date}
                  breakdown={breakdown}
                  money={money}
                  onOrderClick={onOrderClick}
                  onDeleteClick={onDeleteClick}
                />
              ) : (
                <div className="flex min-h-[320px] flex-1 items-center justify-center p-6">
                  <DesktopEmptyState
                    icon={MousePointerClick}
                    title="Nenhum dia selecionado"
                    description="Escolha um fechamento na lista para ver formas de pagamento e pedidos do dia."
                    className="w-full"
                  />
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </DesktopPage>
  )
}

function PeriodMetric({ label, value, detail, strong }: { label: string; value: React.ReactNode; detail: string; strong?: boolean }) {
  return (
    <div className="flex min-w-0 flex-col gap-1 px-5 py-4">
      <span className="text-[11px] font-bold uppercase tracking-[0.04em] text-[#A16207]">{label}</span>
      <span className={cn("truncate text-[26px] font-extrabold leading-tight tracking-[-0.01em] tabular-nums", strong ? "text-[#C1440E]" : "text-[#1F1B16]")}>
        {value}
      </span>
      <span className="text-[12px] font-medium text-[#6B6157]">{detail}</span>
    </div>
  )
}

function PaymentTile({ icon, tone, label, value, detail }: { icon: typeof QrCode; tone: DesktopTone; label: string; value: string; detail: string }) {
  return (
    <div className="flex items-center gap-3 rounded-[18px] border border-[#ECE7E0] bg-white/90 p-3.5">
      <DesktopIconChip icon={icon} tone={tone} />
      <div className="min-w-0">
        <p className="text-[10px] font-bold uppercase tracking-[0.04em] text-[#9C9188]">{label}</p>
        <p className="truncate text-[16px] font-extrabold text-[#1F1B16] tabular-nums">{value}</p>
        <p className="text-[11px] font-bold text-[#6B6157]">{detail}</p>
      </div>
    </div>
  )
}

function DayDetail({
  day,
  isToday,
  orders,
  loading,
  breakdown,
  money,
  onOrderClick,
  onDeleteClick,
}: {
  day: DailySales
  isToday: boolean
  orders: Order[] | undefined
  loading: boolean
  breakdown: Breakdown | null
  money: (value: number) => string
  onOrderClick: (order: Order) => void
  onDeleteClick: (e: MouseEvent, order: Order) => void
}) {
  return (
    <section aria-label={`Fechamento de ${longDate(day.date)}`} className="flex flex-col gap-4 p-6">
      <div className="flex items-start justify-between gap-4 border-b border-[#ECE7E0] pb-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="truncate text-[22px] font-extrabold capitalize leading-tight text-[#1F1B16]">{longDate(day.date)}</h2>
            {isToday && <DesktopPill tone="amber">Hoje</DesktopPill>}
          </div>
          <p className="mt-0.5 text-[13px] font-medium text-[#6B6157] tabular-nums">
            {day.count} {day.count === 1 ? "pedido finalizado" : "pedidos finalizados"}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-[10px] font-bold uppercase tracking-[0.04em] text-[#9C9188]">Fechamento do dia</p>
          <p className="text-[28px] font-extrabold leading-none tracking-[-0.01em] text-[#C1440E] tabular-nums">{money(day.total)}</p>
        </div>
      </div>

      {loading ? (
        <div aria-busy="true" aria-label="Carregando pedidos do dia" className="flex flex-col gap-3">
          <div className="grid grid-cols-3 gap-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <AdminSkeleton key={i} className="h-[82px] rounded-[18px]" />
            ))}
          </div>
          {Array.from({ length: 4 }).map((_, i) => (
            <AdminSkeleton key={i} className="h-16 rounded-[18px]" />
          ))}
        </div>
      ) : (
        <>
          {breakdown && (
            <div className="grid grid-cols-3 gap-3">
              <PaymentTile icon={QrCode} tone="teal" label="Total PIX" value={money(breakdown.pix)} detail={`${breakdown.pixPercent.toFixed(0)}% das vendas`} />
              <PaymentTile
                icon={Banknote}
                tone="green"
                label="Total dinheiro"
                value={money(breakdown.dinheiro)}
                detail={`${breakdown.dinheiroPercent.toFixed(0)}% das vendas`}
              />
              <PaymentTile
                icon={CreditCard}
                tone="blue"
                label="Cartão & outros"
                value={money(breakdown.cartao + breakdown.outros)}
                detail="Conciliação direta"
              />
            </div>
          )}

          <h3 className="text-[11px] font-bold uppercase tracking-[0.04em] text-[#6B6157]">
            Pedidos detalhados ({orders?.length || 0})
          </h3>
          {!orders || orders.length === 0 ? (
            <DesktopEmptyState
              icon={Receipt}
              title={orders ? "Nenhum pedido neste dia" : "Pedidos do dia indisponíveis"}
              description={orders ? "Os pedidos aparecem aqui assim que forem registrados." : "Clique no dia de novo para tentar carregar."}
            />
          ) : (
            <ul className="flex flex-col gap-2">
              {orders.map((order) => (
                <li key={order.id} className="flex items-center gap-2 rounded-[18px] border border-[#ECE7E0] bg-white/90 pr-2 transition-colors hover:border-[#E3A008]/40">
                  <button
                    type="button"
                    onClick={() => onOrderClick(order)}
                    className={cn("flex min-h-16 min-w-0 flex-1 items-center gap-3 rounded-[18px] px-3.5 py-2.5 text-left", desktopFocus)}
                  >
                    <span className="flex h-10 min-w-10 shrink-0 items-center justify-center rounded-[12px] bg-[#1F1B16]/[0.05] px-1.5 text-[12px] font-extrabold text-[#6B6157] tabular-nums">
                      #{order.orderNumber}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-bold text-[#1F1B16]">{order.customerName}</span>
                      <span className="block truncate text-[12px] font-medium text-[#6B6157] tabular-nums">
                        {timeOf(order)} · {(order.paymentMethod || "Dinheiro").toUpperCase()} · {order.deliveryType === "delivery" ? "Entrega" : "Retirada"}
                      </span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="block text-[14px] font-extrabold text-[#1F1B16] tabular-nums">{formatBRL(order.total)}</span>
                      {order.discountAmount ? (
                        <span className="block text-[11px] font-bold text-[#15803D] tabular-nums">Desc. -{formatBRL(order.discountAmount)}</span>
                      ) : null}
                    </span>
                  </button>
                  <DesktopButton
                    variant="danger"
                    icon
                    aria-label={`Excluir pedido #${order.orderNumber}`}
                    title="Excluir pedido"
                    onClick={(e) => onDeleteClick(e, order)}
                  >
                    <Trash2 aria-hidden className="h-4 w-4" />
                  </DesktopButton>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Modal de detalhes do pedido                                         */
/* ------------------------------------------------------------------ */

const ORDER_STATUS: Record<string, { label: string; tone: DesktopTone }> = {
  delivered: { label: "Entregue", tone: "green" },
  cancelled: { label: "Cancelado", tone: "red" },
  pending: { label: "Pendente", tone: "red" },
  preparing: { label: "Em preparo", tone: "amber" },
  ready: { label: "Pronto", tone: "purple" },
  out_for_delivery: { label: "Em rota", tone: "blue" },
  awaiting_payment: { label: "Aguardando Pix", tone: "amber" },
}

export function CaixaOrderDesktopContent({
  order,
  troco,
  onClose,
  onDelete,
}: {
  order: Order | null
  troco: string | null
  onClose: () => void
  onDelete: (e: MouseEvent, order: Order) => void
}) {
  const status = order ? ORDER_STATUS[order.status] ?? { label: order.status, tone: "neutral" as DesktopTone } : null

  return (
    <DesktopModalContent
      width={640}
      title={`Pedido #${order?.orderNumber ?? ""}`}
      subtitle={order?.deliveryType === "delivery" ? "Entrega em domicílio" : "Retirada no balcão"}
      footer={
        <>
          {order && (
            <DesktopModalButton variant="ghost" className="mr-auto text-[#C1440E]" onClick={(e) => onDelete(e, order)}>
              <Trash2 aria-hidden className="h-4 w-4" />
              Excluir pedido
            </DesktopModalButton>
          )}
          <DesktopModalButton variant="ghost" onClick={onClose}>
            Fechar detalhes
          </DesktopModalButton>
        </>
      }
    >
      {order && status && (
        <>
          <div className="flex items-center gap-2">
            <DesktopPill tone={status.tone}>{status.label}</DesktopPill>
            <span className="text-[12px] font-medium text-[#6B6157] tabular-nums">{timeOf(order)}</span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex items-start gap-3 rounded-[18px] border border-[#ECE7E0] bg-white/90 p-3.5">
              <DesktopIconChip icon={Phone} tone="neutral" size={32} />
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.04em] text-[#9C9188]">WhatsApp / telefone</p>
                <p className="break-words text-[13px] font-bold text-[#1F1B16]">{order.customerPhone}</p>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-[18px] border border-[#ECE7E0] bg-white/90 p-3.5">
              <DesktopIconChip icon={MapPin} tone="neutral" size={32} />
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.04em] text-[#9C9188]">Endereço de entrega</p>
                <p className="break-words text-[13px] font-bold leading-snug text-[#1F1B16]">{order.address}</p>
              </div>
            </div>
          </div>

          <div className="flex flex-col rounded-[18px] border border-[#ECE7E0] bg-white/90 px-3.5 py-2">
            <p className="py-1.5 text-[11px] font-bold uppercase tracking-[0.04em] text-[#6B6157]">Itens do pedido</p>
            {(order.items || []).map((item, i) => {
              const adicionais: any[] = item.adicionais || []
              const adicsTotal = adicionais.reduce((s: number, a: any) => s + Number(a.price || a.preco || 0) * Number(a.quantity || 1), 0)
              const itemTotal = (Number(item.price || 0) + adicsTotal) * Number(item.quantity || 1)
              return (
                <div key={i} className="flex justify-between gap-4 border-t border-[#ECE7E0] py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-bold text-[#1F1B16]">
                      <span className="font-extrabold text-[#A16207]">{item.quantity}x</span> {item.name}
                    </p>
                    {item.pastaType && <p className="mt-0.5 text-[11px] font-bold uppercase text-[#A16207]">Tipo: {item.pastaType}</p>}
                    {adicionais.map((a: any, j: number) => {
                      const adPrice = Number(a.price || a.preco || 0)
                      const adQty = Number(a.quantity || 1)
                      return (
                        <p key={j} className="pl-2 text-[12px] font-medium text-[#6B6157]">
                          + {adQty}x {a.name || a.nome} {adPrice > 0 ? `(+ ${formatBRL(adPrice * adQty)})` : ""}
                        </p>
                      )
                    })}
                  </div>
                  <p className="shrink-0 text-[13px] font-extrabold text-[#1F1B16] tabular-nums">{formatBRL(itemTotal)}</p>
                </div>
              )
            })}
          </div>

          {order.notes && (
            <div className="rounded-[18px] border border-[#E3A008]/35 bg-[#E3A008]/[0.08] p-3.5">
              <p className="text-[11px] font-bold uppercase tracking-[0.04em] text-[#A16207]">Observações do cliente</p>
              <p className="mt-1 whitespace-pre-wrap break-words text-[13px] font-medium text-[#1F1B16]">{order.notes}</p>
            </div>
          )}

          <div className="flex flex-col gap-1.5 rounded-[18px] border border-[#ECE7E0] bg-white/90 p-3.5 text-[13px]">
            <div className="flex justify-between gap-2 font-medium text-[#6B6157]">
              <span>Subtotal</span>
              <span className="tabular-nums">{formatBRL((order.total || 0) + (order.discountAmount || 0))}</span>
            </div>
            {order.discountAmount ? (
              <div className="flex justify-between gap-2 font-bold text-[#15803D]">
                <span>Desconto ({order.couponCode || "Cupom"})</span>
                <span className="tabular-nums">- {formatBRL(order.discountAmount)}</span>
              </div>
            ) : null}
            <div className="mt-1 flex items-center justify-between gap-2 border-t border-[#ECE7E0] pt-2.5">
              <span className="text-[14px] font-extrabold text-[#1F1B16]">Total liquidado</span>
              <span className="text-[26px] font-extrabold leading-none text-[#C1440E] tabular-nums">{formatBRL(order.total)}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-[14px] bg-[#1F1B16]/[0.05] px-3.5 py-2.5 text-[12px] font-bold uppercase text-[#6B6157]">
            <Receipt aria-hidden className="h-4 w-4 text-[#A16207]" />
            <span>Pagamento: {(order.paymentMethod || "Dinheiro").toUpperCase()}</span>
            {troco && <span className="ml-auto text-[#A16207]">Troco para R$ {troco}</span>}
          </div>
        </>
      )}
    </DesktopModalContent>
  )
}
