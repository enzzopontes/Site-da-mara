"use client"

// Tela Início (Visão Geral) do painel a partir de 1024px.
// Desenho: C:\dev\Batatop-app\.agents\design-admin\desktop\04-sidebar-recolhida.png (SPEC-desktop.md §4.1).

import { useState } from "react"
import Link from "next/link"
import {
  ArrowRight,
  BarChart3,
  Bell,
  ChefHat,
  Check,
  Clock,
  CreditCard,
  DollarSign,
  Image as ImageIcon,
  Layers,
  Megaphone,
  Package,
  Power,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Star,
  Ticket,
  Truck,
  type LucideIcon,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { AdminSkeleton } from "@/components/admin/admin-kit"
import {
  DesktopButton,
  DesktopButtonLink,
  DesktopCard,
  DesktopCardTitle,
  DesktopEmptyState,
  DesktopIconChip,
  DesktopNotice,
  DesktopPage,
  DesktopPageHeader,
  DesktopPill,
  DesktopSectionTitle,
  DesktopStatCard,
  desktopCardClass,
  desktopFocus,
  desktopToneText,
  useAdminOffline,
  useDismissible,
  type DesktopTone,
} from "@/components/admin/admin-desktop-kit"
import { AdminDesktopHoursModal } from "@/components/admin/admin-desktop-store-modals"
import { useAdminStore } from "@/components/admin/use-admin-store"
import type { AdminHomeStats } from "@/components/admin/admin-home-mobile"

export interface HourlyRevenue {
  hour: number
  /** Soma dos pedidos confirmados na hora (sem Pix pendente e sem cancelados) */
  total: number
  count: number
}

const brl = (v: number) => `R$ ${v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const brlShort = (v: number) => `R$ ${Math.round(v).toLocaleString("pt-BR")}`

/* ------------------------------------------------------------------ */
/* Partes                                                              */
/* ------------------------------------------------------------------ */

function HeroCard({
  stats,
  averageTicket,
  statsLoading,
  store,
}: {
  stats: AdminHomeStats
  averageTicket: number
  statsLoading: boolean
  store: ReturnType<typeof useAdminStore>
}) {
  const loadingValues = statsLoading && stats.totalOrders === 0
  const minis = [
    { value: String(stats.totalOrders), label: "pedidos hoje" },
    { value: String(stats.completedOrders), label: "concluídos" },
    { value: brl(averageTicket), label: "ticket médio" },
  ]
  return (
    <section
      aria-label="Resumo de hoje"
      className="flex min-h-[220px] min-w-0 flex-col justify-between gap-4 rounded-[28px] border border-[#FFC53D]/35 bg-gradient-to-br from-[#2A2119] to-[#4A2A12] p-6 shadow-[0_18px_40px_rgba(90,48,0,0.3)]"
    >
      <div className="flex items-center justify-between gap-3">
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
        <span className="whitespace-nowrap text-[13px] font-semibold tabular-nums text-[#D9CBB8]">
          {store.currentTime || "--:--"} · {store.unavailable ? "horário indisponível" : store.isOpen ? `fecha ${store.closeTime}` : `abre ${store.openTime}`}
        </span>
      </div>

      <div>
        <p className="text-[13px] font-semibold text-[#D9CBB8]">Faturamento de hoje</p>
        {loadingValues ? (
          <AdminSkeleton className="mt-2 h-[58px] w-72 bg-white/10" />
        ) : (
          <p className="text-[56px] font-extrabold leading-[1.1] tracking-[-0.02em] tabular-nums text-white">{brl(stats.totalSales)}</p>
        )}
      </div>

      <dl className="flex flex-wrap items-end gap-x-8 gap-y-2">
        {minis.map((m) => (
          <div key={m.label} className="flex flex-col-reverse">
            <dt className="text-[11px] font-medium text-[#D9CBB8]">{m.label}</dt>
            <dd className="text-[18px] font-extrabold leading-tight tabular-nums text-white">
              {loadingValues ? <AdminSkeleton className="my-0.5 h-5 w-12 bg-white/10" /> : m.value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

function NewOrdersCard({ stats, statsLoading }: { stats: AdminHomeStats; statsLoading: boolean }) {
  const pending = stats.pendingOrders
  const title = pending === 0 ? "Nenhum pedido novo" : pending === 1 ? "1 pedido novo" : `${pending} pedidos novos`
  return (
    <section
      aria-label="Pedidos novos"
      className="flex min-h-[220px] min-w-0 flex-col justify-between gap-4 rounded-[28px] bg-gradient-to-br from-[#F07A1C] via-[#E0620F] to-[#C1440E] p-5 text-white shadow-[0_14px_32px_rgba(193,68,14,0.30)]"
    >
      <div className="flex items-start justify-between gap-2">
        <span aria-hidden className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-white/20">
          <ShoppingBag className="h-[21px] w-[21px]" />
        </span>
        <span className="rounded-full bg-white/20 px-2.5 py-[5px] text-[11px] font-bold leading-none">Ao vivo</span>
      </div>
      <div className="min-w-0">
        {statsLoading && stats.totalOrders === 0 ? (
          <>
            <AdminSkeleton className="h-7 w-48 bg-white/20" />
            <AdminSkeleton className="mt-2 h-4 w-32 bg-white/20" />
          </>
        ) : (
          <>
            <p className="truncate text-[24px] font-extrabold leading-tight">{title}</p>
            <p className="truncate text-[13px] font-medium text-[#FFE3D6]">
              {stats.preparingOrders} na cozinha · {stats.totalOrders} hoje
            </p>
          </>
        )}
      </div>
      <Link
        href="/admin/pedidos"
        className={cn(
          "inline-flex h-11 w-full items-center justify-center gap-2 rounded-[14px] bg-white text-[13px] font-bold text-[#C1440E] shadow-[0_6px_16px_rgba(90,30,0,0.18)] transition-transform active:scale-[0.99]",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#E0620F]",
        )}
      >
        <ArrowRight aria-hidden className="h-4 w-4" />
        Abrir gestor de pedidos
      </Link>
    </section>
  )
}

function HourlyChart({ data }: { data: HourlyRevenue[] }) {
  const peak = Math.max(0, ...data.map((d) => d.total))
  const peakHour = peak > 0 ? data.find((d) => d.total === peak)?.hour : undefined
  const summary = data.map((d) => `${d.hour}h: ${brl(d.total)}`).join(", ")
  const BAR_MAX = 168
  const showValues = data.length <= 12

  return (
    <div
      role="img"
      aria-label={`Vendas por hora hoje: ${summary}`}
      className="flex h-[236px] items-end justify-between gap-3 px-2 pt-2"
    >
      {data.map((d) => {
        const isPeak = d.hour === peakHour
        const height = peak > 0 ? Math.max(24, Math.round((d.total / peak) * BAR_MAX)) : 24
        return (
          <div
            key={d.hour}
            className="flex min-w-0 flex-1 flex-col items-center gap-2"
            title={`${d.hour}h: ${brl(d.total)} em ${d.count} ${d.count === 1 ? "pedido" : "pedidos"}`}
          >
            {showValues && (
              <span className={cn("whitespace-nowrap text-[11px] font-bold tabular-nums", isPeak ? "text-[#C1440E]" : "text-[#9C9188]")}>
                {brlShort(d.total)}
              </span>
            )}
            <div
              className={cn(
                "w-full max-w-[64px] rounded-[12px]",
                isPeak ? "bg-gradient-to-b from-[#FFC53D] to-[#E0620F] shadow-[0_8px_18px_rgba(224,98,15,0.25)]" : "bg-[#E3A008]/25",
              )}
              style={{ height }}
            />
            <span className="text-[11px] font-semibold leading-none text-[#9C9188]">{d.hour}h</span>
          </div>
        )
      })}
    </div>
  )
}

function ControlButton({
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
  tone: DesktopTone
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
        "flex min-h-[64px] min-w-0 flex-col items-center justify-center gap-1.5 rounded-[16px] border-[1.5px] border-white/95 bg-white/80 px-2 py-2.5 text-center shadow-[0_6px_16px_rgba(122,90,32,0.06)] transition-[transform,background-color] duration-150 hover:bg-white active:scale-[0.98] disabled:opacity-60 motion-reduce:transition-none",
        desktopFocus,
      )}
    >
      <Icon aria-hidden className={cn("h-[18px] w-[18px]", desktopToneText[tone], busy && "motion-safe:animate-pulse")} strokeWidth={2} />
      <span className="line-clamp-2 text-[12px] font-bold leading-tight text-[#1F1B16]">{label}</span>
    </button>
  )
}

function StoreCard({ store, onOpenHours }: { store: ReturnType<typeof useAdminStore>; onOpenHours: () => void }) {
  const disabled = !store.status || store.busy !== null
  return (
    <DesktopCard className="min-w-0">
      <DesktopCardTitle title="Horário & status da loja" subtitle="Configuração em tempo real" />

      {store.loading ? (
        <div className="flex flex-wrap gap-1.5">
          <AdminSkeleton className="h-6 w-32 rounded-full" />
          <AdminSkeleton className="h-6 w-44 rounded-full" />
          <AdminSkeleton className="h-6 w-24 rounded-full" />
        </div>
      ) : store.unavailable ? null : (
        <div className="flex flex-wrap items-center gap-1.5">
          <DesktopPill outline>
            <Clock aria-hidden className="h-3 w-3" />
            Iacanga-SP: {store.currentTime || "--:--"}
          </DesktopPill>
          {store.isManualOverride ? (
            <DesktopPill tone="amber">Sobreposição manual ativa</DesktopPill>
          ) : (
            <DesktopPill tone="blue">
              Automático ({store.openTime} às {store.closeTime})
            </DesktopPill>
          )}
          {store.isOpen && (
            <DesktopPill tone="amber">
              Fila: {store.waitTimeMin}-{store.waitTimeMax} min
            </DesktopPill>
          )}
        </div>
      )}

      {store.error && (
        <DesktopNotice
          title="Status da loja indisponível"
          description="Os controles podem estar desatualizados."
          onRetry={store.refresh}
          className="px-3 py-2.5"
        />
      )}

      <div className="grid grid-cols-2 gap-2.5">
        <ControlButton
          icon={Power}
          tone={store.unavailable ? "neutral" : store.isOpen ? "red" : "green"}
          label={store.unavailable ? "Loja indisponível" : store.busy === "store" ? "Atualizando..." : store.isOpen ? "Forçar fechar loja" : "Forçar abrir loja"}
          onClick={store.toggleStore}
          busy={store.busy === "store"}
          disabled={disabled}
        />
        <ControlButton
          icon={Truck}
          tone={!store.unavailable && store.isDeliveryEnabled ? "green" : "neutral"}
          label={store.unavailable ? "Entregas indisponíveis" : store.busy === "delivery" ? "Atualizando..." : store.isDeliveryEnabled ? "Pausar entregas" : "Ativar entregas"}
          ariaLabel={store.unavailable ? "Entregas indisponíveis" : store.isDeliveryEnabled ? "Entregas ativas. Clique para pausar as entregas" : "Entregas pausadas. Clique para ativar as entregas"}
          pressed={store.unavailable ? undefined : store.isDeliveryEnabled}
          onClick={store.toggleDelivery}
          busy={store.busy === "delivery"}
          disabled={disabled}
        />
        <ControlButton
          icon={DollarSign}
          tone={!store.unavailable && store.isDeliveryFeeEnabled ? "amberText" : "neutral"}
          label={
            store.unavailable
              ? "Taxa indisponível"
              : store.busy === "fee"
              ? "Atualizando..."
              : store.isDeliveryFeeEnabled
                ? `Taxa ativa ${brl(store.deliveryFee)}`
                : "Taxa desativada"
          }
          ariaLabel={
            store.unavailable
              ? "Taxa de entrega indisponível"
              : store.isDeliveryFeeEnabled
              ? `Taxa de entrega ativa, ${brl(store.deliveryFee)}. Clique para desativar`
              : "Taxa de entrega desativada. Clique para ativar"
          }
          pressed={store.unavailable ? undefined : store.isDeliveryFeeEnabled}
          onClick={store.toggleFee}
          busy={store.busy === "fee"}
          disabled={disabled}
        />
        <ControlButton icon={Clock} tone="dark" label="Configurar horários" onClick={onOpenHours} disabled={!store.status} />
      </div>

      {store.isManualOverride ? (
        <button
          type="button"
          onClick={store.resetToAuto}
          disabled={store.busy !== null}
          className={cn(
            "inline-flex h-11 items-center justify-center gap-2 rounded-[14px] border border-[#ECE7E0] bg-white text-[13px] font-bold text-[#2563EB] hover:bg-white/80 disabled:opacity-50",
            desktopFocus,
          )}
        >
          <RotateCcw aria-hidden className="h-4 w-4" />
          {store.busy === "auto" ? "Voltando..." : "Voltar ao automático"}
        </button>
      ) : (
        <p className="text-[11px] font-medium leading-relaxed text-[#9C9188]">
          Ao forçar abrir ou fechar, o botão &quot;Voltar ao automático&quot; aparece aqui. A sobreposição vale até o próximo
          horário programado.
        </p>
      )}
    </DesktopCard>
  )
}

/* ------------------------------------------------------------------ */
/* Tela                                                                */
/* ------------------------------------------------------------------ */

interface ModuleCard {
  title: string
  description: string
  href: string
  icon: LucideIcon
  badge: string
  badgeTone: "neutral" | "red" | "green"
  action: string
}

export function AdminHomeDesktop({
  stats,
  hourly,
  statsLoading,
  statsError,
  refreshing,
  onRefresh,
}: {
  stats: AdminHomeStats
  hourly: HourlyRevenue[]
  statsLoading: boolean
  statsError: boolean
  refreshing: boolean
  onRefresh: () => void
}) {
  const store = useAdminStore()
  const offline = useAdminOffline()
  const [hoursOpen, setHoursOpen] = useState(false)
  const statsNotice = useDismissible(statsError ? "stats" : null)

  const averageTicket =
    stats.completedOrders > 0
      ? stats.totalSales / stats.completedOrders
      : stats.totalOrders > 0
        ? stats.totalSales / stats.totalOrders
        : 0

  const loadingValues = statsLoading && stats.totalOrders === 0
  const value = (v: string | number, width = "w-16") => (loadingValues ? <AdminSkeleton className={cn("my-1 h-6", width)} /> : v)
  const pending = stats.pendingOrders

  const modules: ModuleCard[] = [
    {
      title: "Gestor de Pedidos",
      description: "Monitore a fila em tempo real, despache entregas e imprima comandas.",
      href: "/admin/pedidos",
      icon: ShoppingBag,
      badge: pending > 0 ? `${pending} ${pending === 1 ? "pendente" : "pendentes"}` : "Fila em dia",
      badgeTone: pending > 0 ? "red" : "green",
      action: "Acessar pedidos",
    },
    {
      title: "Cardápio & Produtos",
      description: "Gerencie itens, categorias, adicionais, fotos e disponibilidade.",
      href: "/admin/produtos",
      icon: Package,
      badge: "Catálogo online",
      badgeTone: "neutral",
      action: "Editar cardápio",
    },
    {
      title: "Categorias & Vitrine",
      description: "Organize categorias, ordem de exibição e vitrine do cardápio.",
      href: "/admin/categorias",
      icon: Layers,
      badge: "Vitrine",
      badgeTone: "neutral",
      action: "Gerenciar categorias",
    },
    {
      title: "Campanhas Push",
      description: "Dispare notificações em massa com cupom e templates temáticos.",
      href: "/admin/campanhas",
      icon: Bell,
      badge: "Marketing",
      badgeTone: "neutral",
      action: "Gerenciar push",
    },
    {
      title: "Cupons de Desconto",
      description: "Crie cupons de frete grátis, valor fixo ou porcentagem.",
      href: "/admin/cupons",
      icon: Ticket,
      badge: "Campanhas",
      badgeTone: "neutral",
      action: "Gerenciar cupons",
    },
    {
      title: "Fluxo de Caixa",
      description: "Faturamento detalhado, formas de pagamento e fechamento.",
      href: "/admin/caixa",
      icon: DollarSign,
      badge: brl(stats.totalSales),
      badgeTone: "green",
      action: "Acessar financeiro",
    },
    {
      title: "Banco de Imagens",
      description: "Armazene e envie fotos em alta qualidade para a CDN.",
      href: "/admin/imagens",
      icon: ImageIcon,
      badge: "Cloud storage",
      badgeTone: "neutral",
      action: "Gerenciar fotos",
    },
    {
      title: "Banner & Promoções",
      description: "Configure o banner principal, combos e promoções sazonais.",
      href: "/admin/promocoes",
      icon: Megaphone,
      badge: "Destaques",
      badgeTone: "neutral",
      action: "Ajustar promoções",
    },
    {
      title: "Avaliações & Feedbacks",
      description: "Acompanhe notas, elogios e comentários dos clientes.",
      href: "/admin/feedbacks",
      icon: Star,
      badge: "Satisfação",
      badgeTone: "neutral",
      action: "Ver avaliações",
    },
    {
      title: "Administradores",
      description: "Permissões, convite de operadores e segurança da conta.",
      href: "/admin/administradores",
      icon: ShieldCheck,
      badge: "Segurança",
      badgeTone: "neutral",
      action: "Gerenciar acessos",
    },
  ]

  return (
    <DesktopPage>
      <DesktopPageHeader
        kicker="Operação de hoje"
        title="Painel do Parceiro"
        subtitle="Resumo de vendas, pedidos e atalhos operacionais"
        actions={
          <>
            <DesktopButton variant="ghost" onClick={onRefresh} disabled={refreshing} aria-busy={refreshing || undefined}>
              <RefreshCw aria-hidden className={cn("h-4 w-4 text-[#E3A008]", refreshing && "motion-safe:animate-spin")} />
              {refreshing ? "Atualizando..." : "Atualizar dados"}
            </DesktopButton>
            <DesktopButtonLink href="/admin/pedidos">
              <ShoppingBag aria-hidden className="h-4 w-4" />
              Gestor de Pedidos
            </DesktopButtonLink>
          </>
        }
      />

      {offline && (
        <DesktopNotice
          tone="offline"
          title="Sem conexão com a internet"
          description="Mostrando os últimos dados carregados. O painel atualiza quando a rede voltar."
        />
      )}
      {statsError && !statsNotice.dismissed && (
        <DesktopNotice
          title="Não foi possível atualizar o painel"
          description={stats.totalOrders > 0 ? "Mostrando os últimos dados carregados." : "Verifique a conexão e tente de novo."}
          onRetry={onRefresh}
          onDismiss={statsNotice.dismiss}
        />
      )}

      {/* Linha 1: hero + pedidos novos */}
      <div className="grid grid-cols-[minmax(0,899fr)_minmax(0,368fr)] gap-5">
        <HeroCard stats={stats} averageTicket={averageTicket} statsLoading={statsLoading} store={store} />
        <NewOrdersCard stats={stats} statsLoading={statsLoading} />
      </div>

      {/* Linha 2: métricas */}
      <div className="grid grid-cols-5 gap-5">
        <DesktopStatCard
          label="Total hoje"
          icon={DollarSign}
          iconTone="green"
          value={value(brl(stats.totalSales), "w-28")}
          detail={`${stats.completedOrders} ${stats.completedOrders === 1 ? "pedido concluído" : "pedidos concluídos"}`}
        />
        <DesktopStatCard
          label="Pendentes"
          icon={Clock}
          iconTone="red"
          valueTone="red"
          value={value(stats.pendingOrders, "w-10")}
          detail="Aguardando confirmação"
        />
        <DesktopStatCard
          label="Em produção"
          icon={ChefHat}
          iconTone="blue"
          valueTone="blue"
          value={value(stats.preparingOrders, "w-10")}
          detail="Sendo preparados agora"
        />
        <DesktopStatCard
          label="Concluídos"
          icon={Check}
          iconTone="teal"
          valueTone="teal"
          value={value(stats.completedOrders, "w-10")}
          detail={`De ${stats.totalOrders} ${stats.totalOrders === 1 ? "pedido" : "pedidos"} hoje`}
        />
        <DesktopStatCard
          label="Ticket médio"
          icon={CreditCard}
          iconTone="purple"
          value={value(brl(averageTicket), "w-24")}
          detail="Média por pedido finalizado"
        />
      </div>

      {/* Linha 3: vendas por hora + horário e status */}
      <div className="grid grid-cols-[minmax(0,899fr)_minmax(0,368fr)] items-start gap-5">
        <DesktopCard className="min-w-0 gap-4">
          <DesktopCardTitle
            title="Vendas por hora"
            aside={<span className="text-[12px] font-bold text-[#A16207]">Hoje · R$ por hora</span>}
          />
          {statsLoading && hourly.length === 0 ? (
            <div aria-hidden className="flex h-[236px] items-end justify-between gap-3 px-2 pt-2">
              {[56, 88, 120, 168, 136, 96, 60].map((h, i) => (
                <div key={i} className="flex flex-1 flex-col items-center gap-2">
                  <AdminSkeleton className="h-3 w-10 rounded" />
                  <div
                    className="w-full max-w-[64px] rounded-[12px] bg-[#1F1B16]/[0.07] motion-safe:animate-pulse"
                    style={{ height: h }}
                  />
                  <AdminSkeleton className="h-2.5 w-6 rounded" />
                </div>
              ))}
            </div>
          ) : hourly.length === 0 ? (
            <DesktopEmptyState
              icon={BarChart3}
              title={statsError ? "Gráfico indisponível" : "Nenhuma venda hoje ainda"}
              description={
                statsError ? "Não conseguimos carregar os pedidos de hoje." : "O gráfico aparece com o primeiro pedido confirmado do dia."
              }
              className="h-[236px]"
              action={
                statsError ? (
                  <DesktopButton variant="ghost" onClick={onRefresh}>
                    Tentar novamente
                  </DesktopButton>
                ) : (
                  <DesktopButtonLink href="/admin/pedidos" variant="ghost">
                    Ver pedidos
                  </DesktopButtonLink>
                )
              }
            />
          ) : (
            <HourlyChart data={hourly} />
          )}
        </DesktopCard>

        <StoreCard store={store} onOpenHours={() => setHoursOpen(true)} />
      </div>

      {/* Linha 4: acessos rápidos 5 x 2 */}
      <section aria-labelledby="admin-quick-access" className="flex flex-col gap-4 pt-3">
        <DesktopSectionTitle
          title={<span id="admin-quick-access">Acessos rápidos da operação</span>}
          aside={`${modules.length} módulos integrados`}
        />
        <div className="grid grid-cols-5 gap-5">
          {modules.map((m) => (
            <Link
              key={m.href}
              href={m.href}
              className={cn(
                desktopCardClass,
                "group flex min-w-0 flex-col p-[18px] transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_32px_rgba(122,90,32,0.14)] motion-reduce:transition-none motion-reduce:hover:translate-y-0",
                desktopFocus,
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <DesktopIconChip icon={m.icon} tone="red" size={40} className="bg-[#C1440E]/10" />
                <DesktopPill tone={m.badgeTone} className="max-w-[60%] truncate">
                  {m.badge}
                </DesktopPill>
              </div>
              <h3 className="mt-3 truncate text-[15px] font-extrabold text-[#1F1B16]">{m.title}</h3>
              <p className="mt-1.5 line-clamp-2 min-h-[34px] text-[12px] font-medium leading-[17px] text-[#6B6157]">{m.description}</p>
              <span className="mt-3 flex items-center justify-between border-t border-[#ECE7E0] pt-3 text-[12px] font-bold text-[#A16207]">
                {m.action}
                <ArrowRight
                  aria-hidden
                  className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none"
                />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <AdminDesktopHoursModal store={store} open={hoursOpen} onOpenChange={setHoursOpen} />
    </DesktopPage>
  )
}

/** Skeleton da tela Início desktop (mesmas dimensões do conteúdo final). */
export function AdminHomeDesktopSkeleton() {
  return (
    <div role="status" aria-busy="true" aria-label="Carregando painel" className="flex flex-col gap-5 pt-5">
      <div className="flex items-end justify-between gap-6">
        <div className="space-y-2">
          <AdminSkeleton className="h-3.5 w-28" />
          <AdminSkeleton className="h-9 w-72" />
          <AdminSkeleton className="h-3.5 w-80" />
        </div>
        <div className="flex gap-3">
          <AdminSkeleton className="h-11 w-[150px]" />
          <AdminSkeleton className="h-11 w-[170px]" />
        </div>
      </div>
      <div className="grid grid-cols-[minmax(0,899fr)_minmax(0,368fr)] gap-5">
        <AdminSkeleton className="h-[220px] rounded-[28px]" />
        <AdminSkeleton className="h-[220px] rounded-[28px]" />
      </div>
      <div className="grid grid-cols-5 gap-5">
        {[0, 1, 2, 3, 4].map((i) => (
          <AdminSkeleton key={i} className="h-[127px] rounded-[22px]" />
        ))}
      </div>
      <div className="grid grid-cols-[minmax(0,899fr)_minmax(0,368fr)] gap-5">
        <AdminSkeleton className="h-[316px] rounded-[22px]" />
        <AdminSkeleton className="h-[352px] rounded-[22px]" />
      </div>
      <AdminSkeleton className="mt-3 h-6 w-64" />
      <div className="grid grid-cols-5 gap-5">
        {Array.from({ length: 10 }, (_, i) => (
          <AdminSkeleton key={i} className="h-[183px] rounded-[22px]" />
        ))}
      </div>
    </div>
  )
}
