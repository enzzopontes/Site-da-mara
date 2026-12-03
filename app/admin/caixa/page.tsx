"use client"

import { appToast } from "@/lib/app-toast"

import { useEffect, useState, useCallback, useMemo, useRef } from "react"
import { Dialog } from "@/components/ui/dialog"
import { useAuth } from "@/lib/auth-context"
import { useRouter } from "next/navigation"
import { AdminScreenSkeleton } from "@/components/admin/admin-screen-skeleton"
import { useAdminIsDesktop } from "@/components/admin/admin-kit"
import { AdminSheet, AdminSheetBlock, AdminSheetButton } from "@/components/admin/admin-sheet"
import { CaixaMobile, CaixaOrderSheet } from "./caixa-mobile"
import { AlertTriangle } from "lucide-react"
import { DesktopModalButton, DesktopModalContent } from "@/components/admin/admin-desktop-kit"
import { CaixaDesktop, CaixaOrderDesktopContent } from "./caixa-desktop"
import { ordersManager, type DailySales, type Order } from "@/lib/orders-manager"
import { isAdmin as checkIsAdminRole } from "@/lib/supabase/admin"

type DateFilterType = "all" | "7d" | "30d" | "today"

const brtDateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Sao_Paulo",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
})

function getBrtDateKey(date: Date = new Date()): string {
  return brtDateFormatter.format(date)
}

// Contabiliza apenas pedidos entregues, separando cancelados/pendentes (NEW-06)
function getPaymentBreakdown(allOrders: Order[]) {
  const deliveredOrders = allOrders.filter((o) => o.status === "delivered")
  const cancelledCount = allOrders.filter((o) => o.status === "cancelled").length
  let pix = 0, dinheiro = 0, cartao = 0, outros = 0, discounts = 0

  deliveredOrders.forEach(o => {
    const method = (o.paymentMethod || '').toLowerCase()
    const val = Number(o.total || 0)
    discounts += Number(o.discountAmount || 0)

    if (method.includes('pix')) pix += val
    else if (method.includes('dinheiro') || method.includes('cash')) dinheiro += val
    else if (method.includes('cart') || method.includes('cred') || method.includes('deb')) cartao += val
    else outros += val
  })

  const total = pix + dinheiro + cartao + outros
  const ticket = deliveredOrders.length > 0 ? total / deliveredOrders.length : 0

  return {
    pix,
    dinheiro,
    cartao,
    outros,
    total,
    ticket,
    discounts,
    count: deliveredOrders.length,
    cancelledCount,
    pixPercent: total > 0 ? (pix / total) * 100 : 0,
    dinheiroPercent: total > 0 ? (dinheiro / total) * 100 : 0,
  }
}

export default function AdminCaixaPage() {
  const { user, loading } = useAuth()
  const router = useRouter()
  const isDesktop = useAdminIsDesktop()
  const [isLoaded, setIsLoaded] = useState(false)
  const [isAdmin, setIsAdmin] = useState(false)
  const [stats, setStats] = useState({
    totalOrders: 0,
    pendingOrders: 0,
    preparingOrders: 0,
    completedOrders: 0,
    totalSales: 0,
  })
  const [salesHistory, setSalesHistory] = useState<DailySales[]>([])
  const [expandedDate, setExpandedDate] = useState<string | null>(null)
  const expandedDateRef = useRef<string | null>(null)
  const [dateOrders, setDateOrders] = useState<Record<string, Order[]>>({})
  const [loadingOrders, setLoadingOrders] = useState<string | null>(null)
  const [showRevenue, setShowRevenue] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)
  const [isOrderDialogOpen, setIsOrderDialogOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [orderToDelete, setOrderToDelete] = useState<Order | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [dateFilter, setDateFilter] = useState<DateFilterType>("all")
  const [loadError, setLoadError] = useState(false)

  useEffect(() => {
    expandedDateRef.current = expandedDate
  }, [expandedDate])

  const loadData = useCallback(async () => {
    setLoadError(false)
    try {
      const todayStats = await ordersManager.getTodayStats()
      const history = await ordersManager.getSalesHistory()
      
      const todayStr = getBrtDateKey()
      const hasToday = history.some(h => h.date === todayStr)
      
      let finalHistory = [...history]
      if (!hasToday && todayStats.completedOrders > 0) {
        finalHistory.unshift({
          date: todayStr,
          total: todayStats.totalSales,
          count: todayStats.completedOrders
        })
      } else if (hasToday) {
        finalHistory = finalHistory.map(h => 
          h.date === todayStr 
            ? { ...h, total: todayStats.totalSales, count: todayStats.completedOrders }
            : h
        )
      }

      setStats(todayStats)
      setSalesHistory(finalHistory)
      
      const currentExpandedDate = expandedDateRef.current
      if (currentExpandedDate) {
        const orders = await ordersManager.getOrdersByDate(currentExpandedDate)
        setDateOrders(prev => ({ ...prev, [currentExpandedDate]: orders }))
      }
    } catch (error) {
      console.error("Erro ao carregar dados:", error)
      setLoadError(true)
    } finally {
      setIsLoaded(true)
    }
  }, [])

  useEffect(() => {
    if (!loading) {
      if (!user) {
        router.push("/login")
      } else {
        let active = true
        let interval: ReturnType<typeof setInterval> | null = null
        checkIsAdminRole(user.id)
          .then((allowed) => {
            if (!active) return
            if (allowed) {
              setIsAdmin(true)
              loadData()
              interval = setInterval(loadData, 30000)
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
          if (interval) clearInterval(interval)
        }
      }
    }
  }, [user, loading, router, loadData])

  const handleRefresh = async () => {
    setRefreshing(true)
    await loadData()
    setRefreshing(false)
  }

  const toggleDate = async (date: string) => {
    if (expandedDate === date) {
      setExpandedDate(null)
      return
    }

    setExpandedDate(date)
    if (!dateOrders[date]) {
      setLoadingOrders(date)
      try {
        const orders = await ordersManager.getOrdersByDate(date)
        setDateOrders(prev => ({ ...prev, [date]: orders }))
      } catch (error) {
        console.error("Erro ao carregar pedidos da data:", error)
        appToast.error("Erro ao carregar pedidos", "Não foi possível carregar os pedidos desta data. Tente novamente.")
      } finally {
        setLoadingOrders(null)
      }
    }
  }

  const handleOrderClick = (order: Order) => {
    setSelectedOrder(order)
    setIsOrderDialogOpen(true)
  }

  const handleDeleteClick = (e: React.MouseEvent, order: Order) => {
    e.stopPropagation()
    setOrderToDelete(order)
    setIsDeleteDialogOpen(true)
  }

  const confirmDeleteOrder = async () => {
    if (!orderToDelete) return
    
    setIsDeleting(true)
    try {
      await ordersManager.deleteOrder(orderToDelete.id)
      setDateOrders(prev => {
        const next = { ...prev }
        for (const dateKey of Object.keys(next)) {
          next[dateKey] = next[dateKey].filter(o => o.id !== orderToDelete.id)
        }
        return next
      })
      setIsDeleteDialogOpen(false)
      setOrderToDelete(null)
      if (isOrderDialogOpen) setIsOrderDialogOpen(false)
      await loadData()
    } catch (error: any) {
      console.error("Erro ao deletar pedido:", error)
      appToast.error("Erro ao deletar pedido", "Não foi possível excluir o pedido. Tente novamente.")
    } finally {
      setIsDeleting(false)
    }
  }

  const trocoInfo = useMemo(() => {
    if (!selectedOrder?.notes) return null
    const match = selectedOrder.notes.match(/Troco para:\s*R?\$\s*([\d,.]+)/i)
    return match ? match[1] : null
  }, [selectedOrder])

  // Filtro de datas
  const filteredSalesHistory = useMemo(() => {
    const todayStr = getBrtDateKey()
    if (dateFilter === "today") {
      return salesHistory.filter(h => h.date === todayStr)
    }
    if (dateFilter === "7d") {
      const d7Str = getBrtDateKey(new Date(Date.now() - 7 * 24 * 60 * 60 * 1000))
      return salesHistory.filter(h => h.date >= d7Str)
    }
    if (dateFilter === "30d") {
      const d30Str = getBrtDateKey(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000))
      return salesHistory.filter(h => h.date >= d30Str)
    }
    return salesHistory
  }, [salesHistory, dateFilter])

  // Métricas consolidadas dos dias filtrados
  const financialMetrics = useMemo(() => {
    const totalRevenue = filteredSalesHistory.reduce((acc, curr) => acc + curr.total, 0)
    const totalCompleted = filteredSalesHistory.reduce((acc, curr) => acc + curr.count, 0)
    const avgTicket = totalCompleted > 0 ? totalRevenue / totalCompleted : 0
    return {
      totalRevenue,
      totalCompleted,
      avgTicket,
    }
  }, [filteredSalesHistory])

  // Análise detalhada do dia expandido
  const expandedBreakdown = useMemo(() => {
    if (!expandedDate || !dateOrders[expandedDate]) return null
    return getPaymentBreakdown(dateOrders[expandedDate])
  }, [expandedDate, dateOrders])

  // Mobile mostra as formas de pagamento de hoje sem precisar abrir o dia
  useEffect(() => {
    if (isDesktop || !isAdmin) return
    const todayStr = getBrtDateKey()
    if (!salesHistory.some((h) => h.date === todayStr)) return
    ordersManager
      .getOrdersByDate(todayStr)
      .then((orders) => setDateOrders((prev) => ({ ...prev, [todayStr]: orders })))
      .catch((error) => console.error("Erro ao carregar pedidos de hoje:", error))
  }, [isDesktop, isAdmin, salesHistory])

  // Exportar relatório em CSV
  const handleExportCSV = () => {
    if (filteredSalesHistory.length === 0) {
      appToast.info("Exportação", "Nenhum dado para exportar.")
      return
    }
    const headers = "Data,Pedidos Entregues,Faturamento (R$)\n"
    const rows = filteredSalesHistory.map(h => `${h.date},${h.count},${h.total.toFixed(2)}`).join("\n")
    const blob = new Blob([headers + rows], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.setAttribute("download", `fechamento-caixa-${getBrtDateKey()}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  if (loading || !isAdmin) {
    return <AdminScreenSkeleton rows={6} />
  }

  return (
    <div className="flex flex-col">
      {!isDesktop ? (
        <CaixaMobile
          loaded={isLoaded}
          loadError={loadError}
          refreshing={refreshing}
          onRefresh={handleRefresh}
          onExport={handleExportCSV}
          filter={dateFilter}
          onFilterChange={setDateFilter}
          showRevenue={showRevenue}
          onToggleRevenue={() => setShowRevenue(!showRevenue)}
          metrics={financialMetrics}
          stats={stats}
          days={filteredSalesHistory}
          todayKey={getBrtDateKey()}
          todayOrders={dateOrders[getBrtDateKey()]}
          expandedDate={expandedDate}
          onToggleDate={toggleDate}
          dateOrders={dateOrders}
          loadingOrders={loadingOrders}
          getBreakdown={getPaymentBreakdown}
          onOrderClick={handleOrderClick}
          onDeleteClick={handleDeleteClick}
        />
      ) : (
        <CaixaDesktop
          loaded={isLoaded}
          loadError={loadError}
          refreshing={refreshing}
          onRefresh={handleRefresh}
          onExport={handleExportCSV}
          filter={dateFilter}
          onFilterChange={setDateFilter}
          showRevenue={showRevenue}
          onToggleRevenue={() => setShowRevenue(!showRevenue)}
          metrics={financialMetrics}
          stats={stats}
          days={filteredSalesHistory}
          todayKey={getBrtDateKey()}
          expandedDate={expandedDate}
          onToggleDate={toggleDate}
          dateOrders={dateOrders}
          loadingOrders={loadingOrders}
          breakdown={expandedBreakdown}
          onOrderClick={handleOrderClick}
          onDeleteClick={handleDeleteClick}
        />
      )}

      {/* Modal de Detalhes do Pedido iFood Style */}
      {!isDesktop ? (
        <CaixaOrderSheet
          open={isOrderDialogOpen}
          onOpenChange={setIsOrderDialogOpen}
          order={selectedOrder}
          troco={trocoInfo}
          onDelete={handleDeleteClick}
        />
      ) : (
      <Dialog open={isOrderDialogOpen} onOpenChange={setIsOrderDialogOpen}>
        <CaixaOrderDesktopContent
          order={selectedOrder}
          troco={trocoInfo}
          onClose={() => setIsOrderDialogOpen(false)}
          onDelete={handleDeleteClick}
        />
      </Dialog>
      )}

      {/* Modal de Confirmação de Exclusão */}
      <AdminSheet
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
        title="Excluir pedido?"
        subtitle="Essa ação não pode ser desfeita."
        footer={
          <>
            <AdminSheetButton variant="ghost" onClick={() => setIsDeleteDialogOpen(false)} disabled={isDeleting}>
              Cancelar
            </AdminSheetButton>
            <AdminSheetButton variant="danger" onClick={confirmDeleteOrder} disabled={isDeleting}>
              {isDeleting ? "Excluindo..." : "Excluir"}
            </AdminSheetButton>
          </>
        }
        desktop={
          <DesktopModalContent
            width={520}
            title="Excluir pedido?"
            subtitle="Essa ação não pode ser desfeita."
            footer={
              <>
                <DesktopModalButton variant="ghost" onClick={() => setIsDeleteDialogOpen(false)} disabled={isDeleting}>
                  Cancelar
                </DesktopModalButton>
                <DesktopModalButton variant="danger" onClick={confirmDeleteOrder} disabled={isDeleting}>
                  {isDeleting ? "Excluindo..." : "Sim, excluir"}
                </DesktopModalButton>
              </>
            }
          >
            <div className="flex items-start gap-3 rounded-[18px] border border-[#C1440E]/20 bg-[#C1440E]/[0.06] p-4">
              <AlertTriangle aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-[#C1440E]" />
              <p className="text-[13px] font-medium text-[#1F1B16]">
                Esta ação é permanente e removerá o pedido #{orderToDelete?.orderNumber} dos registros financeiros.
              </p>
            </div>
          </DesktopModalContent>
        }
      >
        <AdminSheetBlock>
          <p className="text-[13px] font-semibold">
            Esta ação é permanente e removerá o pedido #{orderToDelete?.orderNumber} dos registros financeiros.
          </p>
        </AdminSheetBlock>
      </AdminSheet>
    </div>
  )
}
