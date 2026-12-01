"use client"

import { appToast } from "@/lib/app-toast"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { AdminDashboardSkeleton } from "@/components/skeletons/admin-skeleton"
import { useAuth } from "@/lib/auth-context"
import { ordersManager } from "@/lib/orders-manager"
import { isAdmin as checkIsAdmin } from "@/lib/supabase/admin"
import { BusinessHours } from "@/components/business-hours"
import {
  ShoppingBag,
  Clock,
  ChefHat,
  CheckCircle2,
  DollarSign,
  TrendingUp,
  Receipt,
  Package,
  Layers,
  Ticket,
  ImageIcon,
  Star,
  Megaphone,
  ShieldCheck,
  ArrowRight,
  RefreshCw,
  Sparkles,
  Bell,
  UserCog,
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"

export default function AdminPage() {
  const { user, loading } = useAuth()
  const router = useRouter()
  const [isAdmin, setIsAdmin] = useState(false)
  const [checking, setChecking] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [stats, setStats] = useState({
    totalOrders: 0,
    pendingOrders: 0,
    preparingOrders: 0,
    completedOrders: 0,
    totalSales: 0,
  })

  useEffect(() => {
    if (loading) return

    if (!user) {
      router.push("/login")
      return
    }

    checkIsAdmin(user.id).then((allowed) => {
      setChecking(false)
      if (allowed) {
        setIsAdmin(true)
        loadStats()
      } else {
        appToast.error("Acesso negado", "Você não tem permissão para acessar esta página.")
        router.push("/")
      }
    })
  }, [user, loading, router])

  const loadStats = async () => {
    try {
      const todayStats = await ordersManager.getTodayStats()
      setStats(todayStats)
    } catch (err) {
      console.error("Erro ao carregar estatísticas do dia:", err)
    }
  }

  const handleManualRefresh = async () => {
    setRefreshing(true)
    await loadStats()
    setRefreshing(false)
  }

  if (loading || checking || !isAdmin) {
    return <AdminDashboardSkeleton />
  }

  const averageTicket =
    stats.completedOrders > 0
      ? stats.totalSales / stats.completedOrders
      : stats.totalOrders > 0
      ? stats.totalSales / stats.totalOrders
      : 0

  const operationalModules = [
    {
      title: "Gestor de Pedidos",
      description: "Monitore a fila em tempo real, despache entregas e imprima comandas.",
      href: "/admin/pedidos",
      icon: ShoppingBag,
      badgeText:
        stats.pendingOrders > 0
          ? `${stats.pendingOrders} pendente(s)`
          : "Fila em dia",
      badgeVariant: stats.pendingOrders > 0 ? "warning" : "success",
      colorClass: "from-amber-500 to-amber-600 text-amber-600",
      btnText: "Acessar Pedidos",
    },
    {
      title: "Cardápio & Produtos",
      description: "Gerencie itens, categorias, adicionais, fotos e disponibilidade.",
      href: "/admin/produtos",
      icon: Package,
      badgeText: "Catálogo Online",
      badgeVariant: "neutral",
      colorClass: "from-stone-700 to-stone-800 text-stone-700",
      btnText: "Editar Cardápio",
    },
    {
      title: "Categorias & Vitrine",
      description: "Organize categorias, ordem de exibição, seções em destaque e vitrine do cardápio.",
      href: "/admin/categorias",
      icon: Layers,
      badgeText: "Vitrine",
      badgeVariant: "neutral",
      colorClass: "from-amber-600 to-orange-700 text-amber-700",
      btnText: "Gerenciar Categorias",
    },
    {
      title: "Campanhas Push",
      description: "Dispare notificações em massa para os celulares com cupom e templates temáticos.",
      href: "/admin/campanhas",
      icon: Bell,
      badgeText: "Marketing",
      badgeVariant: "neutral",
      colorClass: "from-amber-600 to-rose-600 text-amber-600",
      btnText: "Gerenciar Push",
    },
    {
      title: "Cupons de Desconto",
      description: "Crie campanhas promocionais, cupons de frete grátis ou porcentagem.",
      href: "/admin/cupons",
      icon: Ticket,
      badgeText: "Campanhas",
      badgeVariant: "neutral",
      colorClass: "from-purple-600 to-indigo-600 text-purple-600",
      btnText: "Gerenciar Cupons",
    },
    {
      title: "Fluxo de Caixa",
      description: "Relatório de faturamento detalhado, formas de pagamento e fechamento.",
      href: "/admin/caixa",
      icon: DollarSign,
      badgeText: `R$ ${stats.totalSales.toFixed(2).replace(".", ",")}`,
      badgeVariant: "success",
      colorClass: "from-emerald-600 to-teal-700 text-emerald-600",
      btnText: "Acessar Financeiro",
    },
    {
      title: "Banco de Imagens",
      description: "Armazene e faça upload de fotos em alta qualidade diretamente para a CDN.",
      href: "/admin/imagens",
      icon: ImageIcon,
      badgeText: "Cloud Storage",
      badgeVariant: "neutral",
      colorClass: "from-blue-600 to-cyan-600 text-blue-600",
      btnText: "Gerenciar Fotos",
    },
    {
      title: "Banner & Promoções",
      description: "Configure o banner principal, combos relâmpago e promoções sazonais.",
      href: "/admin/promocoes",
      icon: Megaphone,
      badgeText: "Destaques",
      badgeVariant: "neutral",
      colorClass: "from-orange-500 to-rose-600 text-orange-600",
      btnText: "Ajustar Promoções",
    },
    {
      title: "Avaliações & Feedbacks",
      description: "Acompanhe notas, elogios e comentários enviados pelos seus clientes.",
      href: "/admin/feedbacks",
      icon: Star,
      badgeText: "Satisfação",
      badgeVariant: "neutral",
      colorClass: "from-amber-400 to-yellow-500 text-amber-500",
      btnText: "Ver Avaliações",
    },
    {
      title: "Administradores",
      description: "Controle de permissões, convite de novos operadores e segurança da conta.",
      href: "/admin/administradores",
      icon: ShieldCheck,
      badgeText: "Segurança",
      badgeVariant: "neutral",
      colorClass: "from-zinc-700 to-stone-900 text-zinc-700",
      btnText: "Gerenciar Acessos",
    },
  ]

  const brl = (v: number) => `R$ ${v.toFixed(2).replace(".", ",")}`
  const mobileShortcuts = [
    { label: "Cardápio", href: "/admin/produtos", icon: Package },
    { label: "Caixa", href: "/admin/caixa", icon: DollarSign },
    { label: "Cupons", href: "/admin/cupons", icon: Ticket },
    { label: "Campanhas", href: "/admin/campanhas", icon: Bell },
    { label: "Fotos", href: "/admin/imagens", icon: ImageIcon },
    { label: "Promoções", href: "/admin/promocoes", icon: Megaphone },
    { label: "Avaliações", href: "/admin/feedbacks", icon: Star },
    { label: "Equipe", href: "/admin/administradores", icon: UserCog },
  ]
  const mobileMetrics = [
    { label: "Pedidos Hoje", value: String(stats.totalOrders), color: "text-[#1F1B16]" },
    { label: "Pendentes", value: String(stats.pendingOrders), color: "text-[#C1440E]" },
    { label: "Na Cozinha", value: String(stats.preparingOrders), color: "text-blue-700" },
    { label: "Faturamento", value: brl(stats.totalSales), color: "text-emerald-700" },
  ]

  return (
    <>
    {/* LAYOUT MOBILE (< lg), igual ao painel do app */}
    <div className="lg:hidden p-3 space-y-3">
      <Link
        href="/admin/pedidos"
        className="flex items-center justify-between gap-3 rounded-2xl bg-[#E3A008] px-4 py-3.5 text-[#1F1B16] active:opacity-90"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-10 w-10 shrink-0 rounded-xl bg-[#1F1B16]/10 flex items-center justify-center">
            <ShoppingBag className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-base font-black leading-tight">Gestor de Pedidos</p>
            <p className="text-xs font-semibold text-[#1F1B16]/70 truncate">
              {stats.preparingOrders} na cozinha • {stats.totalOrders} hoje
            </p>
          </div>
        </div>
        <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-[#1F1B16] px-3 py-1.5 text-xs font-bold text-white">
          Abrir <ArrowRight className="h-3.5 w-3.5" />
        </span>
      </Link>

      <div className="grid grid-cols-4 gap-y-3 rounded-2xl border border-stone-200 bg-white p-3">
        {mobileShortcuts.map((item) => {
          const Icon = item.icon
          return (
            <Link key={item.href} href={item.href} className="flex flex-col items-center gap-1.5 active:opacity-70">
              <span className="h-12 w-12 rounded-xl bg-amber-50 border border-amber-200/60 flex items-center justify-center text-[#C1440E]">
                <Icon className="h-5 w-5" />
              </span>
              <span className="text-[11px] font-semibold text-stone-700 truncate max-w-full">{item.label}</span>
            </Link>
          )
        })}
      </div>

      <div className="rounded-2xl border border-stone-200 bg-white overflow-hidden">
        <div className="flex items-center gap-2 border-b border-stone-200 bg-stone-50/80 px-3 py-2.5">
          <div className="h-3 w-3 rounded-full bg-[#E3A008]" />
          <h2 className="text-sm font-bold text-stone-900">Horário &amp; Funcionamento</h2>
        </div>
        <div className="p-3">
          <BusinessHours showToggle={true} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {mobileMetrics.map((m) => (
          <div key={m.label} className="rounded-2xl border border-stone-200 bg-white p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-stone-500">{m.label}</p>
            <p className={`mt-0.5 text-xl font-black tabular-nums ${m.color}`}>{m.value}</p>
          </div>
        ))}
      </div>
    </div>

    {/* LAYOUT DESKTOP (>= lg), inalterado */}
    <div className="hidden lg:block">
    <div className="p-3 md:p-8 space-y-4 md:space-y-8 max-w-7xl mx-auto">
      {/* CABEÇALHO DO DASHBOARD */}
      <div className="flex flex-row items-center justify-between gap-2 lg:gap-4 pb-2 border-b border-stone-200">
        <div>
          <div className="hidden lg:flex items-center gap-2 mb-1">
            <span className="text-xs font-bold uppercase tracking-wider text-[#C1440E] bg-amber-100/70 px-2.5 py-0.5 rounded-full border border-amber-200">
              Operação de Hoje
            </span>
          </div>
          <h1 className="text-lg md:text-3xl font-black leading-tight text-stone-900 tracking-tight">
            Painel do Parceiro Batata Top
          </h1>
          <p className="hidden lg:block text-sm text-stone-500">
            Resumo consolidado de vendas, pedidos e atalhos operacionais
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleManualRefresh}
            disabled={refreshing}
            className="h-10 w-10 p-0 lg:w-auto lg:px-3 rounded-lg lg:rounded-xl border-stone-300 font-semibold text-stone-700 hover:bg-stone-50 flex items-center justify-center gap-2 shadow-none lg:shadow-sm"
          >
            <RefreshCw
              className={`h-4 w-4 text-[#E3A008] ${
                refreshing ? "animate-spin" : ""
              }`}
            />
            <span className="sr-only lg:not-sr-only">{refreshing ? "Atualizando..." : "Atualizar Dados"}</span>
          </Button>

          <Link href="/admin/pedidos">
            <Button className="h-10 px-3 lg:px-4 rounded-lg lg:rounded-xl bg-[#E3A008] hover:bg-[#C98B07] text-[#1F1B16] font-bold flex items-center gap-2 shadow-none lg:shadow-sm shadow-amber-900/10">
              <ShoppingBag className="h-4 w-4" />
              <span className="lg:hidden">Pedidos</span>
              <span className="hidden lg:inline">Gestor de Pedidos</span>
            </Button>
          </Link>
        </div>
      </div>

      {/* 1. CARDS DE MÉTRICAS MODERNOS (iFood Partner Style) */}
      <section>
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-2 lg:gap-4">
          {/* Card 1: Vendas Hoje */}
          <Card className="border border-stone-200 bg-white rounded-xl lg:rounded-2xl py-0 lg:py-6 shadow-none lg:shadow-sm hover:shadow-md transition-shadow">
            <CardContent className="p-3 lg:p-5">
              <div className="hidden lg:flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                  Faturamento
                </span>
                <div className="h-9 w-9 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-700">
                  <DollarSign className="h-5 w-5" />
                </div>
              </div>
              <p className="text-[11px] lg:text-xs font-semibold text-stone-500 uppercase tracking-wide">
                Total Hoje
              </p>
              <p className="text-lg lg:text-2xl font-black text-stone-900 mt-0.5 lg:mt-1 tabular-nums">
                R$ {stats.totalSales.toFixed(2).replace(".", ",")}
              </p>
              <p className="text-[11px] text-stone-500 mt-0.5 lg:mt-1 truncate lg:overflow-visible lg:whitespace-normal flex items-center gap-1">
                <TrendingUp className="h-3 w-3 text-emerald-600" />
                <span>{stats.completedOrders} pedido(s) concluído(s)</span>
              </p>
            </CardContent>
          </Card>

          {/* Card 2: Pedidos Pendentes */}
          <Card className="border border-stone-200 bg-white rounded-xl lg:rounded-2xl py-0 lg:py-6 shadow-none lg:shadow-sm hover:shadow-md transition-shadow">
            <CardContent className="p-3 lg:p-5">
              <div className="hidden lg:flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                  Ação Imediata
                </span>
                <div className="h-9 w-9 rounded-xl bg-amber-100 flex items-center justify-center text-amber-700">
                  <Clock className="h-5 w-5" />
                </div>
              </div>
              <p className="text-[11px] lg:text-xs font-semibold text-stone-500 uppercase tracking-wide">
                Pendentes
              </p>
              <p className="text-lg lg:text-2xl font-black text-[#C1440E] mt-0.5 lg:mt-1 tabular-nums">
                {stats.pendingOrders}
              </p>
              <p className="text-[11px] text-stone-500 mt-0.5 lg:mt-1 truncate lg:overflow-visible lg:whitespace-normal">
                Aguardando confirmação
              </p>
            </CardContent>
          </Card>

          {/* Card 3: Em Preparo */}
          <Card className="border border-stone-200 bg-white rounded-xl lg:rounded-2xl py-0 lg:py-6 shadow-none lg:shadow-sm hover:shadow-md transition-shadow">
            <CardContent className="p-3 lg:p-5">
              <div className="hidden lg:flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-blue-800 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200">
                  Na Cozinha
                </span>
                <div className="h-9 w-9 rounded-xl bg-blue-100 flex items-center justify-center text-blue-700">
                  <ChefHat className="h-5 w-5" />
                </div>
              </div>
              <p className="text-[11px] lg:text-xs font-semibold text-stone-500 uppercase tracking-wide">
                Em Produção
              </p>
              <p className="text-lg lg:text-2xl font-black text-blue-700 mt-0.5 lg:mt-1 tabular-nums">
                {stats.preparingOrders}
              </p>
              <p className="text-[11px] text-stone-500 mt-0.5 lg:mt-1 truncate lg:overflow-visible lg:whitespace-normal">
                Sendo preparados agora
              </p>
            </CardContent>
          </Card>

          {/* Card 4: Pedidos Concluídos */}
          <Card className="border border-stone-200 bg-white rounded-xl lg:rounded-2xl py-0 lg:py-6 shadow-none lg:shadow-sm hover:shadow-md transition-shadow">
            <CardContent className="p-3 lg:p-5">
              <div className="hidden lg:flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-teal-800 bg-teal-50 px-2 py-0.5 rounded-md border border-teal-200">
                  Finalizados
                </span>
                <div className="h-9 w-9 rounded-xl bg-teal-100 flex items-center justify-center text-teal-700">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
              </div>
              <p className="text-[11px] lg:text-xs font-semibold text-stone-500 uppercase tracking-wide">
                Concluídos
              </p>
              <p className="text-lg lg:text-2xl font-black text-teal-800 mt-0.5 lg:mt-1 tabular-nums">
                {stats.completedOrders}
              </p>
              <p className="text-[11px] text-stone-500 mt-0.5 lg:mt-1 truncate lg:overflow-visible lg:whitespace-normal">
                De {stats.totalOrders} pedido(s) hoje
              </p>
            </CardContent>
          </Card>

          {/* Card 5: Ticket Médio */}
          <Card className="border border-stone-200 bg-white rounded-xl lg:rounded-2xl py-0 lg:py-6 shadow-none lg:shadow-sm hover:shadow-md transition-shadow col-span-2 lg:col-span-1">
            <CardContent className="p-3 lg:p-5">
              <div className="hidden lg:flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-purple-800 bg-purple-50 px-2 py-0.5 rounded-md border border-purple-200">
                  Eficiência
                </span>
                <div className="h-9 w-9 rounded-xl bg-purple-100 flex items-center justify-center text-purple-700">
                  <Receipt className="h-5 w-5" />
                </div>
              </div>
              <p className="text-[11px] lg:text-xs font-semibold text-stone-500 uppercase tracking-wide">
                Ticket Médio
              </p>
              <p className="text-lg lg:text-2xl font-black text-stone-900 mt-0.5 lg:mt-1 tabular-nums">
                R$ {averageTicket.toFixed(2).replace(".", ",")}
              </p>
              <p className="text-[11px] text-stone-500 mt-0.5 lg:mt-1 truncate lg:overflow-visible lg:whitespace-normal">
                Média por pedido finalizado
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* 2. STATUS DA LOJA & HORÁRIO (PRESERVADO) */}
      <section>
        <Card className="border border-stone-200 bg-white rounded-xl lg:rounded-2xl gap-0 lg:gap-6 py-0 lg:py-6 shadow-none lg:shadow-sm overflow-hidden">
          <CardHeader className="bg-stone-50/80 border-b border-stone-200 py-2.5 px-3 [.border-b]:pb-2.5 lg:py-4 lg:px-6 lg:[.border-b]:pb-6 flex flex-row items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="h-3 w-3 rounded-full bg-[#E3A008]" />
              <CardTitle className="text-sm lg:text-base font-bold text-stone-900">
                <span className="lg:hidden">Horário e status da loja</span>
                <span className="hidden lg:inline">Horário de Atendimento & Status do Delivery</span>
              </CardTitle>
            </div>
            <span className="hidden lg:inline text-xs text-stone-500">Configuração em tempo real</span>
          </CardHeader>
          <CardContent className="p-3 lg:p-6">
            <BusinessHours showToggle={true} />
          </CardContent>
        </Card>
      </section>

      {/* 3. GRID OPERACIONAL RÁPIDO COM STATUS BADGES */}
      <section className="space-y-2 lg:space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base lg:text-xl font-bold text-stone-900 tracking-tight">
              Acessos Rápidos da Operação
            </h2>
            <p className="hidden lg:block text-xs text-stone-500">
              Gerencie todas as áreas e ferramentas do seu restaurante
            </p>
          </div>
          <span className="hidden lg:inline text-xs text-stone-400 font-medium">
            9 módulos integrados
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2 lg:gap-4">
          {operationalModules.map((item) => {
            const Icon = item.icon
            return (
              <Link key={item.href} href={item.href} className="group block">
                <Card className="h-full border border-stone-200 bg-white rounded-xl lg:rounded-2xl p-3 lg:p-5 gap-2 lg:gap-6 shadow-none lg:shadow-sm hover:shadow-md hover:border-amber-300 transition-all duration-200 flex flex-row lg:flex-col items-center lg:items-stretch justify-between group-hover:-translate-y-0.5">
                  <div className="flex flex-row lg:block items-center gap-3 min-w-0 flex-1">
                    <div className="flex items-center justify-between lg:mb-4 shrink-0">
                      <div className="h-10 w-10 lg:h-11 lg:w-11 rounded-lg lg:rounded-xl bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200/60 flex items-center justify-center text-[#C1440E] group-hover:scale-105 transition-transform">
                        <Icon className="h-5 w-5" />
                      </div>
                      <Badge
                        variant="outline"
                        className={`hidden lg:inline-flex text-[11px] font-bold px-2 py-0.5 rounded-full ${
                          item.badgeVariant === "warning"
                            ? "bg-rose-50 text-rose-700 border-rose-200"
                            : item.badgeVariant === "success"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-stone-100 text-stone-700 border-stone-200"
                        }`}
                      >
                        {item.badgeText}
                      </Badge>
                    </div>

                    <div className="min-w-0 flex-1">
                    <h3 className="text-sm lg:text-base font-bold text-stone-900 group-hover:text-[#C1440E] transition-colors lg:mb-1 truncate lg:whitespace-normal">
                      {item.title}
                    </h3>
                    <p className="text-xs text-stone-500 line-clamp-1 lg:line-clamp-2 leading-relaxed">
                      {item.description}
                    </p>
                    </div>
                  </div>

                  <div className="shrink-0 lg:pt-4 lg:mt-4 lg:border-t border-stone-100 flex items-center justify-between text-xs font-bold text-[#C1440E] group-hover:text-amber-600 transition-colors">
                    <span className="hidden lg:inline">{item.btnText}</span>
                    <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-1 transition-transform" />
                  </div>
                </Card>
              </Link>
            )
          })}
        </div>
      </section>
    </div>
    </div>
    </>
  )
}
