"use client"

// Avaliações no mobile (< 1024px). Só apresentação: dados e ações ficam em page.tsx.

import { Check, Copy, MessageCircle, MessageSquare, RefreshCw, Star } from "lucide-react"
import {
  AdminButton,
  AdminChips,
  AdminEmptyState,
  AdminErrorBanner,
  AdminHeader,
  AdminHeaderAction,
  AdminIconChip,
  AdminScreen,
  AdminSkeleton,
  GlassCard,
} from "@/components/admin/admin-kit"
import { ADMIN_MORE_HREF } from "@/components/admin/admin-nav"

interface Item {
  id: string
  order_id: string
  customer_name: string
  customer_phone: string | null
  rating: number
  comment: string | null
  created_at: string
}

type Filter = "all" | "5" | "4" | "critical" | "with_comment"

const stars = (rating: number) => {
  const n = Math.max(0, Math.min(5, Math.round(rating)))
  return "★".repeat(n) + "☆".repeat(5 - n)
}

export function FeedbacksMobileView<T extends Item>({
  items,
  stats,
  csat,
  withCommentCount,
  filter,
  onFilter,
  loading,
  loadError,
  onReload,
  copiedId,
  onCopy,
  onWhatsApp,
  relativeTime,
}: {
  items: T[]
  stats: { total: number; average: number; distribution: Record<1 | 2 | 3 | 4 | 5, number> }
  csat: number | null
  withCommentCount: number
  filter: Filter
  onFilter: (filter: Filter) => void
  loading: boolean
  loadError: boolean
  onReload: () => void
  copiedId: string | null
  onCopy: (item: T) => void
  onWhatsApp: (item: T) => void
  relativeTime: (date: string) => string
}) {
  const d = stats.distribution
  const reputation = stats.average >= 4.5 ? "Super Restaurante" : stats.average >= 4 ? "Muito Bom" : "Regular"
  const goal = csat === null ? "Sem avaliações" : csat >= 90 ? "Meta atingida" : "Abaixo da meta"

  return (
    <AdminScreen
      header={
        <AdminHeader
          variant="inner"
          backHref={ADMIN_MORE_HREF}
          backLabel="Voltar para Mais"
          kicker="Notas e comentários"
          title="Avaliações"
          action={
            <AdminHeaderAction
              icon={RefreshCw}
              label="Atualizar dados"
              onClick={() => {
                if (!loading) onReload()
              }}
              className={loading ? "[&_svg]:animate-spin" : undefined}
            />
          }
        />
      }
    >
      {loadError && (
        <AdminErrorBanner title="Não foi possível carregar as avaliações" description="Verifique sua conexão e tente novamente." onRetry={onReload} />
      )}

      {loading && stats.total === 0 ? (
        <div role="status" aria-label="Carregando avaliações" className="flex flex-col gap-3">
          <AdminSkeleton className="h-[250px] rounded-[28px]" />
          <AdminSkeleton className="h-9" />
          <AdminSkeleton className="h-[170px] rounded-[22px]" />
        </div>
      ) : (
        <>
          <section
            aria-label="Nota da loja"
            className="flex flex-col gap-3 rounded-[28px] border border-[#FFC53D]/35 bg-gradient-to-br from-[#2A2119] to-[#4A2A12] p-5 text-white shadow-[0_18px_40px_rgba(90,48,0,0.3)]"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-[40px] font-extrabold leading-none">
                {stats.average > 0 ? stats.average.toFixed(1).replace(".", ",") : "—"}
                <span className="sr-only"> de 5 estrelas</span>
              </p>
              <span className="rounded-full bg-[#FFC53D]/18 px-3 py-1.5 text-[11px] font-bold text-[#FFC53D]">{reputation}</span>
            </div>
            <p className="text-[12px] font-semibold text-[#D9CBB8]">
              {csat === null ? "—" : `${csat}%`} satisfeitos (CSAT) · {stats.total} avaliações · {goal} (meta ≥ 90%)
            </p>
            <ul className="flex flex-col gap-2">
              {([5, 4, 3, 2, 1] as const).map((r) => (
                <li key={r} className="flex items-center gap-2 text-[11px] font-bold text-[#D9CBB8]">
                  <span className="w-6">{r}★</span>
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/12">
                    <span className="block h-full rounded-full bg-[#FFC53D]" style={{ width: `${stats.total ? ((d[r] || 0) / stats.total) * 100 : 0}%` }} />
                  </span>
                  <span className="w-7 text-right tabular-nums">{d[r] || 0}</span>
                </li>
              ))}
            </ul>
          </section>

          <AdminChips<Filter>
            ariaLabel="Filtrar avaliações"
            value={filter}
            onChange={onFilter}
            options={[
              { value: "all", label: "Todas", count: stats.total },
              { value: "5", label: "5★", count: d[5] || 0 },
              { value: "4", label: "4★", count: d[4] || 0 },
              { value: "critical", label: "Críticas 1-3★", count: (d[1] || 0) + (d[2] || 0) + (d[3] || 0) },
              { value: "with_comment", label: "Com comentários", count: withCommentCount },
            ]}
          />

          {items.length === 0 ? (
            !loadError && (
              <AdminEmptyState
                icon={MessageSquare}
                title="Nenhuma avaliação encontrada"
                description="Não há avaliações correspondentes a este filtro no momento."
                action={
                  filter !== "all" ? (
                    <AdminButton variant="ghost" onClick={() => onFilter("all")}>
                      Ver todas
                    </AdminButton>
                  ) : undefined
                }
              />
            )
          ) : (
            items.map((item) => (
              <GlassCard key={item.id}>
                <div className="flex items-center gap-3">
                  <AdminIconChip icon={Star} />
                  <div className="min-w-0">
                    <h2 className="truncate text-[14px] font-extrabold">{item.customer_name || "Cliente"}</h2>
                    <p className="text-[12px] font-bold text-[#A16207]">
                      <span role="img" aria-label={`${item.rating} de 5 estrelas`}>
                        {stars(item.rating)}
                      </span>{" "}
                      · {relativeTime(item.created_at)}
                    </p>
                  </div>
                </div>
                {item.comment ? (
                  <p className="break-words text-[13px] font-medium">{item.comment}</p>
                ) : (
                  <p className="text-[12px] font-medium italic text-[#6B6157]">Cliente avaliou sem comentário por escrito.</p>
                )}
                <p className="text-[11px] font-medium text-[#9C9188]">
                  Pedido #{String(item.order_id || "").slice(0, 6).toUpperCase()}
                  {item.customer_phone ? ` · ${item.customer_phone}` : ""}
                </p>
                <div className="flex gap-2">
                  {item.customer_phone && (
                    <AdminButton variant="ghost" className="flex-1 px-2" onClick={() => onWhatsApp(item)}>
                      <MessageCircle className="h-4 w-4" />
                      WhatsApp
                    </AdminButton>
                  )}
                  <AdminButton variant="ghost" className="flex-1 px-2" onClick={() => onCopy(item)}>
                    {copiedId === item.id ? <Check className="h-4 w-4 text-[#15803D]" /> : <Copy className="h-4 w-4" />}
                    {copiedId === item.id ? "Copiado!" : "Copiar resposta"}
                  </AdminButton>
                </div>
              </GlassCard>
            ))
          )}
        </>
      )}
    </AdminScreen>
  )
}
