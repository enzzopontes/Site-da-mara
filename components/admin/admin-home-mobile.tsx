"use client"

import { useState } from "react"
import Link from "next/link"
import {
  BarChart3,
  BookOpen,
  ChevronRight,
  ClipboardList,
  Clock,
  DollarSign,
  Image as ImageIcon,
  Percent,
  Power,
  RotateCcw,
  Send,
  Star,
  Store,
  Tag,
  Truck,
  Users,
  type LucideIcon,
} from "lucide-react"
import { cn } from "@/lib/utils"
import {
  AdminEmptyState,
  AdminErrorBanner,
  AdminHeader,
  AdminHeaderAction,
  AdminScreen,
  AdminSectionTitle,
  AdminSkeleton,
  AdminStatCard,
  GlassCard,
  adminFocus,
  glassCardClass,
  toneText,
  type AdminTone,
} from "@/components/admin/admin-kit"
import { ADMIN_MORE_HREF } from "@/components/admin/admin-nav"
import { AdminFeeSheet, AdminHoursSheet } from "@/components/admin/admin-store-sheets"
import { useAdminStore } from "@/components/admin/use-admin-store"

export interface AdminHomeStats {
  totalOrders: number
  pendingOrders: number
  preparingOrders: number
  completedOrders: number
  totalSales: number
}

export interface HourlySales {
  hour: number
  count: number
}

const brl = (v: number) => `R$ ${v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

// 8 atalhos (4x2) do Início
const SHORTCUTS: { label: string; href: string; icon: LucideIcon }[] = [
  { label: "Cardápio", href: "/admin/produtos", icon: BookOpen },
  { label: "Caixa", href: "/admin/caixa", icon: DollarSign },
  { label: "Cupons", href: "/admin/cupons", icon: Tag },
  { label: "Campanhas", href: "/admin/campanhas", icon: Send },
  { label: "Fotos", href: "/admin/imagens", icon: ImageIcon },
  { label: "Promoções", href: "/admin/promocoes", icon: Percent },
  { label: "Avaliações", href: "/admin/feedbacks", icon: Star },
  { label: "Equipe", href: "/admin/administradores", icon: Users },
]

function ControlCard({
  icon: Icon,
  label,
  tone,
  onClick,
  pressed,
  busy,
  disabled,
  ariaLabel,
}: {
  icon: LucideIcon
  label: string
  tone: AdminTone
  onClick: () => void
  pressed?: boolean
  busy?: boolean
  disabled?: boolean
  ariaLabel?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={pressed}
      aria-label={ariaLabel}
      aria-busy={busy || undefined}
      className={cn(
        "flex min-h-[76px] min-w-0 flex-col items-center justify-center gap-1.5 rounded-[18px] border-[1.5px] border-white/95 bg-white/64 p-2.5 text-center shadow-[0_10px_28px_rgba(122,90,32,0.08)] transition-transform active:scale-[0.97] disabled:opacity-60",
        adminFocus,
      )}
    >
      <Icon aria-hidden className={cn("h-5 w-5", toneText[tone], busy && "animate-pulse")} strokeWidth={2} />
      <span className="line-clamp-2 text-[10px] font-bold leading-tight text-[#1F1B16]">{label}</span>
    </button>
  )
}

function HourlyChart({ data }: { data: HourlySales[] }) {
  const peak = Math.max(0, ...data.map((d) => d.count))
  const peakHour = data.find((d) => d.count === peak)?.hour
  const labelStep = data.length > 12 ? 3 : data.length > 8 ? 2 : 1
  const summary = data.map((d) => `${d.hour}h: ${d.count}`).join(", ")

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <AdminSectionTitle title="Vendas por hora" />
        {peak > 0 && peakHour !== undefined && (
          <span className="text-[12px] font-bold text-[#A16207]">
            Pico {peakHour}h · {peak} {peak === 1 ? "pedido" : "pedidos"}
          </span>
        )}
      </div>
      <div role="img" aria-label={`Pedidos por hora hoje: ${summary}`} className="flex h-[150px] items-end justify-between gap-1.5 pt-2">
        {data.map((d, i) => {
          const isPeak = d.hour === peakHour && peak > 0
          const height = peak > 0 ? Math.max(14, Math.round((d.count / peak) * 112)) : 14
          return (
            <div key={d.hour} className="flex min-w-0 flex-1 flex-col items-center gap-1.5" title={`${d.hour}h: ${d.count} pedido(s)`}>
              <div
                className={cn(
                  "w-full max-w-[28px] rounded-[10px]",
                  isPeak ? "bg-gradient-to-b from-[#FFC53D] to-[#E0620F]" : "bg-[#E3A008]/25",
                )}
                style={{ height }}
              />
              <span className="text-[10px] font-semibold leading-none text-[#9C9188]">
                {i % labelStep === 0 ? `${d.hour}h` : " "}
              </span>
            </div>
          )
        })}
      </div>
    </>
  )
}

/** Tela Início do painel abaixo de 1024px. */
export function AdminHomeMobile({
  stats,
  hourly,
  statsLoading,
  statsError,
  onRetry,
}: {
  stats: AdminHomeStats
  hourly: HourlySales[]
  statsLoading: boolean
  statsError: boolean
  onRetry: () => void
}) {
  const store = useAdminStore()
  const [hoursOpen, setHoursOpen] = useState(false)
  const [feeOpen, setFeeOpen] = useState(false)

  const averageTicket =
    stats.completedOrders > 0
      ? stats.totalSales / stats.completedOrders
      : stats.totalOrders > 0
        ? stats.totalSales / stats.totalOrders
        : 0

  const hasData = !statsLoading || stats.totalOrders > 0
  const pending = stats.pendingOrders
  const ordersTitle =
    pending === 0 ? "Nenhum pedido novo" : pending === 1 ? "1 pedido novo" : `${pending} pedidos novos`

  return (
    <AdminScreen
      header={
        <AdminHeader
          kicker="Batata Top · Iacanga-SP"
          title="Painel"
          action={<AdminHeaderAction icon={Store} label="Ir para a loja" href="/" />}
        />
      }
    >
      {statsError && (
        <AdminErrorBanner
          title="Não foi possível atualizar o painel"
          description={hasData && stats.totalOrders > 0 ? "Mostrando os últimos dados carregados." : "Verifique a conexão e tente de novo."}
          onRetry={onRetry}
        />
      )}

      {/* Hero escuro: status, hora e faturamento */}
      <section
        aria-label="Resumo de hoje"
        className="flex flex-col gap-3 rounded-[28px] border border-[#FFC53D]/35 bg-gradient-to-br from-[#2A2119] to-[#4A2A12] p-5 shadow-[0_18px_40px_rgba(90,48,0,0.3)]"
      >
        <div className="flex items-center justify-between gap-2">
          {store.loading ? (
            <AdminSkeleton className="h-6 w-28 rounded-full bg-white/10" />
          ) : (
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-2.5 py-[5px] text-[11px] font-bold uppercase leading-none tracking-wide",
                store.unavailable
                ? "bg-white/10 text-[#F3E6D3]"
                : store.isOpen ? "bg-[#22C55E]/18 text-[#86EFAC]" : "bg-[#EF4444]/20 text-[#FCA5A5]",
              )}
            >
              <span aria-hidden>●</span>
              {store.unavailable ? "Status indisponível" : store.isOpen ? "Loja aberta" : "Loja fechada"}
            </span>
          )}
          <span className="whitespace-nowrap text-[12px] font-semibold tabular-nums text-[#D9CBB8]">
            {store.currentTime || "--:--"} · {store.unavailable ? "horário indisponível" : store.isOpen ? `fecha ${store.closeTime}` : `abre ${store.openTime}`}
          </span>
        </div>

        <div>
          <p className="text-[12px] font-semibold text-[#D9CBB8]">Faturamento de hoje</p>
          {statsLoading && stats.totalOrders === 0 ? (
            <AdminSkeleton className="mt-1.5 h-11 w-52 bg-white/10" />
          ) : (
            <p className="text-[40px] font-extrabold leading-[1.1] tracking-[-0.02em] tabular-nums text-white">{brl(stats.totalSales)}</p>
          )}
          <p className="mt-1 text-[12px] font-medium text-[#D9CBB8]">
            {stats.completedOrders} {stats.completedOrders === 1 ? "pedido concluído" : "pedidos concluídos"}
          </p>
        </div>

        {store.status && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-full bg-white/10 px-2.5 py-[5px] text-[11px] font-bold leading-none text-[#F3E6D3]">
              {store.isManualOverride ? "Manual até o próximo ciclo" : `Automático ${store.openTime}–${store.closeTime}`}
            </span>
            {store.isOpen && (
              <span className="rounded-full bg-white/10 px-2.5 py-[5px] text-[11px] font-bold leading-none text-[#F3E6D3]">
                Fila {store.waitTimeMin}–{store.waitTimeMax} min
              </span>
            )}
            {store.isManualOverride && (
              <button
                type="button"
                onClick={store.resetToAuto}
                disabled={store.busy !== null}
                className="inline-flex min-h-8 items-center gap-1 rounded-full bg-[#FFC53D] px-3 text-[11px] font-extrabold text-[#1F1B16] active:scale-[0.97] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <RotateCcw aria-hidden className="h-3 w-3" />
                {store.busy === "auto" ? "Voltando..." : "Voltar ao automático"}
              </button>
            )}
          </div>
        )}
      </section>

      {store.error && (
        <AdminErrorBanner
          title="Status da loja indisponível"
          description="Os controles podem estar desatualizados."
          onRetry={store.refresh}
        />
      )}

      {/* 4 controles da loja */}
      <div className="grid grid-cols-4 gap-2.5">
        <ControlCard
          icon={Power}
          tone={store.unavailable ? "neutral" : store.isOpen ? "red" : "green"}
          label={store.unavailable ? "Loja indisponível" : store.isOpen ? "Fechar loja" : "Abrir loja"}
          ariaLabel={store.unavailable ? "Loja indisponível" : store.isOpen ? "Forçar fechar loja" : "Forçar abrir loja"}
          onClick={store.toggleStore}
          busy={store.busy === "store"}
          disabled={!store.status || store.busy !== null}
        />
        <ControlCard
          icon={Truck}
          tone={!store.unavailable && store.isDeliveryEnabled ? "green" : "neutral"}
          label={store.unavailable ? "Entregas indisponíveis" : store.isDeliveryEnabled ? "Entregas ON" : "Entregas OFF"}
          ariaLabel={store.unavailable ? "Entregas indisponíveis" : store.isDeliveryEnabled ? "Entregas ativas. Tocar pausa as entregas" : "Entregas pausadas. Tocar ativa as entregas"}
          pressed={store.unavailable ? undefined : store.isDeliveryEnabled}
          onClick={store.toggleDelivery}
          busy={store.busy === "delivery"}
          disabled={!store.status || store.busy !== null}
        />
        <ControlCard
          icon={DollarSign}
          tone={store.unavailable ? "neutral" : "amberText"}
          label={store.unavailable ? "Taxa indisponível" : store.isDeliveryFeeEnabled ? `Taxa ${brl(store.deliveryFee)}` : "Taxa OFF"}
          ariaLabel="Taxa de entrega"
          onClick={() => setFeeOpen(true)}
          disabled={!store.status}
        />
        <ControlCard icon={Clock} tone="dark" label="Horários" onClick={() => setHoursOpen(true)} disabled={!store.status} />
      </div>

      {/* Pedidos novos */}
      <Link
        href="/admin/pedidos"
        className={cn(
          "flex items-center gap-3 rounded-[22px] bg-gradient-to-br from-[#E0620F] to-[#C1440E] p-3.5 text-white shadow-[0_12px_28px_rgba(193,68,14,0.28)] transition-transform active:scale-[0.99]",
          adminFocus,
        )}
      >
        <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-white/20">
          <ClipboardList className="h-[21px] w-[21px]" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[16px] font-extrabold">{ordersTitle}</span>
          <span className="block truncate text-[12px] font-medium text-[#FFE3D6]">
            {stats.preparingOrders} na cozinha · {stats.totalOrders} hoje
          </span>
        </span>
        <ChevronRight aria-hidden className="h-5 w-5 shrink-0" />
      </Link>

      {/* Vendas por hora */}
      <GlassCard className="gap-3">
        {statsLoading && hourly.length === 0 ? (
          <>
            <AdminSectionTitle title="Vendas por hora" />
            <div aria-hidden className="flex h-[150px] items-end justify-between gap-1.5 pt-2">
              {[40, 64, 88, 112, 80, 56, 32].map((h, i) => (
                <div key={i} className="flex flex-1 flex-col items-center gap-1.5">
                  <div className="w-full max-w-[28px] animate-pulse rounded-[10px] bg-[#1F1B16]/[0.07] motion-reduce:animate-none" style={{ height: h }} />
                  <AdminSkeleton className="h-2.5 w-5 rounded" />
                </div>
              ))}
            </div>
          </>
        ) : hourly.length === 0 ? (
          <>
            <AdminSectionTitle title="Vendas por hora" />
            <AdminEmptyState
              icon={BarChart3}
              title={statsError ? "Gráfico indisponível" : "Nenhuma venda hoje ainda"}
              description={
                statsError
                  ? "Não conseguimos carregar os pedidos de hoje."
                  : "O gráfico aparece com o primeiro pedido do dia."
              }
              className="py-3"
              action={
                statsError ? (
                  <button type="button" onClick={onRetry} className={cn("text-[12px] font-bold text-[#A16207]", adminFocus)}>
                    Tentar de novo
                  </button>
                ) : (
                  <Link href="/admin/pedidos" className={cn("text-[12px] font-bold text-[#A16207]", adminFocus)}>
                    Ver pedidos
                  </Link>
                )
              }
            />
          </>
        ) : (
          <HourlyChart data={hourly} />
        )}
      </GlassCard>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3">
        <AdminStatCard
          label="Pedidos hoje"
          value={statsLoading && stats.totalOrders === 0 ? <AdminSkeleton className="my-1 h-6 w-12" /> : stats.totalOrders}
          detail={`${stats.pendingOrders} novos · ${stats.preparingOrders} em preparo`}
        />
        <AdminStatCard
          label="Ticket médio"
          value={statsLoading && stats.totalOrders === 0 ? <AdminSkeleton className="my-1 h-6 w-24" /> : brl(averageTicket)}
          detail="Por pedido concluído"
        />
      </div>

      {/* Atalhos 4x2 */}
      <AdminSectionTitle title="Atalhos" actionLabel="Ver tudo" actionHref={ADMIN_MORE_HREF} className="pt-1" />
      <nav aria-label="Atalhos" className="grid grid-cols-4 gap-x-2 gap-y-3">
        {SHORTCUTS.map((s) => {
          const Icon = s.icon
          return (
            <Link
              key={s.href}
              href={s.href}
              className={cn("flex min-w-0 flex-col items-center gap-1.5 rounded-[14px] py-1 active:opacity-70", adminFocus)}
            >
              <span aria-hidden className={cn(glassCardClass, "flex h-14 w-14 items-center justify-center rounded-[18px] text-[#A16207]")}>
                <Icon className="h-6 w-6" strokeWidth={2} />
              </span>
              <span className="max-w-full truncate text-[12px] font-medium text-[#6B6157]">{s.label}</span>
            </Link>
          )
        })}
      </nav>

      <AdminHoursSheet store={store} open={hoursOpen} onOpenChange={setHoursOpen} />
      <AdminFeeSheet store={store} open={feeOpen} onOpenChange={setFeeOpen} />
    </AdminScreen>
  )
}

/** Skeleton da tela Início (mesmas dimensões do conteúdo final). */
export function AdminHomeMobileSkeleton() {
  return (
    <div role="status" aria-busy="true" aria-label="Carregando painel" className="mx-auto flex w-full max-w-[640px] flex-col gap-3 px-5 pt-[calc(16px+env(safe-area-inset-top))] pb-5">
      <div className="flex items-center gap-3 pb-1">
        <div className="flex-1 space-y-2">
          <AdminSkeleton className="h-3 w-36" />
          <AdminSkeleton className="h-7 w-24" />
        </div>
        <AdminSkeleton className="h-11 w-11" />
      </div>
      <AdminSkeleton className="h-[196px] w-full rounded-[28px]" />
      <div className="grid grid-cols-4 gap-2.5">
        {[0, 1, 2, 3].map((i) => (
          <AdminSkeleton key={i} className="h-[76px] rounded-[18px]" />
        ))}
      </div>
      <AdminSkeleton className="h-[72px] w-full rounded-[22px]" />
      <AdminSkeleton className="h-[214px] w-full rounded-[22px]" />
      <div className="grid grid-cols-2 gap-3">
        <AdminSkeleton className="h-[92px] rounded-[22px]" />
        <AdminSkeleton className="h-[92px] rounded-[22px]" />
      </div>
    </div>
  )
}
