"use client"

import { appToast } from "@/lib/app-toast"

import { useCallback, useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/auth-context"
import { ordersManager } from "@/lib/orders-manager"
import { isAdmin as checkIsAdmin } from "@/lib/supabase/admin"
import { getSupabaseBrowserClient } from "@/lib/supabase/client"
import {
  AdminHomeMobile,
  AdminHomeMobileSkeleton,
  type HourlySales,
} from "@/components/admin/admin-home-mobile"
import {
  AdminHomeDesktop,
  AdminHomeDesktopSkeleton,
  type HourlyRevenue,
} from "@/components/admin/admin-home-desktop"
import { useAdminIsDesktop } from "@/components/admin/admin-kit"

// Pedidos por hora (fuso de Iacanga-SP), preenchendo horas sem venda; mínimo de 6 horas de janela
function buildHourlySales(orders: { status: string; createdAt: Date }[]): HourlySales[] {
  const fmt = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", hourCycle: "h23" })
  const counts: Record<number, number> = {}
  orders
    .filter((o) => o.status !== "awaiting_payment" && o.status !== "cancelled" && o.createdAt.getTime() > 0)
    .forEach((o) => {
      const hour = Number(fmt.format(o.createdAt))
      if (Number.isFinite(hour)) counts[hour] = (counts[hour] || 0) + 1
    })
  const hours = Object.keys(counts).map(Number)
  if (hours.length === 0) return []
  const last = Math.max(...hours)
  const first = Math.max(0, Math.min(Math.min(...hours), last - 5))
  return Array.from({ length: last - first + 1 }, (_, i) => ({ hour: first + i, count: counts[first + i] || 0 }))
}

// Desktop: faturamento (R$) por hora dos pedidos confirmados, mesma janela de horas, mínimo de 7 barras
function buildHourlyRevenue(orders: { status: string; createdAt: Date; total: number }[]): HourlyRevenue[] {
  const fmt = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", hourCycle: "h23" })
  const byHour: Record<number, { total: number; count: number }> = {}
  orders
    .filter((o) => o.status !== "awaiting_payment" && o.status !== "cancelled" && o.createdAt.getTime() > 0)
    .forEach((o) => {
      const hour = Number(fmt.format(o.createdAt))
      if (!Number.isFinite(hour)) return
      const slot = (byHour[hour] ||= { total: 0, count: 0 })
      slot.total += Number(o.total) || 0
      slot.count += 1
    })
  const hours = Object.keys(byHour).map(Number)
  if (hours.length === 0) return []
  const last = Math.max(...hours)
  const first = Math.max(0, Math.min(Math.min(...hours), last - 6))
  return Array.from({ length: last - first + 1 }, (_, i) => ({
    hour: first + i,
    total: byHour[first + i]?.total || 0,
    count: byHour[first + i]?.count || 0,
  }))
}

export default function AdminPage() {
  const { user, loading } = useAuth()
  const router = useRouter()
  // Só vale após a montagem; o conteúdo abaixo só renderiza depois da checagem de admin (assíncrona)
  const isDesktop = useAdminIsDesktop()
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
  const [hourly, setHourly] = useState<HourlySales[]>([])
  const [hourlyRevenue, setHourlyRevenue] = useState<HourlyRevenue[]>([])
  const [statsLoading, setStatsLoading] = useState(true)
  const [statsError, setStatsError] = useState(false)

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

  // Mesma conta de ordersManager.getTodayStats(), com uma única consulta (também alimenta "Vendas por hora")
  const loadStats = useCallback(async () => {
    setStatsLoading(true)
    try {
      const orders = await ordersManager.getTodayOrders()
      const completedOrders = orders.filter((o) => o.status === "delivered")
      setStats({
        totalOrders: orders.length,
        pendingOrders: orders.filter((o) => o.status === "pending").length,
        preparingOrders: orders.filter((o) => o.status === "preparing").length,
        completedOrders: completedOrders.length,
        totalSales: completedOrders.reduce((sum, o) => sum + o.total, 0),
      })
      setHourly(buildHourlySales(orders))
      setHourlyRevenue(buildHourlyRevenue(orders))
      setStatsError(false)
    } catch (err) {
      console.error("Erro ao carregar estatísticas do dia:", err)
      setStatsError(true)
    } finally {
      setStatsLoading(false)
    }
  }, [])

  // Atualiza o resumo quando um pedido muda (com espera curta para agrupar eventos)
  const reloadTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => {
    // Um único canal para a tela (só um dos ramos, mobile ou desktop, fica montado)
    if (!isAdmin) return
    let supabase: ReturnType<typeof getSupabaseBrowserClient>
    try {
      supabase = getSupabaseBrowserClient()
    } catch {
      return
    }
    const channel = supabase
      .channel("admin-home-stats")
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => {
        if (reloadTimer.current) clearTimeout(reloadTimer.current)
        reloadTimer.current = setTimeout(() => loadStats(), 1500)
      })
      .subscribe()
    return () => {
      if (reloadTimer.current) clearTimeout(reloadTimer.current)
      supabase.removeChannel(channel)
    }
  }, [isAdmin, loadStats])

  const handleManualRefresh = async () => {
    setRefreshing(true)
    await loadStats()
    setRefreshing(false)
  }

  if (loading || checking || !isAdmin) {
    return (
      <>
        <div className="lg:hidden">
          <AdminHomeMobileSkeleton />
        </div>
        <div className="hidden lg:block">
          <AdminHomeDesktopSkeleton />
        </div>
      </>
    )
  }

  return (
    <>
    {/* LAYOUT MOBILE (< lg): Início no estilo "vidro claro" */}
    <div className="lg:hidden">
      {!isDesktop && (
        <AdminHomeMobile
          stats={stats}
          hourly={hourly}
          statsLoading={statsLoading}
          statsError={statsError}
          onRetry={handleManualRefresh}
        />
      )}
    </div>

    {/* LAYOUT DESKTOP (>= lg): "vidro claro" (SPEC-desktop.md, 04-sidebar-recolhida.png) */}
    <div className="hidden lg:block">
      {isDesktop && (
        <AdminHomeDesktop
          stats={stats}
          hourly={hourlyRevenue}
          statsLoading={statsLoading}
          statsError={statsError}
          refreshing={refreshing}
          onRefresh={handleManualRefresh}
        />
      )}
    </div>
    </>
  )
}
