"use client"

import { appToast } from "@/lib/app-toast"
import { useEffect, useState, useCallback, useMemo } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/auth-context"
import { isAdmin as checkIsAdmin } from "@/lib/supabase/admin"
import { getSupabaseBrowserClient } from "@/lib/supabase/client"
import { cn } from "@/lib/utils"
import {
  Bell,
  Plus,
  Send,
  Trash2,
  Calendar,
  Clock,
  Sparkles,
  Users,
  CheckCircle2,
  AlertCircle,
  Smartphone,
  RefreshCw,
  Gift,
  X,
  Eye,
  Megaphone,
  Heart,
  Beer,
  Smile,
  Flame,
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
  desktopFocus,
  useAdminOffline,
} from "@/components/admin/admin-desktop-kit"
import {
  DesktopConfirmModal,
  DesktopMarketingSkeleton,
  DesktopModalSectionLabel,
  DesktopSwitchRow,
} from "@/components/admin/marketing-desktop-kit"
import {
  AdminButton,
  AdminChips,
  AdminEmptyState,
  AdminErrorBanner,
  AdminHeader,
  AdminHeaderAction,
  AdminIconChip,
  AdminPill,
  AdminScreen,
  AdminSectionTitle,
  AdminSkeleton,
  AdminStatCard,
  GlassCard,
  adminFocus,
  useAdminIsDesktop,
} from "@/components/admin/admin-kit"
import {
  AdminField,
  AdminSegmented,
  AdminSheet,
  AdminSheetBlock,
  AdminSheetButton,
  adminInputClass,
} from "@/components/admin/admin-sheet"
import { AdminConfirmSheet, AdminMarketingSkeleton, AdminSwitchRow } from "@/components/admin/marketing-mobile-kit"
import { ADMIN_MORE_HREF } from "@/components/admin/admin-nav"

// Templates Oficiais de Campanhas (Paridade com App Mobile)
const CAMPAIGN_TEMPLATES = [
  {
    id: "dia_das_maes",
    name: "Dia das Mães",
    badge: "ESPECIAL DIA DAS MÃES",
    icon: Heart,
    title: "❤️ Mãe merece o melhor hoje!",
    body: "Surpreenda sua mãe com uma Batata Recheada quentinha e irresistível. Presenteie com desconto exclusivo!",
    suggestedCouponCode: "MAETOP15",
    suggestedDiscountType: "percentage" as const,
    suggestedDiscountValue: "15",
    suggestedMinOrder: "40",
    suggestedBanner: "https://images.unsplash.com/photo-1518495973542-4542c06a5843?auto=format&fit=crop&w=800&q=80",
    description: "Foco no almoço ou jantar de Dia das Mães.",
  },
  {
    id: "dia_dos_pais",
    name: "Dia dos Pais",
    badge: "ESPECIAL DIA DOS PAIS",
    icon: Beer,
    title: "🥔 O paizão merece Batata Top!",
    body: "Hoje a conta do paizão tem desconto especial. Peça aquela batata recheada caprichada com frete grátis!",
    suggestedCouponCode: "PAITOP10",
    suggestedDiscountType: "fixed" as const,
    suggestedDiscountValue: "10",
    suggestedMinOrder: "45",
    suggestedBanner: "https://images.unsplash.com/photo-1541592106381-b31e9677c0e5?auto=format&fit=crop&w=800&q=80",
    description: "Incentivo a pedidos em família no fim de semana.",
  },
  {
    id: "dia_das_criancas",
    name: "Dia das Crianças",
    badge: "FESTA DAS CRIANÇAS",
    icon: Smile,
    title: "🎉 Alegria em dobro pra criançada!",
    body: "Batata quentinha + muito queijo e bacon! A diversão dos pequenos tá garantida com desconto especial.",
    suggestedCouponCode: "CRIANCATOP",
    suggestedDiscountType: "percentage" as const,
    suggestedDiscountValue: "20",
    suggestedMinOrder: "50",
    suggestedBanner: "https://images.unsplash.com/photo-1502086223501-7ea6ecd79368?auto=format&fit=crop&w=800&q=80",
    description: "Foco no público infantil e combos família.",
  },
  {
    id: "sexta_batata",
    name: "Sexta da Batata",
    badge: "SEXTATOP",
    icon: Flame,
    title: "🔥 Sextou com a Batata mais recheada da cidade!",
    body: "Sexta pede descanso na cozinha! Peça agora e receba quentinho no conforto de casa com desconto.",
    suggestedCouponCode: "SEXTATOP",
    suggestedDiscountType: "fixed" as const,
    suggestedDiscountValue: "8",
    suggestedMinOrder: "40",
    suggestedBanner: "https://images.unsplash.com/photo-1541592106381-b31e9677c0e5?auto=format&fit=crop&w=800&q=80",
    description: "Disparo no pico da noite de sexta-feira.",
  },
]

interface Campaign {
  id: string
  title: string
  body: string
  image_url?: string | null
  badge_label?: string | null
  coupon_id?: string | null
  scheduled_for: string
  status: "draft" | "scheduled" | "processing" | "completed" | "failed" | "cancelled"
  target_audience: "all" | "with_orders" | "without_orders"
  total_recipients: number
  success_count: number
  failure_count: number
  sent_at?: string | null
  created_at: string
  coupons?: {
    code: string
    discount_value: number
    discount_type: string
    active: boolean
  } | null
}

export default function AdminCampanhasPage() {
  const { user, loading: authLoading } = useAuth()
  const router = useRouter()
  const [isAdmin, setIsAdmin] = useState(false)
  const [checking, setChecking] = useState(true)

  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [tokenCount, setTokenCount] = useState<number>(0)
  const [activeTab, setActiveTab] = useState<"scheduled" | "history">("scheduled")
  const isDesktop = useAdminIsDesktop()
  const isOffline = useAdminOffline()
  const [sheetTab, setSheetTab] = useState<"form" | "preview">("form")
  const [loadError, setLoadError] = useState(false)

  // Modal de Criação
  const [modalOpen, setModalOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null)
  const [pendingConfirm, setPendingConfirm] = useState<{
    title: string
    description: string
    confirmLabel: string
    destructive: boolean
    onConfirm: () => Promise<void> | void
  } | null>(null)

  // Form State
  const [title, setTitle] = useState("")
  const [body, setBody] = useState("")
  const [badgeLabel, setBadgeLabel] = useState("")
  const [imageUrl, setImageUrl] = useState("")
  const [sendImmediately, setSendImmediately] = useState(false)
  const [scheduledDateTime, setScheduledDateTime] = useState(() => {
    const d = new Date()
    d.setHours(d.getHours() + 1)
    d.setMinutes(0)
    return d.toISOString().slice(0, 16)
  })

  // Cupom Vinculado
  const [hasCoupon, setHasCoupon] = useState(true)
  const [selectedCouponCode, setSelectedCouponCode] = useState("")
  const [availableCoupons, setAvailableCoupons] = useState<any[]>([])

  const supabase = useMemo(() => getSupabaseBrowserClient(), [])

  // 1. Guard de Autenticação
  useEffect(() => {
    if (authLoading) return
    if (!user) {
      router.push("/login")
      return
    }

    checkIsAdmin(user.id).then((allowed) => {
      setChecking(false)
      if (allowed) {
        setIsAdmin(true)
      } else {
        appToast.error("Acesso Negado", "Permissão administrativa obrigatória.")
        router.push("/")
      }
    })
  }, [user, authLoading, router])

  // 2. Carga de Dados
  const CAMPAIGNS_INFRA_READY = false

  const loadData = useCallback(async () => {
    if (!CAMPAIGNS_INFRA_READY) {
      setTokenCount(0)
      setCampaigns([])
      setLoading(false)
      setRefreshing(false)
      return
    }
    try {
      setLoading(true)
      setLoadError(false)

      // A. Contagem de tokens push
      const { count: tokens } = await supabase
        .from("user_push_tokens")
        .select("*", { count: "exact", head: true })
      setTokenCount(tokens || 0)

      // B. Campanhas
      const { data: camps, error: campErr } = await supabase
        .from("campaigns")
        .select("*, coupons (code, discount_value, discount_type, active)")
        .order("scheduled_for", { ascending: false })

      if (!campErr) {
        setCampaigns(camps || [])
      } else {
        setLoadError(true)
      }

      // C. Cupons Ativos para Seleção
      const { data: cups } = await supabase
        .from("coupons")
        .select("id, code, discount_value, discount_type, active")
        .eq("active", true)
        .order("discount_value", { ascending: false })

      if (cups) {
        setAvailableCoupons(cups)
      }
    } catch (err) {
      console.error("Erro ao carregar campanhas:", err)
      setLoadError(true)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [supabase])

  useEffect(() => {
    if (isAdmin) {
      loadData()
    }
  }, [isAdmin, loadData])

  const handleApplyTemplate = (tpl: typeof CAMPAIGN_TEMPLATES[0]) => {
    setTitle(tpl.title)
    setBody(tpl.body)
    setBadgeLabel(tpl.badge)
    setImageUrl(tpl.suggestedBanner)
    if (tpl.suggestedCouponCode) {
      setHasCoupon(true)
      setSelectedCouponCode(tpl.suggestedCouponCode)
    }
    appToast.info("Template Aplicado", `Campos preenchidos com o preset "${tpl.name}".`)
  }

  const handleSaveCampaign = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!CAMPAIGNS_INFRA_READY) {
      appToast.warning(
        "Módulo em preparação",
        "A infraestrutura de campanhas push (tabela campaigns e Edge Function) ainda está pendente de implantação."
      )
      return
    }
    if (!title.trim() || !body.trim()) {
      appToast.error("Campos Obrigatórios", "Informe título e mensagem da notificação.")
      return
    }

    setSubmitting(true)
    try {
      let couponId = null
      if (hasCoupon && selectedCouponCode) {
        const found = availableCoupons.find(
          (c) => c.code.toUpperCase() === selectedCouponCode.trim().toUpperCase()
        )
        if (found) {
          couponId = found.id
        }
      }

      const scheduledFor = sendImmediately
        ? new Date().toISOString()
        : new Date(scheduledDateTime).toISOString()

      const newCampaign = {
        title: title.trim(),
        body: body.trim(),
        badge_label: badgeLabel.trim() || null,
        image_url: imageUrl.trim() || null,
        coupon_id: couponId,
        scheduled_for: scheduledFor,
        status: sendImmediately ? "processing" : "scheduled",
        target_audience: "all",
      }

      const { data: inserted, error } = await supabase
        .from("campaigns")
        .insert(newCampaign)
        .select()
        .single()

      if (error) throw error

      if (sendImmediately && inserted?.id) {
        // Dispara Edge Function
        await supabase.functions.invoke("dispatch-campaign-push", {
          body: { campaignId: inserted.id },
        })
        appToast.success("Disparo Iniciado!", "Notificações push enviadas para a fila de transmissão.")
      } else {
        appToast.success("Campanha Agendada!", `Envio programado para ${new Date(scheduledFor).toLocaleString("pt-BR")}.`)
      }

      setModalOpen(false)
      resetForm()
      loadData()
    } catch (err: any) {
      console.error("Erro ao salvar campanha:", err)
      appToast.error("Erro ao Salvar", err.message || "Não foi possível criar a campanha.")
    } finally {
      setSubmitting(false)
    }
  }

  const resetForm = () => {
    setTitle("")
    setBody("")
    setBadgeLabel("")
    setImageUrl("")
    setSendImmediately(false)
    setSelectedCouponCode("")
    setHasCoupon(true)
  }

  const handleTriggerNow = (campaignId: string) => {
    setPendingConfirm({
      title: "Disparar campanha agora?",
      description: `Deseja disparar esta notificação agora para os ${tokenCount} dispositivos cadastrados?`,
      confirmLabel: "Disparar Agora",
      destructive: false,
      onConfirm: async () => {
        setActionLoadingId(campaignId)
        try {
          await supabase
            .from("campaigns")
            .update({ status: "processing", updated_at: new Date().toISOString() })
            .eq("id", campaignId)

          const { error } = await supabase.functions.invoke("dispatch-campaign-push", {
            body: { campaignId },
          })

          if (error) throw error

          appToast.success("Disparo Iniciado", "Notificações transmitidas em background!")
          loadData()
        } catch (err: any) {
          appToast.error("Erro no Disparo", err.message || "Falha ao acionar Edge Function.")
        } finally {
          setActionLoadingId(null)
        }
      },
    })
  }

  const handleCancelCampaign = (campaignId: string) => {
    setPendingConfirm({
      title: "Cancelar campanha agendada?",
      description: "Deseja cancelar o envio desta campanha agendada?",
      confirmLabel: "Cancelar Envio",
      destructive: true,
      onConfirm: async () => {
        setActionLoadingId(campaignId)
        try {
          await supabase
            .from("campaigns")
            .update({ status: "cancelled", updated_at: new Date().toISOString() })
            .eq("id", campaignId)

          appToast.info("Campanha Cancelada", "O agendamento foi desativado.")
          loadData()
        } catch {
          appToast.error("Erro", "Não foi possível cancelar a campanha.")
        } finally {
          setActionLoadingId(null)
        }
      },
    })
  }

  const handleDeleteCampaign = (campaignId: string) => {
    setPendingConfirm({
      title: "Excluir histórico da campanha?",
      description: "Excluir definitivamente o histórico desta campanha?",
      confirmLabel: "Excluir",
      destructive: true,
      onConfirm: async () => {
        setActionLoadingId(campaignId)
        try {
          await supabase.from("campaigns").delete().eq("id", campaignId)
          appToast.success("Removida", "Campanha excluída com sucesso.")
          loadData()
        } catch {
          appToast.error("Erro", "Não foi possível excluir o registro.")
        } finally {
          setActionLoadingId(null)
        }
      },
    })
  }

  if (authLoading || checking || !isAdmin) {
    return isDesktop ? (
      <DesktopMarketingSkeleton stats={3} />
    ) : (
      <>
        <div className="lg:hidden">
          <AdminMarketingSkeleton stats />
        </div>
        <div className="hidden lg:block">
          <DesktopMarketingSkeleton stats={3} />
        </div>
      </>
    )
  }

  if (!CAMPAIGNS_INFRA_READY) {
    if (!isDesktop) {
      return (
        <AdminScreen
          header={
            <AdminHeader
              variant="inner"
              backHref={ADMIN_MORE_HREF}
              backLabel="Voltar para Mais"
              kicker="Notificações em massa"
              title="Campanhas push"
            />
          }
        >
          <GlassCard>
            <AdminPill className="self-start">Módulo em preparação</AdminPill>
            <h2 className="text-[16px] font-extrabold">Campanhas Push em Massa em configuração</h2>
            <p className="text-[13px] font-medium leading-relaxed text-[#6B6157]">
              As campanhas de notificações push ainda não foram configuradas para esta loja. Assim que a ativação for
              concluída, você poderá criar e enviar campanhas por aqui.
            </p>
          </GlassCard>
        </AdminScreen>
      )
    }
    return (
      <DesktopPage>
        <DesktopPageHeader
          kicker="Marketing & Engajamento"
          title="Campanhas Push em Massa"
          subtitle="Envie notificações imediatas ou agendadas para todos os celulares dos seus clientes"
        />
        <DesktopCard className="max-w-[775px] flex-row items-start gap-4">
          <DesktopIconChip icon={Megaphone} size={44} />
          <div className="flex min-w-0 flex-col gap-2">
            <DesktopPill className="self-start">Módulo em preparação</DesktopPill>
            <h2 className="text-[20px] font-extrabold text-[#1F1B16]">Campanhas Push em Massa em configuração</h2>
            <p className="text-[13px] font-medium leading-relaxed text-[#6B6157]">
              As campanhas de notificações push ainda não foram configuradas para esta loja. Assim que a ativação for
              concluída, você poderá criar e enviar campanhas por aqui.
            </p>
          </div>
        </DesktopCard>
      </DesktopPage>
    )
  }

  const scheduledCampaigns = campaigns.filter((c) =>
    ["scheduled", "processing", "draft"].includes(c.status)
  )
  const historyCampaigns = campaigns.filter((c) =>
    ["completed", "failed", "cancelled"].includes(c.status)
  )

  const phoneMockup = (
    <div className="rounded-[36px] p-3.5 bg-stone-900 shadow-2xl border-4 border-stone-800 text-white relative">
      {/* Dynamic Island / Notch */}
      <div className="h-4 w-24 bg-black rounded-full mx-auto mb-4" />

      {/* Relógio do Celular */}
      <div className="text-center mb-4">
        <p className="text-3xl font-light tracking-tight">
          {new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
        </p>
        <p className="text-[10px] text-stone-400 capitalize">
          {new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "short" })}
        </p>
      </div>

      {/* Push Notification Card */}
      <div className="bg-white/95 backdrop-blur-md text-stone-900 rounded-2xl p-3 shadow-lg border border-white/20 space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <div className="h-5 w-5 rounded-md bg-[#E3A008] flex items-center justify-center text-[10px] font-black text-[#1F1B16]">
              🥔
            </div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-stone-700">
              Batata Top
            </span>
          </div>
          <span className="text-[9px] text-stone-400">agora</span>
        </div>

        <div>
          <p className="text-xs font-bold text-stone-900 leading-snug">
            {title || "🔥 Sextou com Batata Top!"}
          </p>
          <p className="text-[11px] text-stone-600 mt-0.5 leading-relaxed line-clamp-3">
            {body || "Sua batata recheada favorita quentinha saindo do forno. Peça com desconto exclusivo!"}
          </p>
        </div>

        {imageUrl && (
          <div className="h-24 w-full rounded-xl overflow-hidden mt-1 border border-stone-200">
            <img
              src={imageUrl}
              alt="Banner Preview"
              className="h-full w-full object-cover"
            />
          </div>
        )}

        {hasCoupon && selectedCouponCode && (
          <div className="bg-amber-50 rounded-lg p-1.5 border border-amber-200 flex items-center justify-between mt-1">
            <span className="text-[10px] font-bold text-[#C1440E]">
              Cupom: {selectedCouponCode}
            </span>
            <span className="text-[9px] bg-[#E3A008] text-[#1F1B16] font-bold px-1.5 py-0.5 rounded">
              COPIAR
            </span>
          </div>
        )}
      </div>

      <p className="text-[9px] text-stone-500 text-center mt-6">
        Toque para abrir no aplicativo Batata Top
      </p>
    </div>
  )

  /* ---------------------------- Tela (< 1024px) ---------------------------- */

  const openNewCampaign = () => {
    setSheetTab("form")
    setModalOpen(true)
  }

  const statusPill = (status: Campaign["status"]) => {
    if (status === "completed") return <AdminPill tone="green">Enviada com sucesso</AdminPill>
    if (status === "cancelled") return <AdminPill tone="neutral">Cancelada</AdminPill>
    if (status === "failed") return <AdminPill tone="red">Falha</AdminPill>
    if (status === "processing") return <AdminPill tone="blue">Disparando...</AdminPill>
    return <AdminPill tone="blue">Agendada</AdminPill>
  }

  const desktopStatusPill = (status: Campaign["status"]) => {
    if (status === "completed") return <DesktopPill tone="green">Enviada com sucesso</DesktopPill>
    if (status === "cancelled") return <DesktopPill tone="neutral">Cancelada</DesktopPill>
    if (status === "failed") return <DesktopPill tone="red">Falha</DesktopPill>
    if (status === "processing") return <DesktopPill tone="blue">Disparando...</DesktopPill>
    return <DesktopPill tone="amberText">Agendada</DesktopPill>
  }

  const renderMobileCampaign = (camp: Campaign, history: boolean) => (
    <GlassCard key={camp.id}>
      <div className="flex flex-wrap items-center gap-1.5">
        {statusPill(camp.status)}
        {camp.badge_label && <AdminPill>{camp.badge_label}</AdminPill>}
        <span className="ml-auto text-[11px] font-semibold text-[#6B6157]">
          {history ? "Enviada em " : "Programada para "}
          {new Date((history && camp.sent_at) || camp.scheduled_for).toLocaleString("pt-BR")}
        </span>
      </div>
      <h3 className="text-[16px] font-extrabold">{camp.title}</h3>
      <p className="text-[13px] font-medium text-[#6B6157]">{camp.body}</p>
      {camp.coupons && <AdminPill tone="amberText" className="self-start">Cupom: {camp.coupons.code}</AdminPill>}
      {history && camp.total_recipients > 0 && (
        <p className="text-[12px] font-medium text-[#6B6157]">Destinatários: {camp.total_recipients}</p>
      )}
      {!history && (
        <>
          <AdminButton onClick={() => handleTriggerNow(camp.id)} disabled={actionLoadingId === camp.id}>
            <Send className="h-4 w-4" />
            {actionLoadingId === camp.id ? "Enviando..." : "Disparar agora"}
          </AdminButton>
          <AdminButton
            variant="ghost"
            onClick={() => handleCancelCampaign(camp.id)}
            disabled={actionLoadingId === camp.id}
          >
            Cancelar
          </AdminButton>
        </>
      )}
      <AdminButton variant="danger" onClick={() => handleDeleteCampaign(camp.id)} disabled={actionLoadingId === camp.id}>
        <Trash2 className="h-4 w-4" /> Excluir
      </AdminButton>
    </GlassCard>
  )

  const visibleCampaigns = activeTab === "scheduled" ? scheduledCampaigns : historyCampaigns
  const nextCampaign = scheduledCampaigns[0]

  const mobileScreen = (
    <AdminScreen
      header={
        <AdminHeader
          variant="inner"
          backHref={ADMIN_MORE_HREF}
          backLabel="Voltar para Mais"
          kicker="Notificações em massa"
          title="Campanhas push"
          action={
            <>
              <AdminHeaderAction
                icon={RefreshCw}
                label="Atualizar"
                onClick={() => {
                  if (refreshing) return
                  setRefreshing(true)
                  loadData()
                }}
                className={refreshing ? "[&>svg]:animate-spin" : undefined}
              />
              <AdminHeaderAction icon={Plus} label="Nova campanha" primary onClick={openNewCampaign} />
            </>
          }
        />
      }
    >
      <div className="grid grid-cols-3 gap-2.5">
        <AdminStatCard compact label="Aparelhos ativos" value={tokenCount} />
        <AdminStatCard compact label="Disparos feitos" value={historyCampaigns.length} />
        <AdminStatCard compact label="Agendadas" value={scheduledCampaigns.length} tone="amberText" />
      </div>
      <AdminChips
        ariaLabel="Filtrar campanhas"
        value={activeTab}
        onChange={setActiveTab}
        options={[
          { value: "scheduled", label: `Agendadas (${scheduledCampaigns.length})` },
          { value: "history", label: `Histórico (${historyCampaigns.length})` },
        ]}
      />
      {loadError && (
        <AdminErrorBanner
          title="Não foi possível carregar as campanhas"
          description="Verifique sua conexão."
          onRetry={loadData}
        />
      )}
      {loading && campaigns.length === 0 ? (
        <AdminSkeleton className="h-[200px] rounded-[22px]" />
      ) : visibleCampaigns.length === 0 ? (
        !loadError && (
          <GlassCard>
            <AdminEmptyState
              icon={Megaphone}
              title={activeTab === "scheduled" ? "Nenhuma campanha agendada" : "Nenhum envio registrado ainda"}
              description={
                activeTab === "scheduled"
                  ? "Crie um disparo para o fim de semana, feriado ou uma promoção relâmpago com cupom."
                  : "Assim que uma campanha for concluída, ela aparecerá aqui com métricas de entrega."
              }
              action={<AdminButton onClick={openNewCampaign}>Nova campanha</AdminButton>}
            />
          </GlassCard>
        )
      ) : (
        visibleCampaigns.map((camp) => renderMobileCampaign(camp, activeTab === "history"))
      )}

      {nextCampaign && (
        <>
          <AdminSectionTitle title="Prévia no celular" />
          <GlassCard>
            <div className="flex items-center gap-3">
              <AdminIconChip icon={Bell} size={44} />
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-[#9C9188]">Batata Top · agora</p>
                <p className="text-[13px] font-extrabold">{nextCampaign.title}</p>
              </div>
            </div>
          </GlassCard>
        </>
      )}

      <AdminSectionTitle title="Templates rápidos" />
      <div className="flex flex-wrap gap-1.5">
        {CAMPAIGN_TEMPLATES.map((tpl) => (
          <button
            key={tpl.id}
            type="button"
            onClick={() => {
              handleApplyTemplate(tpl)
              openNewCampaign()
            }}
            className={`min-h-9 rounded-full border border-white/95 bg-white/80 px-3.5 text-[12px] font-bold text-[#6B6157] ${adminFocus}`}
          >
            {tpl.name}
          </button>
        ))}
      </div>
    </AdminScreen>
  )

  return (
    <>
      {!isDesktop ? (
        mobileScreen
      ) : (
    <DesktopPage>
      {/* 1. CABEÇALHO */}
      <DesktopPageHeader
        kicker="Marketing & Engajamento"
        title="Campanhas Push em Massa"
        subtitle="Envie notificações imediatas ou agendadas para todos os celulares dos seus clientes"
        actions={
          <>
            <DesktopButton
              variant="ghost"
              onClick={() => {
                setRefreshing(true)
                loadData()
              }}
              disabled={refreshing}
            >
              <RefreshCw
                aria-hidden
                className={cn("h-4 w-4 text-[#A16207]", refreshing && "animate-spin motion-reduce:animate-none")}
              />
              {refreshing ? "Atualizando..." : "Atualizar"}
            </DesktopButton>
            <DesktopButton onClick={openNewCampaign}>
              <Plus aria-hidden className="h-4 w-4" /> Nova campanha
            </DesktopButton>
          </>
        }
      />

      {/* 2. STATS RÁPIDAS */}
      <div className="grid grid-cols-3 gap-5">
        <DesktopStatCard
          label="Dispositivos ativos"
          value={tokenCount}
          detail="Celulares prontos para receber"
          icon={Smartphone}
          iconTone="red"
        />
        <DesktopStatCard
          label="Agendadas"
          value={scheduledCampaigns.length}
          detail="Aguardando disparo automático"
          icon={Clock}
          iconTone="amber"
          valueTone="red"
        />
        <DesktopStatCard
          label="Histórico"
          value={historyCampaigns.length}
          detail="Campanhas enviadas com sucesso"
          icon={CheckCircle2}
          iconTone="green"
          valueTone="green"
        />
      </div>

      {isOffline && (
        <DesktopNotice
          tone="offline"
          title="Você está sem internet"
          description="As campanhas podem estar desatualizadas e nenhum disparo sai até a conexão voltar."
        />
      )}
      {loadError && (
        <DesktopNotice
          tone="error"
          title="Não foi possível carregar as campanhas"
          description="Verifique sua conexão."
          onRetry={loadData}
        />
      )}

      {/* 3. FILTRO, LISTA E COLUNA LATERAL (8 + 4) */}
      <div className="grid grid-cols-12 gap-5">
        <section className="col-span-12 flex min-w-0 flex-col gap-3 xl:col-span-8" aria-label="Campanhas">
          <DesktopChips
            ariaLabel="Filtrar campanhas"
            value={activeTab}
            onChange={setActiveTab}
            options={[
              { value: "scheduled", label: "Agendadas & Fila", count: scheduledCampaigns.length },
              { value: "history", label: "Histórico de Disparos", count: historyCampaigns.length },
            ]}
          />

          {loading && campaigns.length === 0 ? (
            <div role="status" aria-busy="true" aria-label="Carregando campanhas" className="flex flex-col gap-3">
              {[0, 1, 2].map((i) => (
                <AdminSkeleton key={i} className="h-[148px] rounded-[22px]" />
              ))}
            </div>
          ) : visibleCampaigns.length === 0 ? (
            !loadError && (
              <DesktopEmptyState
                icon={activeTab === "scheduled" ? Megaphone : CheckCircle2}
                title={activeTab === "scheduled" ? "Nenhuma campanha agendada" : "Nenhum envio registrado ainda"}
                description={
                  activeTab === "scheduled"
                    ? "Crie um disparo para o fim de semana, feriado ou lance uma promoção relâmpago com cupom."
                    : "Assim que uma campanha for concluída, ela aparecerá aqui com métricas de entrega."
                }
                action={
                  activeTab === "scheduled" ? (
                    <DesktopButton onClick={openNewCampaign}>
                      <Plus aria-hidden className="h-4 w-4" /> Criar primeira campanha
                    </DesktopButton>
                  ) : undefined
                }
              />
            )
          ) : (
            visibleCampaigns.map((camp) => {
              const history = activeTab === "history"
              const busy = actionLoadingId === camp.id
              return (
                <DesktopCard key={camp.id} className="flex-row items-start gap-4">
                  <DesktopIconChip icon={Bell} size={44} tone={history ? "neutral" : "amber"} />
                  <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {desktopStatusPill(camp.status)}
                      {!history && camp.badge_label && <DesktopPill tone="red">{camp.badge_label}</DesktopPill>}
                      {camp.coupons && (
                        <DesktopPill tone="purple">
                          <Gift aria-hidden className="h-3 w-3" /> Cupom {camp.coupons.code}
                        </DesktopPill>
                      )}
                    </div>
                    <h3 className="text-[16px] font-extrabold text-[#1F1B16]">{camp.title}</h3>
                    <p className={cn("text-[13px] font-medium text-[#6B6157]", history ? "line-clamp-1" : "line-clamp-2")}>
                      {camp.body}
                    </p>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5 text-[12px] font-medium text-[#9C9188]">
                      <span className="flex items-center gap-1.5">
                        <Calendar aria-hidden className="h-3.5 w-3.5" />
                        {history ? "Enviada em: " : "Programada para: "}
                        <strong className="font-bold text-[#6B6157]">
                          {new Date((history && camp.sent_at) || camp.scheduled_for).toLocaleString("pt-BR")}
                        </strong>
                      </span>
                      {history && camp.total_recipients > 0 && (
                        <span className="flex items-center gap-1.5">
                          <Users aria-hidden className="h-3.5 w-3.5" />
                          Destinatários: <strong className="font-bold text-[#6B6157]">{camp.total_recipients}</strong>
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2 self-center">
                    {!history && (
                      <>
                        <DesktopButton onClick={() => handleTriggerNow(camp.id)} disabled={busy}>
                          <Send aria-hidden className="h-4 w-4" />
                          {busy ? "Enviando..." : "Disparar agora"}
                        </DesktopButton>
                        <DesktopButton
                          variant="ghost"
                          className="min-w-0"
                          onClick={() => handleCancelCampaign(camp.id)}
                          disabled={busy}
                        >
                          Cancelar
                        </DesktopButton>
                      </>
                    )}
                    <DesktopButton
                      variant="danger"
                      icon
                      aria-label={`Excluir campanha ${camp.title}`}
                      title="Excluir campanha"
                      onClick={() => handleDeleteCampaign(camp.id)}
                      disabled={busy}
                    >
                      <Trash2 aria-hidden className="h-4 w-4" />
                    </DesktopButton>
                  </div>
                </DesktopCard>
              )
            })
          )}
        </section>

        <aside className="col-span-12 flex min-w-0 flex-col gap-5 xl:col-span-4">
          {nextCampaign && (
            <DesktopCard>
              <DesktopCardTitle title="Prévia no celular" subtitle="Próximo disparo da fila" />
              <div className="flex items-center gap-3 rounded-[18px] border border-[#ECE7E0] bg-white/80 p-3.5">
                <DesktopIconChip icon={Bell} size={44} />
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-[#9C9188]">Batata Top · agora</p>
                  <p className="truncate text-[13px] font-extrabold text-[#1F1B16]">{nextCampaign.title}</p>
                  <p className="line-clamp-2 text-[12px] font-medium text-[#6B6157]">{nextCampaign.body}</p>
                </div>
              </div>
            </DesktopCard>
          )}

          <DesktopCard>
            <DesktopCardTitle
              title="Templates rápidos"
              subtitle="Abre uma nova campanha já preenchida"
              aside={<Sparkles aria-hidden className="h-5 w-5 text-[#E3A008]" />}
            />
            <div className="flex flex-col gap-2">
              {CAMPAIGN_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => {
                    handleApplyTemplate(tpl)
                    openNewCampaign()
                  }}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-[16px] border border-[#ECE7E0] bg-white/80 p-3 text-left transition-colors hover:border-[#E3A008]/60 hover:bg-white",
                    desktopFocus,
                  )}
                >
                  <DesktopIconChip icon={tpl.icon} size={32} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-extrabold text-[#1F1B16]">{tpl.name}</span>
                    <span className="block truncate text-[11px] font-medium text-[#6B6157]">{tpl.description}</span>
                  </span>
                </button>
              ))}
            </div>
          </DesktopCard>
        </aside>
      </div>
    </DesktopPage>
      )}

      {/* 4. DIALOG: CRIAR NOVA CAMPANHA PUSH COM PREVIEW DE CELULAR */}
      <AdminSheet
        open={modalOpen}
        onOpenChange={setModalOpen}
        preventOutsideClose
        title="Nova campanha push"
        subtitle={`Alcance ${tokenCount} celulares`}
        footer={
          <>
            <AdminSheetButton variant="ghost" onClick={() => setModalOpen(false)}>
              Cancelar
            </AdminSheetButton>
            <AdminSheetButton type="submit" form="campaign-mobile-form" disabled={submitting}>
              {submitting ? "Processando..." : sendImmediately ? "Disparar agora" : "Agendar"}
            </AdminSheetButton>
          </>
        }
        desktop={
          <DesktopModalContent
            preventOutsideClose
            title="Nova campanha de marketing"
            subtitle={`Alcance ${tokenCount} celulares com cupons e gatilhos de compra`}
            footer={
              <>
                <DesktopModalButton variant="ghost" onClick={() => setModalOpen(false)}>
                  Cancelar
                </DesktopModalButton>
                <DesktopModalButton type="submit" form="campaign-desktop-form" disabled={submitting}>
                  <Send aria-hidden className="h-4 w-4" />
                  {submitting ? "Processando..." : sendImmediately ? "Disparar notificações agora" : "Agendar campanha"}
                </DesktopModalButton>
              </>
            }
          >
            <div className="grid grid-cols-12 gap-6">
              {/* Lado esquerdo: formulário e templates (7 colunas) */}
              <form
                id="campaign-desktop-form"
                onSubmit={handleSaveCampaign}
                className="col-span-7 flex min-w-0 flex-col gap-4"
              >
                <DesktopPill tone="amberText" className="self-start">
                  <Megaphone aria-hidden className="h-3 w-3" /> Notificação push
                </DesktopPill>

                {/* Presets temáticos */}
                <div className="flex flex-col gap-2">
                  <DesktopModalSectionLabel>Templates rápidos de alto impacto</DesktopModalSectionLabel>
                  <div className="grid grid-cols-2 gap-2">
                    {CAMPAIGN_TEMPLATES.map((tpl) => (
                      <button
                        key={tpl.id}
                        type="button"
                        aria-pressed={title === tpl.title}
                        onClick={() => handleApplyTemplate(tpl)}
                        className={cn(
                          "flex min-w-0 flex-col gap-0.5 rounded-[14px] border p-3 text-left transition-colors",
                          title === tpl.title
                            ? "border-[#E3A008] bg-[#E3A008]/[0.10]"
                            : "border-[#ECE7E0] bg-white/80 hover:border-[#E3A008]/60 hover:bg-white",
                          desktopFocus,
                        )}
                      >
                        <span className="flex items-center gap-1.5 text-[12px] font-extrabold text-[#1F1B16]">
                          <tpl.icon aria-hidden className="h-3.5 w-3.5 text-[#A16207]" />
                          {tpl.name}
                        </span>
                        <span className="line-clamp-1 text-[11px] font-medium text-[#6B6157]">{tpl.description}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Título e mensagem */}
                <AdminField label="Título da notificação *" htmlFor="cd-title">
                  <input
                    id="cd-title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Ex: 🔥 Sextou com Batata Recheada quentinha!"
                    required
                    className={adminInputClass}
                  />
                </AdminField>
                <AdminField label="Mensagem de texto *" htmlFor="cd-body">
                  <textarea
                    id="cd-body"
                    rows={3}
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    placeholder="Ex: Peça agora sua batata favorita com queijo derretido e ganhe R$ 10 de desconto com o cupom SEXTATOP!"
                    required
                    className={adminInputClass}
                  />
                </AdminField>
                <div className="grid grid-cols-2 gap-3">
                  <AdminField label="Tag / badge (opcional)" htmlFor="cd-badge">
                    <input
                      id="cd-badge"
                      value={badgeLabel}
                      onChange={(e) => setBadgeLabel(e.target.value)}
                      placeholder="Ex: SEXTATOP"
                      className={adminInputClass}
                    />
                  </AdminField>
                  <AdminField label="URL da foto / banner" htmlFor="cd-banner">
                    <input
                      id="cd-banner"
                      value={imageUrl}
                      onChange={(e) => setImageUrl(e.target.value)}
                      placeholder="https://..."
                      className={adminInputClass}
                    />
                  </AdminField>
                </div>

                {/* Cupom integrado */}
                <DesktopSwitchRow
                  tone="amber"
                  label="Vincular cupom de desconto"
                  hint="O cliente recebe o código junto da notificação"
                  checked={hasCoupon}
                  onCheckedChange={setHasCoupon}
                />
                {hasCoupon && (
                  <div className="grid grid-cols-[1fr_160px] gap-3">
                    <AdminField label="Selecione um cupom ativo" htmlFor="cd-coupon">
                      <select
                        id="cd-coupon"
                        value={selectedCouponCode}
                        onChange={(e) => setSelectedCouponCode(e.target.value)}
                        className={adminInputClass}
                      >
                        <option value="">Nenhum / Código Personalizado</option>
                        {availableCoupons.map((c) => (
                          <option key={c.id} value={c.code}>
                            {c.code} — {c.discount_type === "fixed" ? `R$ ${c.discount_value}` : `${c.discount_value}%`} OFF
                          </option>
                        ))}
                      </select>
                    </AdminField>
                    <AdminField label="Ou digite o código" htmlFor="cd-code">
                      <input
                        id="cd-code"
                        value={selectedCouponCode}
                        onChange={(e) => setSelectedCouponCode(e.target.value.toUpperCase())}
                        placeholder="CÓDIGO"
                        className={`${adminInputClass} font-extrabold uppercase text-[#C1440E]`}
                      />
                    </AdminField>
                  </div>
                )}

                {/* Agendamento ou envio imediato */}
                <DesktopSwitchRow
                  label="Enviar imediatamente"
                  hint="Dispara assim que clicar em confirmar"
                  checked={sendImmediately}
                  onCheckedChange={setSendImmediately}
                />
                {!sendImmediately && (
                  <AdminField label="Data e hora do agendamento" htmlFor="cd-sched">
                    <input
                      id="cd-sched"
                      type="datetime-local"
                      value={scheduledDateTime}
                      onChange={(e) => setScheduledDateTime(e.target.value)}
                      className={adminInputClass}
                    />
                  </AdminField>
                )}
              </form>

              {/* Lado direito: prévia no celular (5 colunas) */}
              <div className="col-span-5 flex min-w-0 flex-col items-center gap-3 self-start rounded-[22px] bg-[#1F1B16]/[0.04] p-5">
                <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.04em] text-[#6B6157]">
                  <Eye aria-hidden className="h-3.5 w-3.5 text-[#A16207]" />
                  Preview na tela de bloqueio
                </p>
                <div className="w-full max-w-[280px]">{phoneMockup}</div>
              </div>
            </div>
          </DesktopModalContent>
        }
      >
        <AdminSegmented
          className="shrink-0"
          ariaLabel="Visualização"
          value={sheetTab}
          onChange={setSheetTab}
          options={[
            { value: "form", label: "Configurar" },
            { value: "preview", label: "Prévia no celular" },
          ]}
        />
        {sheetTab === "preview" && <div className="mx-auto w-full max-w-[280px]">{phoneMockup}</div>}
        {/* O formulário continua montado na prévia para o botão do rodapé funcionar */}
        <form
          id="campaign-mobile-form"
          onSubmit={handleSaveCampaign}
          onInvalidCapture={() => setSheetTab("form")}
          className={sheetTab === "form" ? "flex flex-col gap-3" : "hidden"}
        >
          <div role="group" aria-label="Templates rápidos" className="flex flex-wrap gap-1.5">
            {CAMPAIGN_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                aria-pressed={title === tpl.title}
                onClick={() => handleApplyTemplate(tpl)}
                title={tpl.description}
                className={`min-h-9 rounded-full px-3.5 text-[12px] font-bold ${
                  title === tpl.title ? "bg-[#1F1B16] text-white" : "border border-[#ECE7E0] bg-white text-[#6B6157]"
                } ${adminFocus}`}
              >
                {tpl.name}
              </button>
            ))}
          </div>
          <AdminField label="Título *" htmlFor="cm-title">
            <input
              id="cm-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Sextou com Batata Recheada quentinha!"
              required
              className={adminInputClass}
            />
          </AdminField>
          <AdminField label="Mensagem *" htmlFor="cm-body">
            <textarea
              id="cm-body"
              rows={3}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Ex: Peça sua Batata Recheada e ganhe desconto com o cupom SEXTATOP!"
              required
              className={adminInputClass}
            />
          </AdminField>
          <div className="grid grid-cols-2 gap-3">
            <AdminField label="URL da foto" htmlFor="cm-image">
              <input
                id="cm-image"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="Opcional"
                className={adminInputClass}
              />
            </AdminField>
            <AdminField label="Etiqueta" htmlFor="cm-badge">
              <input
                id="cm-badge"
                value={badgeLabel}
                onChange={(e) => setBadgeLabel(e.target.value)}
                placeholder="Ex: SEXTATOP"
                className={adminInputClass}
              />
            </AdminField>
          </div>
          <AdminSwitchRow label="Vincular cupom de desconto" checked={hasCoupon} onCheckedChange={setHasCoupon} />
          {hasCoupon && (
            <AdminSheetBlock>
              <AdminField label="Cupom ativo" htmlFor="cm-coupon">
                <select
                  id="cm-coupon"
                  value={selectedCouponCode}
                  onChange={(e) => setSelectedCouponCode(e.target.value)}
                  className={adminInputClass}
                >
                  <option value="">Nenhum / Código Personalizado</option>
                  {availableCoupons.map((c) => (
                    <option key={c.id} value={c.code}>
                      {c.code} — {c.discount_type === "fixed" ? `R$ ${c.discount_value}` : `${c.discount_value}%`} OFF
                    </option>
                  ))}
                </select>
              </AdminField>
              <AdminField label="Ou digite o código" htmlFor="cm-code">
                <input
                  id="cm-code"
                  value={selectedCouponCode}
                  onChange={(e) => setSelectedCouponCode(e.target.value.toUpperCase())}
                  placeholder="CÓDIGO"
                  className={`${adminInputClass} uppercase`}
                />
              </AdminField>
            </AdminSheetBlock>
          )}
          <AdminSwitchRow
            label="Disparar imediatamente"
            hint="Dispara assim que confirmar"
            checked={sendImmediately}
            onCheckedChange={setSendImmediately}
          />
          {!sendImmediately && (
            <AdminField label="Data e hora do agendamento" htmlFor="cm-sched">
              <input
                id="cm-sched"
                type="datetime-local"
                value={scheduledDateTime}
                onChange={(e) => setScheduledDateTime(e.target.value)}
                className={adminInputClass}
              />
            </AdminField>
          )}
        </form>
      </AdminSheet>

      {!isDesktop && (
        <AdminConfirmSheet
          open={Boolean(pendingConfirm)}
          onClose={() => setPendingConfirm(null)}
          title={pendingConfirm?.title ?? ""}
          description={pendingConfirm?.description}
          cancelLabel="Voltar"
          confirmLabel={pendingConfirm?.confirmLabel || "Confirmar"}
          destructive={pendingConfirm?.destructive}
          onConfirm={() => {
            const action = pendingConfirm?.onConfirm
            setPendingConfirm(null)
            if (action) void action()
          }}
        />
      )}

      <DesktopConfirmModal
        open={isDesktop && Boolean(pendingConfirm)}
        onClose={() => setPendingConfirm(null)}
        title={pendingConfirm?.title ?? ""}
        description={pendingConfirm?.description}
        cancelLabel="Voltar"
        confirmLabel={pendingConfirm?.confirmLabel || "Confirmar"}
        destructive={pendingConfirm?.destructive}
        onConfirm={() => {
          const action = pendingConfirm?.onConfirm
          setPendingConfirm(null)
          if (action) void action()
        }}
      />
    </>
  )
}
