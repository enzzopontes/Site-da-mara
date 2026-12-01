"use client"

import { useCallback, useEffect, useState } from "react"
import { AlertTriangle, CheckCircle2, Loader2, RefreshCw, Store } from "lucide-react"
import { Button } from "@/components/ui/button"
import { getSupabaseBrowserClient } from "@/lib/supabase/client"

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
  return (
    <section
      className={`rounded-xl border p-4 ${ok ? "border-green-300 bg-green-50" : "border-red-300 bg-red-50"}`}
    >
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-base font-semibold text-foreground">{title}</h2>
        <span
          className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
            ok ? "bg-green-600 text-white" : "bg-red-600 text-white"
          }`}
        >
          {ok ? <CheckCircle2 className="h-3.5 w-3.5" aria-hidden /> : <AlertTriangle className="h-3.5 w-3.5" aria-hidden />}
          {ok ? "Tudo certo" : `Atenção: ${list.length}`}
        </span>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">{help}</p>
      {!ok && (
        <ul className="mt-3 space-y-1.5">
          {list.map((o) => (
            <li key={o.id} className="flex items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 text-sm">
              <span className="font-medium">Pedido #{o.order_number ?? o.id.slice(0, 8)}</span>
              <span className="text-muted-foreground">{detail(o)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default function AdminSaudePage() {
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

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 p-4">
      <header className="space-y-3">
        <div>
          <h1 className="text-xl font-bold">Saúde do Sistema</h1>
          <p className="text-sm text-muted-foreground">
            Veja se algum pedido travou. Verde é tudo certo; vermelho pede sua atenção.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="stuck-min" className="text-sm text-muted-foreground">
            Considerar parado após
          </label>
          <select
            id="stuck-min"
            value={minutes}
            onChange={(e) => setMinutes(Number(e.target.value))}
            className="h-10 rounded-md border bg-background px-3 text-sm"
          >
            {MINUTE_OPTIONS.map((m) => (
              <option key={m} value={m}>
                {m} minutos
              </option>
            ))}
          </select>
          <Button onClick={() => load(minutes)} disabled={loading} className="h-10">
            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden /> : <RefreshCw className="mr-2 h-4 w-4" aria-hidden />}
            Atualizar
          </Button>
        </div>
      </header>

      {loading && !report && (
        <div role="status" className="flex items-center gap-2 rounded-xl border p-4 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Carregando verificações...
        </div>
      )}

      {error && (
        <div role="alert" className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-800">
          {error}
        </div>
      )}

      {report && !error && (
        <>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border bg-card p-3">
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Store className="h-3.5 w-3.5" aria-hidden /> Loja agora
              </p>
              <p className="text-lg font-semibold">{report.store_open ? "Aberta" : "Fechada"}</p>
            </div>
            <div className="rounded-xl border bg-card p-3">
              <p className="text-xs text-muted-foreground">Pedidos nas últimas 24h</p>
              <p className="text-lg font-semibold">{report.orders_last_24h}</p>
            </div>
          </div>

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
            help="Clientes com tentativas de cartão recusadas. Se forem muitas, ofereça Pix."
            items={report.card_failures_24h}
            detail={(o) => `${o.attempts ?? 0} tentativa(s)`}
          />

          <p className="text-xs text-muted-foreground">
            Último pagamento online: {fmtDate(report.last_online_paid_at)} · Atualizado em {fmtDate(report.generated_at)}
          </p>
        </>
      )}
    </div>
  )
}
