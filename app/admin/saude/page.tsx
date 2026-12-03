"use client"

import { useCallback, useEffect, useState } from "react"
import { AlertTriangle, CheckCircle2, RefreshCw, ShoppingBag, Store } from "lucide-react"
import { getSupabaseBrowserClient } from "@/lib/supabase/client"
import {
  AdminChips,
  AdminErrorBanner,
  AdminHeader,
  AdminHeaderAction,
  AdminPill,
  AdminScreen,
  AdminSkeleton,
  AdminStatCard,
  GlassCard,
  useAdminIsDesktop,
} from "@/components/admin/admin-kit"
import { ADMIN_MORE_HREF } from "@/components/admin/admin-nav"
import {
  DesktopButton,
  DesktopCard,
  DesktopCardTitle,
  DesktopChips,
  DesktopNotice,
  DesktopPage,
  DesktopPageHeader,
  DesktopPill,
  DesktopStatCard,
  useAdminOffline,
} from "@/components/admin/admin-desktop-kit"

type OrderRef = {
  id: string
  order_number?: string | number | null
  age_min?: number
  status?: string
  payment_method?: string
  attempts?: number
}

type HealthReport = {
  generated_at: string
  stuck_minutes: number
  awaiting_payment_stuck: OrderRef[]
  pending_stuck: OrderRef[]
  needs_review: OrderRef[]
  webhook_suspect: OrderRef[]
  last_online_paid_at: string | null
  card_failures_24h: OrderRef[]
  orders_last_24h: number
  store_open: boolean
}

const MINUTE_OPTIONS = [15, 30, 60] as const

function fmtDate(iso: string | null): string {
  if (!iso) return "nunca"
  return new Date(iso).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })
}

function CheckCard({
  title,
  help,
  items,
  detail,
}: {
  title: string
  help: string
  items: OrderRef[]
  detail: (o: OrderRef) => string
}) {
  const list = items ?? []
  const ok = list.length === 0
  const isDesktop = useAdminIsDesktop()
  if (!isDesktop) {
    return (
      <GlassCard>
        <div className="flex items-start justify-between gap-2">
          <h2 className="text-[14px] font-extrabold">{title}</h2>
          <AdminPill tone={ok ? "green" : "red"}>{ok ? "Tudo certo" : `Atenção: ${list.length}`}</AdminPill>
        </div>
        <p className="text-[12px] font-medium text-[#6B6157]">{help}</p>
        {!ok && (
          <ul className="flex flex-col gap-1.5">
            {list.map((o) => (
              <li key={o.id} className="flex items-center justify-between gap-2 rounded-[14px] border border-[#ECE7E0] bg-white/85 px-3.5 py-3 text-[12px]">
                <span className="font-bold">Pedido #{o.order_number ?? o.id.slice(0, 8)}</span>
                <span className="text-right font-medium text-[#6B6157]">{detail(o)}</span>
              </li>
            ))}
          </ul>
        )}
      </GlassCard>
    )
  }
  return (
    <DesktopCard className="h-full">
      <DesktopCardTitle
        as="h3"
        title={title}
        aside={
          <DesktopPill tone={ok ? "green" : "red"}>
            {ok ? <CheckCircle2 className="h-3.5 w-3.5" aria-hidden /> : <AlertTriangle className="h-3.5 w-3.5" aria-hidden />}
            {ok ? "Tudo certo" : `Atenção: ${list.length}`}
          </DesktopPill>
        }
      />
      <p className="text-[12px] font-medium text-[#6B6157]">{help}</p>
      {!ok && (
        <ul className="flex flex-col overflow-hidden rounded-[16px] border border-[#ECE7E0] bg-white/70">
          {list.map((o) => (
            <li key={o.id} className="flex min-h-12 items-center justify-between gap-3 border-b border-[#ECE7E0] px-4 py-2.5 text-[13px] last:border-b-0">
              <span className="font-bold tabular-nums">Pedido #{o.order_number ?? o.id.slice(0, 8)}</span>
              <span className="text-right font-medium text-[#6B6157] tabular-nums">{detail(o)}</span>
            </li>
          ))}
        </ul>
      )}
    </DesktopCard>
  )
}

export default function AdminSaudePage() {
  const isDesktop = useAdminIsDesktop()
  const offline = useAdminOffline()
  const [minutes, setMinutes] = useState<number>(30)
  const [report, setReport] = useState<HealthReport | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async (mins: number) => {
    setLoading(true)
    setError(null)
    try {
      const supabase = getSupabaseBrowserClient()
      const { data, error: rpcError } = await supabase.rpc("admin_health_report", {
        p_stuck_minutes: mins,
      })
      if (rpcError) {
        const denied = rpcError.code === "42501" || /forbidden/i.test(rpcError.message || "")
        setError(denied ? "Acesso negado. Só administradores veem esta página." : "Não foi possível carregar o relatório. Tente atualizar.")
        setReport(null)
      } else {
        setReport(data as HealthReport)
      }
    } catch {
      setError("Sem conexão ou falha inesperada. Tente atualizar.")
      setReport(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load(minutes)
  }, [load, minutes])

  // As verificações são as mesmas nos dois layouts
  const checks = report && !error && (
    <>
          <CheckCard
            title="Pagamento não concluído"
            help={`Pedidos aguardando pagamento há mais de ${report.stuck_minutes} min. Fale com o cliente ou cancele o pedido.`}
            items={report.awaiting_payment_stuck}
            detail={(o) => `${o.payment_method ?? ""} · ${o.age_min ?? 0} min`}
          />
          <CheckCard
            title="Pedidos parados"
            help={`Pedidos pagos que não avançaram há mais de ${report.stuck_minutes} min. Abra o Gestor de Pedidos e atualize o status.`}
            items={report.pending_stuck}
            detail={(o) => `${o.age_min ?? 0} min`}
          />
          <CheckCard
            title="Precisam de revisão"
            help="Pedidos marcados para conferência manual. Confira o pagamento antes de preparar."
            items={report.needs_review}
            detail={(o) => o.status ?? ""}
          />
          <CheckCard
            title="Possível falha no aviso do Mercado Pago"
            help="Pagamento pode ter sido feito, mas o pedido não foi confirmado. Confira no app do Mercado Pago."
            items={report.webhook_suspect}
            detail={(o) => `${o.age_min ?? 0} min`}
          />
          <CheckCard
            title="Falhas de cartão (24h)"
            help="Pedidos com 3 ou mais tentativas de cartão. Se forem muitas, ofereça Pix."
            items={report.card_failures_24h}
            detail={(o) => `${o.attempts ?? 0} tentativa(s)`}
          />

          <p className="text-xs text-muted-foreground">
            Último pagamento online: {fmtDate(report.last_online_paid_at)} · Atualizado em {fmtDate(report.generated_at)}
          </p>
    </>
  )

  if (!isDesktop) {
    return (
      <AdminScreen
        header={
          <AdminHeader
            variant="inner"
            backHref={ADMIN_MORE_HREF}
            backLabel="Voltar para Mais"
            kicker="Erros e monitoramento"
            title="Saúde"
            action={
              <AdminHeaderAction
                icon={RefreshCw}
                label="Atualizar"
                onClick={() => {
                  if (!loading) void load(minutes)
                }}
                className={loading ? "[&_svg]:animate-spin" : undefined}
              />
            }
          />
        }
      >
        <p className="text-[12px] font-medium text-[#6B6157]">
          Veja se algum pedido travou. Verde é tudo certo; vermelho pede sua atenção. Considerar parado após:
        </p>
        <AdminChips
          ariaLabel="Considerar parado após"
          options={MINUTE_OPTIONS.map((m) => ({ value: String(m), label: `${m} minutos` }))}
          value={String(minutes)}
          onChange={(v) => setMinutes(Number(v))}
        />
        {loading && !report && (
          <div role="status" aria-label="Carregando verificações" className="flex flex-col gap-3">
            <AdminSkeleton className="h-[84px] rounded-[22px]" />
            <AdminSkeleton className="h-[120px] rounded-[22px]" />
            <AdminSkeleton className="h-[120px] rounded-[22px]" />
          </div>
        )}
        {error && <AdminErrorBanner title={error} onRetry={() => void load(minutes)} />}
        {report && !error && (
          <div className="grid grid-cols-2 gap-3">
            <AdminStatCard label="Loja agora" value={report.store_open ? "Aberta" : "Fechada"} tone={report.store_open ? "green" : "red"} />
            <AdminStatCard label="Pedidos 24h" value={report.orders_last_24h} />
          </div>
        )}
        {checks}
      </AdminScreen>
    )
  }

  const attention = report
    ? [report.awaiting_payment_stuck, report.pending_stuck, report.needs_review, report.webhook_suspect, report.card_failures_24h].reduce(
        (sum, list) => sum + (list?.length ?? 0),
        0,
      )
    : 0

  return (
    <DesktopPage>
      <DesktopPageHeader
        kicker="Erros e monitoramento"
        title="Saúde do Sistema"
        subtitle="Veja se algum pedido travou. Verde é tudo certo; vermelho pede sua atenção."
        actions={
          <DesktopButton onClick={() => void load(minutes)} disabled={loading}>
            <RefreshCw className={loading ? "h-4 w-4 animate-spin motion-reduce:animate-none" : "h-4 w-4"} aria-hidden />
            {loading ? "Atualizando..." : "Atualizar"}
          </DesktopButton>
        }
      />

      <div className="flex flex-wrap items-center gap-3">
        <span id="stuck-min-label" className="text-[13px] font-semibold text-[#6B6157]">
          Considerar parado após
        </span>
        <DesktopChips
          ariaLabel="Considerar parado após"
          options={MINUTE_OPTIONS.map((m) => ({ value: String(m), label: `${m} minutos` }))}
          value={String(minutes)}
          onChange={(v) => setMinutes(Number(v))}
        />
      </div>

      {offline && (
        <DesktopNotice
          tone="offline"
          title="Você está sem internet"
          description="O relatório mostrado pode estar desatualizado. Atualize quando a conexão voltar."
        />
      )}

      {error && <DesktopNotice tone="error" title={error} onRetry={() => void load(minutes)} />}

      {loading && !report && (
        <div role="status" aria-label="Carregando verificações" className="flex flex-col gap-5">
          <div className="grid grid-cols-3 gap-5">
            {[0, 1, 2].map((i) => (
              <AdminSkeleton key={i} className="h-[124px] rounded-[22px]" />
            ))}
          </div>
          <div className="grid grid-cols-2 gap-5">
            {[0, 1, 2, 3].map((i) => (
              <AdminSkeleton key={i} className="h-[132px] rounded-[22px]" />
            ))}
          </div>
        </div>
      )}

      {report && !error && (
        <>
          <div className="grid grid-cols-3 gap-5">
            <DesktopStatCard
              label="Loja agora"
              value={report.store_open ? "Aberta" : "Fechada"}
              valueTone={report.store_open ? "green" : "red"}
              icon={Store}
              iconTone={report.store_open ? "green" : "red"}
              detail="Estado atual da loja"
            />
            <DesktopStatCard
              label="Pedidos nas últimas 24h"
              value={report.orders_last_24h}
              icon={ShoppingBag}
              detail="Todos os pedidos recebidos"
            />
            <DesktopStatCard
              label="Itens com atenção"
              value={attention}
              valueTone={attention ? "red" : "green"}
              icon={attention ? AlertTriangle : CheckCircle2}
              iconTone={attention ? "red" : "green"}
              detail={attention ? "Confira as verificações abaixo" : "Nenhum pedido travado"}
            />
          </div>

          <div className={loading ? "grid grid-cols-2 gap-5 opacity-60 transition-opacity" : "grid grid-cols-2 gap-5 transition-opacity"} aria-busy={loading}>
            <CheckCard
              title="Pagamento não concluído"
              help={`Pedidos aguardando pagamento há mais de ${report.stuck_minutes} min. Fale com o cliente ou cancele o pedido.`}
              items={report.awaiting_payment_stuck}
              detail={(o) => `${o.payment_method ?? ""} · ${o.age_min ?? 0} min`}
            />
            <CheckCard
              title="Pedidos parados"
              help={`Pedidos pagos que não avançaram há mais de ${report.stuck_minutes} min. Abra o Gestor de Pedidos e atualize o status.`}
              items={report.pending_stuck}
              detail={(o) => `${o.age_min ?? 0} min`}
            />
            <CheckCard
              title="Precisam de revisão"
              help="Pedidos marcados para conferência manual. Confira o pagamento antes de preparar."
              items={report.needs_review}
              detail={(o) => o.status ?? ""}
            />
            <CheckCard
              title="Possível falha no aviso do Mercado Pago"
              help="Pagamento pode ter sido feito, mas o pedido não foi confirmado. Confira no app do Mercado Pago."
              items={report.webhook_suspect}
              detail={(o) => `${o.age_min ?? 0} min`}
            />
            <CheckCard
              title="Falhas de cartão (24h)"
              help="Pedidos com 3 ou mais tentativas de cartão. Se forem muitas, ofereça Pix."
              items={report.card_failures_24h}
              detail={(o) => `${o.attempts ?? 0} tentativa(s)`}
            />
          </div>

          <p className="text-[12px] font-medium text-[#9C9188] tabular-nums">
            Último pagamento online: {fmtDate(report.last_online_paid_at)} · Atualizado em {fmtDate(report.generated_at)}
          </p>
        </>
      )}
    </DesktopPage>
  )
}
