"use client"

import { appToast } from "@/lib/app-toast"

import { useEffect, useState, useMemo } from "react"
import { useAuth } from "@/lib/auth-context"
import { useRouter } from "next/navigation"
import { AdminTableSkeleton } from "@/components/skeletons/admin-skeleton"
import {
  Star,
  MessageSquare,
  Phone,
  Package,
  RefreshCw,
  ThumbsUp,
  MessageCircle,
  Copy,
  Check,
} from "lucide-react"
import { supabase } from "@/lib/supabase-fix"
import { isAdmin as checkIsAdminRole } from "@/lib/supabase/admin"
import { AdminSkeleton, useAdminIsDesktop } from "@/components/admin/admin-kit"
import {
  DesktopButton,
  DesktopCard,
  DesktopCardTitle,
  DesktopChips,
  DesktopEmptyState,
  DesktopIconChip,
  DesktopNotice,
  DesktopPage,
  DesktopPageHeader,
  DesktopPill,
  useAdminOffline,
} from "@/components/admin/admin-desktop-kit"
import { FeedbacksMobileView } from "./mobile-view"

interface Feedback {
  id: string
  order_id: string
  customer_name: string
  customer_phone: string | null
  rating: number
  comment: string | null
  created_at: string
}

type FilterType = "all" | "5" | "4" | "critical" | "with_comment"

export default function AdminFeedbacksPage() {
  const { user, loading } = useAuth()
  const router = useRouter()
  const isDesktop = useAdminIsDesktop()
  const offline = useAdminOffline()
  const [isAdmin, setIsAdmin] = useState(false)
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([])
  const [isLoadingFeedbacks, setIsLoadingFeedbacks] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [filter, setFilter] = useState<FilterType>("all")
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [stats, setStats] = useState({
    total: 0,
    average: 0,
    distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
  })

  useEffect(() => {
    if (!loading) {
      if (!user) {
        router.push("/login")
      } else {
        let active = true
        checkIsAdminRole(user.id)
          .then((allowed) => {
            if (!active) return
            if (allowed) {
              setIsAdmin(true)
              loadFeedbacks()
            } else {
              appToast.error("Acesso negado", "Você não tem permissão para acessar esta página.")
              router.push("/")
            }
          })
          .catch(() => {
            if (active) router.push("/")
          })
        return () => {
          active = false
        }
      }
    }
  }, [user, loading, router])

  const loadFeedbacks = async () => {
    setIsLoadingFeedbacks(true)
    setLoadError(false)
    try {
      if (!supabase) {
        console.error("Supabase não inicializado")
        setLoadError(true)
        return
      }

      const { data, error } = await supabase
        .from("feedbacks")
        .select("*")
        .order("created_at", { ascending: false })

      if (error) throw error

      setFeedbacks(data || [])
      calculateStats(data || [])
    } catch (error: any) {
      console.error("Erro ao carregar feedbacks:", error.message || error)
      setLoadError(true)
    } finally {
      setIsLoadingFeedbacks(false)
    }
  }

  const calculateStats = (feedbacksData: Feedback[]) => {
    const total = feedbacksData.length
    const sum = feedbacksData.reduce((acc, fb) => acc + (fb.rating || 0), 0)
    const average = total > 0 ? sum / total : 0

    const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
    feedbacksData.forEach((fb) => {
      const r = Math.round(fb.rating)
      if (r in distribution) {
        distribution[r as keyof typeof distribution]++
      }
    })

    setStats({ total, average, distribution })
  }

  const csatPercentage = useMemo(() => {
    if (stats.total === 0) return null
    const satisfied = (stats.distribution[4] || 0) + (stats.distribution[5] || 0)
    return Math.round((satisfied / stats.total) * 100)
  }, [stats])

  const filteredFeedbacks = useMemo(() => {
    return feedbacks.filter((fb) => {
      if (filter === "5") return fb.rating === 5
      if (filter === "4") return fb.rating === 4
      if (filter === "critical") return fb.rating <= 3
      if (filter === "with_comment") return Boolean(fb.comment && fb.comment.trim().length > 0)
      return true
    })
  }, [feedbacks, filter])

  const getRelativeTime = (dateString: string) => {
    try {
      const date = new Date(dateString)
      const now = new Date()
      const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000)

      if (diffInSeconds < 60) return "Agora mesmo"
      if (diffInSeconds < 3600) return `Há ${Math.floor(diffInSeconds / 60)} min`
      if (diffInSeconds < 86400) return `Há ${Math.floor(diffInSeconds / 3600)} h`
      if (diffInSeconds < 172800) return "Ontem"
      if (diffInSeconds < 604800) return `Há ${Math.floor(diffInSeconds / 86400)} dias`
      return date.toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" })
    } catch {
      return dateString
    }
  }

  const handleWhatsAppReply = (feedback: Feedback) => {
    const cleanPhone = (feedback.customer_phone || "").replace(/\D/g, "")
    if (!cleanPhone) {
      appToast.info("Contato indisponível", "Este cliente não cadastrou telefone de contato.")
      return
    }
    const fullPhone = cleanPhone.startsWith("55") ? cleanPhone : `55${cleanPhone}`
    const orderCode = String(feedback.order_id || "").slice(0, 6).toUpperCase()
    const name = feedback.customer_name?.trim() || "Cliente"

    const message =
      feedback.rating >= 4
        ? `Olá, ${name}! Tudo bem? Agradecemos imensamente pela sua avaliação de ${feedback.rating} estrelas no pedido #${orderCode} da Batata Top! Ficamos muito felizes que curtiu. Conte sempre com a gente! 🥔✨`
        : `Olá, ${name}! Vimos sua avaliação sobre o pedido #${orderCode} na Batata Top. Sua experiência é muito importante para nós! Gostaríamos de entender o ocorrido para melhorar nosso serviço.`

    window.open(`https://wa.me/${fullPhone}?text=${encodeURIComponent(message)}`, "_blank")
  }

  const handleCopyReplyTemplate = (feedback: Feedback) => {
    const orderCode = String(feedback.order_id || "").slice(0, 6).toUpperCase()
    const name = feedback.customer_name?.trim() || "Cliente"
    const message =
      feedback.rating >= 4
        ? `Olá, ${name}! Muito obrigado pela avaliação de ${feedback.rating} estrelas no pedido #${orderCode}! Batata Top agradece pela preferência! 🍟💛`
        : `Olá, ${name}! Sentimos muito que sua experiência no pedido #${orderCode} não tenha sido perfeita. Estamos à disposição para resolver!`

    navigator.clipboard.writeText(message)
    setCopiedId(feedback.id)
    setTimeout(() => setCopiedId(null), 2500)
  }

  if (loading || !isAdmin) {
    return <AdminTableSkeleton rows={6} />
  }

  if (!isDesktop) {
    return (
      <FeedbacksMobileView
        items={filteredFeedbacks}
        stats={stats}
        csat={csatPercentage}
        withCommentCount={feedbacks.filter((f) => f.comment && f.comment.trim().length > 0).length}
        filter={filter}
        onFilter={setFilter}
        loading={isLoadingFeedbacks}
        loadError={loadError}
        onReload={loadFeedbacks}
        copiedId={copiedId}
        onCopy={handleCopyReplyTemplate}
        onWhatsApp={handleWhatsAppReply}
        relativeTime={getRelativeTime}
      />
    )
  }

  const withCommentCount = feedbacks.filter((f) => f.comment && f.comment.trim().length > 0).length
  const criticalCount = (stats.distribution[1] || 0) + (stats.distribution[2] || 0) + (stats.distribution[3] || 0)
  const reputation = stats.average >= 4.5 ? "Super Restaurante" : stats.average >= 4.0 ? "Muito Bom" : "Regular"
  const filterOptions: { value: FilterType; label: string; count: number }[] = [
    { value: "all", label: "Todos", count: stats.total },
    { value: "5", label: "5 Estrelas", count: stats.distribution[5] || 0 },
    { value: "4", label: "4 Estrelas", count: stats.distribution[4] || 0 },
    { value: "critical", label: "Críticas 1-3★", count: criticalCount },
    { value: "with_comment", label: "Com comentários", count: withCommentCount },
  ]

  return (
    <DesktopPage>
      <DesktopPageHeader
        kicker="Notas e comentários"
        title="Avaliações & Reputação"
        subtitle="Monitore a reputação da loja e o índice de satisfação dos clientes"
        actions={
          <DesktopButton variant="ghost" onClick={loadFeedbacks} disabled={isLoadingFeedbacks}>
            <RefreshCw className={`h-4 w-4 text-[#A16207] ${isLoadingFeedbacks ? "animate-spin motion-reduce:animate-none" : ""}`} aria-hidden />
            {isLoadingFeedbacks ? "Atualizando..." : "Atualizar dados"}
          </DesktopButton>
        }
      />

      {offline && (
        <DesktopNotice
          tone="offline"
          title="Você está sem internet"
          description="As avaliações mostradas podem estar desatualizadas. Atualize quando a conexão voltar."
        />
      )}

      {loadError && (
        <DesktopNotice
          tone="error"
          title="Não foi possível carregar as avaliações"
          description="Verifique sua conexão e tente novamente."
          onRetry={loadFeedbacks}
        />
      )}

      <div className="grid grid-cols-12 gap-5">
        {/* Nota da loja + distribuição */}
        <section
          aria-label="Nota da loja"
          className="col-span-8 flex min-w-0 gap-8 rounded-[28px] border border-[#FFC53D]/35 bg-gradient-to-br from-[#2A2119] to-[#4A2A12] p-6 text-white shadow-[0_18px_40px_rgba(90,48,0,0.3)]"
        >
          <div className="flex w-[220px] shrink-0 flex-col justify-between gap-4">
            <div>
              <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-white/60">Nota da Loja</p>
              <p className="mt-1 text-[64px] font-extrabold leading-none tracking-[-0.03em] tabular-nums">
                {stats.average > 0 ? stats.average.toFixed(1).replace(".", ",") : "—"}
              </p>
              <div className="mt-2 flex items-center gap-0.5" aria-label={`${stats.average.toFixed(1)} de 5 estrelas`}>
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star
                    key={s}
                    aria-hidden
                    className="h-4 w-4"
                    style={{
                      fill: s <= Math.round(stats.average) ? "#FFC53D" : "rgba(255,255,255,0.18)",
                      color: s <= Math.round(stats.average) ? "#FFC53D" : "rgba(255,255,255,0.18)",
                    }}
                  />
                ))}
                <span className="ml-1.5 text-[12px] font-medium text-white/60">de 5.0 estrelas</span>
              </div>
            </div>
            <div className="flex items-end justify-between gap-3 border-t border-white/10 pt-3">
              <div>
                <p className="text-[11px] font-medium text-white/60">Total avaliações</p>
                <p className="text-[20px] font-extrabold tabular-nums">{stats.total}</p>
              </div>
              <div className="text-right">
                <p className="text-[11px] font-medium text-white/60">Reputação</p>
                <span className="mt-1 inline-flex rounded-full bg-[#FFC53D]/18 px-2.5 py-[5px] text-[11px] font-bold text-[#FFC53D]">
                  {reputation}
                </span>
              </div>
            </div>
          </div>

          <div className="flex min-w-0 flex-1 flex-col justify-center gap-2.5">
            <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-white/60">Distribuição das Notas</p>
            {[5, 4, 3, 2, 1].map((rating) => {
              const count = stats.distribution[rating as keyof typeof stats.distribution] || 0
              const pct = stats.total > 0 ? (count / stats.total) * 100 : 0
              return (
                <div key={rating} className="flex items-center gap-3">
                  <span className="w-8 text-[13px] font-bold tabular-nums">{rating}★</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/12">
                    <div
                      className="h-full rounded-full bg-[#FFC53D] transition-[width] duration-500 motion-reduce:transition-none"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-10 text-right text-[12px] font-bold text-white/60 tabular-nums">{count}</span>
                </div>
              )
            })}
          </div>
        </section>

        {/* CSAT */}
        <DesktopCard className="col-span-4 justify-between">
          <DesktopCardTitle
            title="Índice CSAT"
            subtitle="Clientes que avaliaram com 4 ou 5 estrelas."
            aside={<DesktopIconChip icon={ThumbsUp} tone="green" size={40} />}
          />
          <div className="flex items-baseline gap-2">
            <span className="text-[40px] font-extrabold leading-none text-[#15803D] tabular-nums">
              {csatPercentage !== null ? `${csatPercentage}%` : "—"}
            </span>
            <span className="text-[13px] font-bold text-[#6B6157]">satisfeitos</span>
          </div>
          <div className="border-t border-[#ECE7E0] pt-3">
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#1F1B16]/[0.06]">
              <div
                className="h-full rounded-full bg-[#15803D] transition-[width] duration-500 motion-reduce:transition-none"
                style={{ width: `${csatPercentage ?? 0}%` }}
              />
            </div>
            <div className="mt-2 flex items-center justify-between text-[11px] font-bold">
              <span className="text-[#9C9188]">Meta: &ge; 90%</span>
              <DesktopPill tone={csatPercentage === null ? "neutral" : csatPercentage >= 90 ? "green" : "amber"}>
                {csatPercentage === null ? "Sem avaliações" : csatPercentage >= 90 ? "Meta atingida" : "Abaixo da meta"}
              </DesktopPill>
            </div>
          </div>
        </DesktopCard>
      </div>

      <DesktopChips ariaLabel="Filtrar avaliações" options={filterOptions} value={filter} onChange={setFilter} />

      {isLoadingFeedbacks ? (
        <div role="status" aria-label="Carregando avaliações" className="grid grid-cols-2 gap-5">
          {[0, 1, 2, 3].map((i) => (
            <AdminSkeleton key={i} className="h-[210px] rounded-[22px]" />
          ))}
        </div>
      ) : filteredFeedbacks.length === 0 ? (
        <DesktopEmptyState
          icon={MessageSquare}
          title="Nenhuma avaliação encontrada"
          description="Não há avaliações correspondentes a este filtro no momento."
          action={
            filter !== "all" ? (
              <DesktopButton variant="ghost" onClick={() => setFilter("all")}>
                Ver todas
              </DesktopButton>
            ) : undefined
          }
        />
      ) : (
        <ul className="grid grid-cols-2 gap-5">
          {filteredFeedbacks.map((feedback) => (
            <li key={feedback.id} className="min-w-0">
              <DesktopCard className="h-full">
                <div className="flex items-start gap-3">
                  <span
                    aria-hidden
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[#E3A008]/14 text-[15px] font-extrabold text-[#A16207]"
                  >
                    {(feedback.customer_name || "C").charAt(0).toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="truncate text-[15px] font-extrabold text-[#1F1B16]">{feedback.customer_name || "Cliente"}</h3>
                      <span className="shrink-0 text-[12px] font-medium text-[#9C9188]">{getRelativeTime(feedback.created_at)}</span>
                    </div>
                    <div className="mt-1 flex items-center gap-1.5">
                      <div className="flex items-center gap-0.5" aria-label={`${feedback.rating} de 5 estrelas`}>
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            aria-hidden
                            className="h-3.5 w-3.5"
                            style={{
                              fill: s <= feedback.rating ? "#E3A008" : "#ECE7E0",
                              color: s <= feedback.rating ? "#E3A008" : "#ECE7E0",
                            }}
                          />
                        ))}
                      </div>
                      <span className="text-[12px] font-extrabold tabular-nums text-[#A16207]">{feedback.rating}.0</span>
                    </div>
                  </div>
                </div>

                {feedback.comment ? (
                  <p className="rounded-[16px] border border-[#ECE7E0] bg-white/75 px-3.5 py-3 text-[13px] font-medium leading-relaxed text-[#1F1B16]">
                    &ldquo;{feedback.comment}&rdquo;
                  </p>
                ) : (
                  <p className="text-[12px] font-medium italic text-[#9C9188]">Cliente avaliou sem comentário por escrito.</p>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  <DesktopPill tone="neutral">
                    <Package className="h-3 w-3" aria-hidden />
                    Pedido #{String(feedback.order_id || "").slice(0, 6).toUpperCase()}
                  </DesktopPill>
                  {feedback.customer_phone && (
                    <DesktopPill tone="neutral">
                      <Phone className="h-3 w-3" aria-hidden />
                      {feedback.customer_phone}
                    </DesktopPill>
                  )}
                </div>

                <div className="mt-auto flex gap-3 border-t border-[#ECE7E0] pt-3">
                  {feedback.customer_phone && (
                    <DesktopButton variant="success" className="flex-1" onClick={() => handleWhatsAppReply(feedback)}>
                      <MessageCircle className="h-4 w-4" aria-hidden />
                      WhatsApp
                    </DesktopButton>
                  )}
                  <DesktopButton variant="ghost" className="flex-1" onClick={() => handleCopyReplyTemplate(feedback)}>
                    {copiedId === feedback.id ? (
                      <>
                        <Check className="h-4 w-4 text-[#15803D]" aria-hidden />
                        Copiado!
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4 text-[#A16207]" aria-hidden />
                        Copiar Resposta
                      </>
                    )}
                  </DesktopButton>
                </div>
              </DesktopCard>
            </li>
          ))}
        </ul>
      )}
      <span className="sr-only" role="status" aria-live="polite">
        {copiedId ? "Resposta copiada" : ""}
      </span>
    </DesktopPage>
  )
}
