"use client"

import { appToast } from "@/lib/app-toast"

import { useEffect, useState, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { useAuth } from "@/lib/auth-context"
import { useRouter } from "next/navigation"
import { AdminTableSkeleton } from "@/components/skeletons/admin-skeleton"
import {
  Clock,
  ChefHat,
  CheckCircle,
  CheckCircle2,
  XCircle,
  Phone,
  MapPin,
  ArrowLeft,
  RefreshCw,
  ShoppingBag,
  Trash2,
  User,
  Ticket,
  CreditCard,
  FileText,
  BellRing,
  Bike,
  Store,
  Utensils,
  Printer,
  MessageCircle,
  Sparkles,
  Navigation,
  AlertTriangle,
  WifiOff,
} from "lucide-react"
import { ordersManager, type Order } from "@/lib/orders-manager"
import { adicionaisManager, type Adicional } from "@/lib/adicionais-manager"
import { buildWazeNavigationUrl, isPickupDeliveryType } from "@/lib/waze"
import Link from "next/link"

import { isAdmin as checkIsAdminRole } from "@/lib/supabase/admin"

const statusConfig: Record<
  string,
  {
    label: string
    color: string
    bgColor: string
    badgeBg: string
    borderColor: string
    icon: any
  }
> = {
  awaiting_payment: {
    label: "Aguardando Pix",
    color: "text-amber-800",
    bgColor: "bg-amber-50/70",
    badgeBg: "bg-amber-500 text-white",
    borderColor: "border-l-amber-500",
    icon: Clock,
  },
  pending: {
    label: "Pendente",
    color: "text-[#C1440E]",
    bgColor: "bg-amber-50/50",
    badgeBg: "bg-[#C1440E] text-white",
    borderColor: "border-l-[#C1440E]",
    icon: Clock,
  },
  preparing: {
    label: "Em Preparo",
    color: "text-amber-700",
    bgColor: "bg-yellow-50/50",
    badgeBg: "bg-[#E3A008] text-[#1F1B16]",
    borderColor: "border-l-[#E3A008]",
    icon: ChefHat,
  },
  ready: {
    label: "Pronto",
    color: "text-purple-700",
    bgColor: "bg-purple-50/40",
    badgeBg: "bg-purple-600 text-white",
    borderColor: "border-l-purple-600",
    icon: CheckCircle2,
  },
  out_for_delivery: {
    label: "Em Rota",
    color: "text-blue-700",
    bgColor: "bg-blue-50/50",
    badgeBg: "bg-blue-600 text-white",
    borderColor: "border-l-blue-600",
    icon: Bike,
  },
  delivered: {
    label: "Entregue",
    color: "text-emerald-700",
    bgColor: "bg-emerald-50/40",
    badgeBg: "bg-emerald-600 text-white",
    borderColor: "border-l-emerald-600",
    icon: CheckCircle,
  },
  cancelled: {
    label: "Cancelado",
    color: "text-rose-700",
    bgColor: "bg-rose-50/40",
    badgeBg: "bg-rose-600 text-white",
    borderColor: "border-l-rose-500",
    icon: XCircle,
  },
}

export default function AdminPedidosPage() {
  const { user, loading } = useAuth()
  const router = useRouter()
  const [isAdmin, setIsAdmin] = useState(false)
  const [orders, setOrders] = useState<Order[]>([])
  const [filter, setFilter] = useState<"all" | Order["status"]>("all")
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [updatingId, setUpdatingId] = useState<string | null>(null)
  const [permissionStatus, setPermissionStatus] = useState<string>("default")
  const [receiptOrder, setReceiptOrder] = useState<Order | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [isInitialLoading, setIsInitialLoading] = useState(true)
  const [isOffline, setIsOffline] = useState(false)
  const isLoadingOrdersRef = useRef(false)
  const requestSeqRef = useRef(0)
  const [isTestingBark, setIsTestingBark] = useState(false)
  const [adicionaisCatalog, setAdicionaisCatalog] = useState<Record<string, Adicional>>({})
  const [pendingConfirm, setPendingConfirm] = useState<
    | { type: "delete"; orderId: string; orderNumber?: number }
    | { type: "cancel"; orderId: string; orderNumber?: number }
    | null
  >(null)

  useEffect(() => {
    adicionaisManager
      .getAllAdicionais()
      .then((list) => {
        const map: Record<string, Adicional> = {}
        list.forEach((ad) => {
          if (ad.id) map[ad.id] = ad
          if (ad.name) map[ad.name.trim().toLowerCase()] = ad
        })
        setAdicionaisCatalog(map)
      })
      .catch((err) => {
        console.warn("[AdminPedidos] Não foi possível carregar catálogo de adicionais:", err)
      })
  }, [])

  const getAdicionalPrice = (ad: any): number => {
    if (ad.price !== undefined && ad.price !== null && !isNaN(Number(ad.price)) && Number(ad.price) > 0) {
      return Number(ad.price)
    }
    if (ad.preco !== undefined && ad.preco !== null && !isNaN(Number(ad.preco)) && Number(ad.preco) > 0) {
      return Number(ad.preco)
    }
    if (ad.id && adicionaisCatalog[ad.id]?.price) {
      return Number(adicionaisCatalog[ad.id].price)
    }
    const key = (ad.name || ad.nome || "").trim().toLowerCase()
    if (key && adicionaisCatalog[key]?.price) {
      return Number(adicionaisCatalog[key].price)
    }
    return 0
  }

  const getItemAdicionaisTotal = (item: any): number => {
    if (!item.adicionais || !Array.isArray(item.adicionais)) return 0
    return item.adicionais.reduce((sum: number, ad: any) => {
      const qty = Number(ad.quantity || 1)
      const price = getAdicionalPrice(ad)
      return sum + price * qty
    }, 0)
  }

  const getItemUnitTotal = (item: any): number => {
    const basePrice = Number(item.price || 0)
    return basePrice + getItemAdicionaisTotal(item)
  }

  const getItemTotal = (item: any): number => {
    const qty = Number(item.quantity || 1)
    return getItemUnitTotal(item) * qty
  }

  const handleTestBarkAlarm = async () => {
    setIsTestingBark(true)
    try {
      const res = await fetch("/api/bark", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "test" }),
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok && data.success) {
        appToast.success("Alarme disparado", "Alarme sonoro crítico de teste disparado com sucesso no iPhone!")
      } else {
        console.error("Falha ao testar alarme Bark:", data.error)
        appToast.warning("Falha ao testar alarme", "Não foi possível testar o alarme. Verifique a configuração do serviço.")
      }
    } catch (err: any) {
      console.error("Erro ao acionar teste do alarme Bark:", err)
      appToast.error("Erro ao acionar teste", "Não foi possível concluir a ação. Tente novamente.")
    } finally {
      setIsTestingBark(false)
    }
  }

  useEffect(() => {
    if ("Notification" in window) {
      setPermissionStatus(Notification.permission)
    }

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
              loadOrders(true)
              interval = setInterval(() => {
                loadOrders()
              }, 10000)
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
  }, [user, loading, router])

  useEffect(() => {
    if (typeof window === "undefined") return
    setIsOffline(typeof navigator !== "undefined" ? !navigator.onLine : false)
    const handleOffline = () => setIsOffline(true)
    const handleOnline = () => {
      setIsOffline(false)
      if (isAdmin) {
        loadOrders(true)
      }
    }
    window.addEventListener("offline", handleOffline)
    window.addEventListener("online", handleOnline)
    return () => {
      window.removeEventListener("offline", handleOffline)
      window.removeEventListener("online", handleOnline)
    }
  }, [isAdmin])

  const loadOrders = async (force = false) => {
    if (
      !force &&
      (isLoadingOrdersRef.current || (typeof navigator !== "undefined" && !navigator.onLine))
    ) {
      return
    }
    const seq = ++requestSeqRef.current
    isLoadingOrdersRef.current = true
    try {
      const todayOrders = await ordersManager.getTodayOrders()
      const activeOrders = await ordersManager.getActiveOrders()
      if (seq !== requestSeqRef.current) return
      const allOrders = [...activeOrders, ...todayOrders]
      const uniqueOrders = allOrders.filter(
        (order, index, self) => index === self.findIndex((t) => t.id === order.id)
      )

      setOrders(uniqueOrders)
      setLoadError(null)
    } catch (error) {
      if (seq !== requestSeqRef.current) return
      console.error("Erro ao carregar pedidos:", error)
      setLoadError("Não foi possível carregar os pedidos. Verifique sua conexão e tente novamente.")
    } finally {
      if (seq === requestSeqRef.current) {
        isLoadingOrdersRef.current = false
        setIsInitialLoading(false)
      }
    }
  }

  const handleRefresh = async () => {
    setIsRefreshing(true)
    await loadOrders(true)
    setIsRefreshing(false)
  }

  const handleStatusChange = async (orderId: string, status: Order["status"]) => {
    try {
      setUpdatingId(orderId)
      await ordersManager.updateOrderStatus(orderId, status as any)
      await loadOrders(true)
    } catch (error) {
      console.error("Erro ao atualizar status do pedido:", error)
      appToast.error("Erro ao atualizar", "Não foi possível atualizar o status do pedido.")
    } finally {
      setUpdatingId(null)
    }
  }

  const handleDeleteOrder = async (orderId: string) => {
    try {
      await ordersManager.deleteOrder(orderId)
      setOrders(prev => prev.filter(o => o.id !== orderId))
      await loadOrders(true)
    } catch (error: any) {
      console.error("Erro ao deletar pedido:", error)
      appToast.error("Erro ao deletar pedido", "Não foi possível excluir o pedido. Tente novamente.")
    }
  }

  const handleConfirmAction = async () => {
    if (!pendingConfirm) return
    const action = pendingConfirm
    setPendingConfirm(null)
    if (action.type === "delete") {
      await handleDeleteOrder(action.orderId)
    } else {
      await handleStatusChange(action.orderId, "cancelled")
    }
  }

  const handlePrintReceipt = (order: Order) => {
    setReceiptOrder(order)
    setTimeout(() => {
      window.print()
    }, 150)
  }

  const getWhatsAppUrl = (
    phone: string,
    customerName: string,
    orderNumber?: number
  ): string | null => {
    const cleanPhone = (phone || "").replace(/\D/g, "")
    const normalized = cleanPhone.replace(/^0+/, "")
    if (normalized.length < 10) return null
    const fullPhone =
      normalized.length >= 12 && normalized.startsWith("55")
        ? normalized
        : `55${normalized}`
    const message = encodeURIComponent(
      `Olá ${customerName}! Tudo bem? Falamos da Batata Top Gourmet sobre o seu Pedido #${orderNumber || ""}.`
    )
    const url = `https://wa.me/${fullPhone}?text=${message}`
    return url.startsWith("https://wa.me/") ? url : null
  }

  if (loading || !isAdmin || isInitialLoading) {
    return <AdminTableSkeleton rows={8} />
  }

  const filteredOrders =
    filter === "all" ? orders : orders.filter((o) => (o.status as any) === filter)

  const stats = {
    total: orders.length,
    pending: orders.filter((o) => o.status === "pending").length,
    preparing: orders.filter((o) => o.status === "preparing").length,
    ready: orders.filter((o) => o.status === "ready").length,
    out_for_delivery: orders.filter((o) => (o.status as any) === "out_for_delivery").length,
    delivered: orders.filter((o) => o.status === "delivered").length,
    cancelled: orders.filter((o) => o.status === "cancelled").length,
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F7F9]">
      {/* Comanda Térmica invisível na tela, visível apenas na impressão */}
      {receiptOrder && (
        <div id="thermal-receipt" className="hidden print:block print:w-[80mm] print:p-2 text-black font-mono text-xs leading-tight bg-white">
          <div className="text-center pb-2 border-b border-dashed border-black">
            <p className="font-bold text-sm">BATATA TOP GOURMET</p>
            <p className="text-[10px] text-gray-700">GESTOR DE PEDIDOS</p>
            <p className="font-bold text-base mt-1">PEDIDO #{receiptOrder.orderNumber || String(receiptOrder.id || "").slice(0, 5)}</p>
            <p className="text-[10px]">
              {new Date(receiptOrder.createdAt).toLocaleDateString("pt-BR")} - {new Date(receiptOrder.createdAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
            </p>
            <div className="mt-1 font-bold text-xs uppercase px-2 py-0.5 border border-black inline-block">
              {isPickupDeliveryType(receiptOrder.deliveryType) ? ">>> RETIRADA NO BALCÃO <<<" : ">>> ENTREGA EM DOMICÍLIO <<<"}
            </div>
          </div>

          <div className="py-2 border-b border-dashed border-black space-y-1">
            <p><span className="font-bold">CLIENTE:</span> {receiptOrder.customerName}</p>
            <p><span className="font-bold">TELEFONE:</span> {receiptOrder.customerPhone}</p>
            {!isPickupDeliveryType(receiptOrder.deliveryType) && (
              <p><span className="font-bold">ENDEREÇO:</span> {receiptOrder.address}</p>
            )}
          </div>

          <div className="py-2 border-b border-dashed border-black">
            <p className="font-bold mb-1">ITENS DO PEDIDO:</p>
            {(receiptOrder.items || []).map((item, idx) => {
              const itemTotal = getItemTotal(item)
              return (
                <div key={idx} className="mb-2">
                  <div className="flex justify-between font-bold">
                    <span>{item.quantity}x {item.name}</span>
                    <span>R$ {itemTotal.toFixed(2)}</span>
                  </div>
                  {item.pastaType && (
                    <p className="text-[10px] pl-3 italic">Massa: {item.pastaType}</p>
                  )}
                  {item.adicionais && item.adicionais.length > 0 && (
                    <div className="pl-3 text-[10px] space-y-0.5">
                      {item.adicionais.map((ad: any, aIdx: number) => {
                        const adPrice = getAdicionalPrice(ad)
                        const adQty = Number(ad.quantity || 1)
                        return (
                          <div key={aIdx} className="flex justify-between">
                            <span>+ {adQty}x {ad.name || ad.nome}</span>
                            {adPrice > 0 ? (
                              <span>R$ {(adPrice * adQty).toFixed(2)}</span>
                            ) : (
                              <span>(Incluso)</span>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  )}
                  {item.notes && (
                    <p className="text-[10px] pl-3 font-semibold">Obs: {item.notes}</p>
                  )}
                </div>
              )
            })}
          </div>

          {(receiptOrder.couponCode || (receiptOrder.discountAmount ?? 0) > 0) && (
            <div className="my-2 p-1.5 border border-black border-dashed text-center">
              <p className="font-bold text-[11px]">
                &gt;&gt;&gt; CUPOM APLICADO: {receiptOrder.couponCode || "DESCONTO"} &lt;&lt;&lt;
              </p>
              <p className="text-[10px]">
                Desconto concedido: - R$ {(receiptOrder.discountAmount ?? 0).toFixed(2)}
              </p>
            </div>
          )}

          {receiptOrder.notes && (
            <div className="py-2 border-b border-dashed border-black">
              <p className="font-bold text-[10px]">OBSERVAÇÕES GERAIS:</p>
              <p className="text-[10px] italic">{receiptOrder.notes}</p>
            </div>
          )}

          <div className="py-2 border-b border-dashed border-black space-y-1 text-[10px]">
            <p>
              <span className="font-bold">TALHERES DESCARTÁVEIS:</span>{" "}
              {(receiptOrder.metadata?.wantsCutlery ?? (receiptOrder as any).wantsCutlery ?? (receiptOrder as any).wants_cutlery)
                ? "SIM (ENVIAR)"
                : "NÃO"}
            </p>
            <p><span className="font-bold">FORMA DE PAGAMENTO:</span> {(receiptOrder.paymentMethod || "").toUpperCase()}</p>
          </div>

          {(() => {
            const receiptItemsSubtotal = (receiptOrder.items || []).reduce(
              (sum, it) => sum + getItemTotal(it),
              0
            )
            const receiptDeliveryFee = isPickupDeliveryType(receiptOrder.deliveryType)
              ? 0
              : Number(receiptOrder.metadata?.delivery_fee ?? receiptOrder.metadata?.deliveryFee ?? Math.max(0, (receiptOrder.total || 0) - receiptItemsSubtotal + (receiptOrder.discountAmount || 0)))

            return (
              <div className="pt-2 text-right space-y-0.5">
                <div className="flex justify-between text-[11px]">
                  <span>Subtotal Itens:</span>
                  <span>R$ {receiptItemsSubtotal.toFixed(2)}</span>
                </div>
                {receiptDeliveryFee > 0 && (
                  <div className="flex justify-between text-[11px]">
                    <span>Taxa de Entrega:</span>
                    <span>R$ {receiptDeliveryFee.toFixed(2)}</span>
                  </div>
                )}
                {(receiptOrder.discountAmount ?? 0) > 0 && (
                  <div className="flex justify-between text-[11px] font-bold">
                    <span>Desconto ({receiptOrder.couponCode || "Cupom"}):</span>
                    <span>- R$ {(receiptOrder.discountAmount ?? 0).toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between font-bold text-sm pt-1 border-t border-black">
                  <span>TOTAL:</span>
                  <span>R$ {Number(receiptOrder.total || 0).toFixed(2)}</span>
                </div>
              </div>
            )
          })()}

          <div className="mt-4 pt-2 text-center text-[9px] border-t border-dashed border-black">
            <p>Batata Top Gourmet • Gestor de Pedidos</p>
          </div>
        </div>
      )}

      <main className="flex-1 py-3 px-3 md:px-6 lg:py-8 print:hidden">
        <div className="container mx-auto max-w-7xl">
          {permissionStatus === "denied" && (
            <div className="mb-3 lg:mb-6 p-3 lg:p-4 bg-amber-50 border lg:border-2 border-amber-200 rounded-xl lg:rounded-2xl flex items-center gap-3 text-amber-800 shadow-none lg:shadow-sm">
              <BellRing className="h-5 w-5 lg:h-6 lg:w-6 shrink-0 text-amber-600" />
              <p className="font-bold text-xs lg:text-sm">
                As notificações estão bloqueadas no navegador. Permita o envio de notificações nas configurações para receber alertas de pedidos em segundo plano.
              </p>
            </div>
          )}

          {/* CABEÇALHO DO PAINEL GESTOR */}
          <div className="mb-3 lg:mb-8">
            <Link href="/admin" className="hidden lg:inline-block">
              <Button variant="ghost" className="mb-4 text-gray-600 hover:text-[#C1440E] hover:bg-amber-50 font-semibold gap-2 -ml-2">
                <ArrowLeft className="h-4 w-4" /> Voltar ao Painel
              </Button>
            </Link>

            <div className="flex flex-row items-center justify-between gap-2 md:gap-6 lg:bg-white lg:p-6 lg:rounded-3xl lg:border lg:border-gray-200 lg:shadow-sm">
              <div className="flex items-center gap-4 min-w-0">
                <div className="hidden lg:flex h-14 w-14 bg-gradient-to-br from-[#E3A008] to-[#C1440E] rounded-2xl items-center justify-center shadow-md">
                  <ShoppingBag className="h-7 w-7 text-white" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h1 className="text-lg md:text-4xl font-black text-gray-900 tracking-tight truncate">Gestor de Pedidos</h1>
                  </div>
                  <p className="hidden lg:block text-gray-500 text-sm mt-0.5">Operação em tempo real com controle de rota, comanda e WhatsApp</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 lg:gap-3 shrink-0">
                <Button
                  onClick={handleTestBarkAlarm}
                  disabled={isTestingBark}
                  variant="outline"
                  className="border lg:border-2 border-red-300 hover:bg-red-50 text-red-600 font-bold rounded-xl lg:rounded-2xl gap-2 shadow-none lg:shadow-sm h-10 w-10 p-0 lg:h-11 lg:w-auto lg:px-4 cursor-pointer transition-all"
                  title="Disparar som de alarme crítico no iPhone via Bark"
                  aria-label="Testar alarme no iPhone"
                >
                  <BellRing className={`h-4 w-4 ${isTestingBark ? "animate-bounce text-red-600" : "text-red-500"}`} />
                  <span className="hidden lg:inline">{isTestingBark ? "Disparando..." : "🔔 Testar Alarme no iPhone"}</span>
                </Button>

                <Button
                  onClick={handleRefresh}
                  disabled={isRefreshing}
                  className="bg-[#E3A008] hover:bg-[#B87F00] text-[#1F1B16] font-bold rounded-xl lg:rounded-2xl gap-2 shadow-none lg:shadow-sm h-10 px-3 lg:h-11 lg:px-5"
                >
                  <RefreshCw className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`} /> Atualizar
                </Button>
              </div>
            </div>
          </div>

          {/* FILTROS / ABAS DE STATUS ESTILO IFOOD GESTOR */}
          <div className="flex overflow-x-auto gap-2 -mx-3 px-3 pb-1 mb-3 sm:grid sm:grid-cols-3 sm:gap-3 sm:mx-0 sm:px-0 sm:pb-0 sm:overflow-visible lg:grid-cols-7 lg:mb-8">
            <button
              onClick={() => setFilter("all")}
              className={`shrink-0 min-w-[5.5rem] px-3 py-2 sm:min-w-0 sm:p-3 rounded-xl lg:rounded-2xl font-bold text-xs transition-all flex flex-col items-center justify-center text-center ${
                filter === "all"
                  ? "bg-[#E3A008] text-[#1F1B16] shadow-md shadow-amber-200/50 scale-[1.02]"
                  : "bg-white text-gray-700 border border-gray-200 hover:border-amber-300"
              }`}
            >
              <span className="text-lg lg:text-xl font-black leading-tight">{stats.total}</span>
              <span className="text-[11px] font-bold">Todos</span>
            </button>

            <button
              onClick={() => setFilter("pending")}
              className={`shrink-0 min-w-[5.5rem] px-3 py-2 sm:min-w-0 sm:p-3 rounded-xl lg:rounded-2xl font-bold text-xs transition-all flex flex-col items-center justify-center text-center ${
                filter === "pending"
                  ? "bg-[#C1440E] text-white shadow-md shadow-orange-200/50 scale-[1.02]"
                  : "bg-white text-gray-700 border border-gray-200 hover:border-[#C1440E]"
              }`}
            >
              <span className="text-lg lg:text-xl font-black leading-tight">{stats.pending}</span>
              <span className="text-[11px] font-bold">Pendentes</span>
            </button>

            <button
              onClick={() => setFilter("preparing")}
              className={`shrink-0 min-w-[5.5rem] px-3 py-2 sm:min-w-0 sm:p-3 rounded-xl lg:rounded-2xl font-bold text-xs transition-all flex flex-col items-center justify-center text-center ${
                filter === "preparing"
                  ? "bg-amber-500 text-white shadow-md shadow-amber-200/50 scale-[1.02]"
                  : "bg-white text-gray-700 border border-gray-200 hover:border-amber-400"
              }`}
            >
              <span className="text-lg lg:text-xl font-black leading-tight">{stats.preparing}</span>
              <span className="text-[11px] font-bold">Em Preparo</span>
            </button>

            <button
              onClick={() => setFilter("ready")}
              className={`shrink-0 min-w-[5.5rem] px-3 py-2 sm:min-w-0 sm:p-3 rounded-xl lg:rounded-2xl font-bold text-xs transition-all flex flex-col items-center justify-center text-center ${
                filter === "ready"
                  ? "bg-purple-600 text-white shadow-md shadow-purple-200/50 scale-[1.02]"
                  : "bg-white text-gray-700 border border-gray-200 hover:border-purple-300"
              }`}
            >
              <span className="text-lg lg:text-xl font-black leading-tight">{stats.ready}</span>
              <span className="text-[11px] font-bold">Prontos</span>
            </button>

            <button
              onClick={() => setFilter("out_for_delivery")}
              className={`shrink-0 min-w-[5.5rem] px-3 py-2 sm:min-w-0 sm:p-3 rounded-xl lg:rounded-2xl font-bold text-xs transition-all flex flex-col items-center justify-center text-center ${
                filter === "out_for_delivery"
                  ? "bg-blue-600 text-white shadow-md shadow-blue-200/50 scale-[1.02]"
                  : "bg-white text-gray-700 border border-gray-200 hover:border-blue-300"
              }`}
            >
              <span className="text-lg lg:text-xl font-black leading-tight">{stats.out_for_delivery}</span>
              <span className="text-[11px] font-bold">Em Rota</span>
            </button>

            <button
              onClick={() => setFilter("delivered")}
              className={`shrink-0 min-w-[5.5rem] px-3 py-2 sm:min-w-0 sm:p-3 rounded-xl lg:rounded-2xl font-bold text-xs transition-all flex flex-col items-center justify-center text-center ${
                filter === "delivered"
                  ? "bg-emerald-600 text-white shadow-md shadow-emerald-200/50 scale-[1.02]"
                  : "bg-white text-gray-700 border border-gray-200 hover:border-emerald-300"
              }`}
            >
              <span className="text-lg lg:text-xl font-black leading-tight">{stats.delivered}</span>
              <span className="text-[11px] font-bold">Entregues</span>
            </button>

            <button
              onClick={() => setFilter("cancelled")}
              className={`shrink-0 min-w-[5.5rem] px-3 py-2 sm:min-w-0 sm:p-3 rounded-xl lg:rounded-2xl font-bold text-xs transition-all flex flex-col items-center justify-center text-center ${
                filter === "cancelled"
                  ? "bg-rose-600 text-white shadow-md shadow-rose-200/50 scale-[1.02]"
                  : "bg-white text-gray-700 border border-gray-200 hover:border-rose-300"
              }`}
            >
              <span className="text-lg lg:text-xl font-black leading-tight">{stats.cancelled}</span>
              <span className="text-[11px] font-bold">Cancelados</span>
            </button>
          </div>

          {isOffline && (
            <div
              role="status"
              className="mb-3 lg:mb-6 p-3 lg:p-4 bg-amber-50 border border-amber-300 rounded-xl lg:rounded-2xl flex items-center gap-3 text-amber-900 shadow-none lg:shadow-sm"
            >
              <WifiOff className="h-5 w-5 shrink-0 text-amber-700" aria-hidden="true" />
              <p className="font-semibold text-xs lg:text-sm">
                Você está offline. As atualizações automáticas estão pausadas e serão retomadas assim que a conexão voltar.
              </p>
            </div>
          )}

          {loadError && (
            <div
              role="alert"
              className="mb-3 lg:mb-6 p-3 lg:p-4 bg-rose-50 border border-rose-200 rounded-xl lg:rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-rose-700 shadow-none lg:shadow-sm"
            >
              <div className="flex items-start sm:items-center gap-3 min-w-0">
                <AlertTriangle className="h-5 w-5 shrink-0 text-rose-700 mt-0.5 sm:mt-0" aria-hidden="true" />
                <p className="font-semibold text-sm">{loadError}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleRefresh}
                  disabled={isRefreshing}
                  className="border-rose-300 bg-white hover:bg-rose-100 text-rose-700 font-bold rounded-lg lg:rounded-xl h-10 lg:h-8"
                >
                  Tentar novamente
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setLoadError(null)}
                  className="text-rose-700 hover:text-rose-900 hover:bg-rose-100 font-semibold rounded-lg lg:rounded-xl h-10 lg:h-8 px-2.5"
                  aria-label="Dispensar aviso de erro"
                >
                  Dispensar
                </Button>
              </div>
            </div>
          )}

          {/* LISTA DE PEDIDOS */}
          {loadError && orders.length === 0 ? null : filteredOrders.length === 0 ? (
            <div className="text-center px-3 py-8 lg:py-20 bg-white rounded-xl lg:rounded-3xl border lg:border-2 border-dashed border-gray-200">
              <ShoppingBag className="h-8 w-8 lg:h-16 lg:w-16 text-gray-300 mx-auto mb-2 lg:mb-4" />
              <h3 className="text-sm lg:text-xl font-bold text-gray-500">Nenhum pedido encontrado nesta seção</h3>
              <p className="text-xs lg:text-sm text-gray-400 mt-1">Quando novos pedidos chegarem, eles aparecerão aqui instantaneamente.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 lg:gap-6">
              {filteredOrders.map((order) => {
                const currentStatus = (order.status as any) || "pending"
                const cfg = statusConfig[currentStatus] || statusConfig.pending
                const StatusIcon = cfg.icon
                const isDelivery = !isPickupDeliveryType(order.deliveryType)
                const orderLabel = order.orderNumber || order.id.slice(-4).toUpperCase()
                const whatsappUrl = getWhatsAppUrl(order.customerPhone, order.customerName, order.orderNumber)
                const wazeUrl = isDelivery ? buildWazeNavigationUrl(order) : null
                const wantsCutlery = Boolean(
                  order.metadata?.wantsCutlery ?? (order as any).wantsCutlery ?? (order as any).wants_cutlery
                )

                return (
                  <Card
                    key={order.id}
                    className={`border border-gray-200/80 py-0 gap-0 lg:py-6 lg:gap-6 shadow-none lg:shadow-sm overflow-hidden rounded-xl lg:rounded-3xl transition-all hover:shadow-md ${cfg.borderColor} border-l-4 lg:border-l-[10px] bg-white`}
                  >
                    {/* Header do Pedido */}
                    <div className={`p-3 md:p-6 ${cfg.bgColor} border-b border-gray-100`}>
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 lg:gap-4">
                        <div className="flex items-start gap-4 min-w-0">
                          <div className={`hidden lg:flex h-12 w-12 rounded-2xl items-center justify-center ${cfg.badgeBg} shadow-sm shrink-0 mt-0.5`}>
                            <StatusIcon className="h-6 w-6" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5 lg:gap-2">
                              <h3 className="text-base lg:text-2xl font-black text-gray-900 leading-tight">
                                Pedido #{order.orderNumber || String(order.id || "").slice(0, 5)}
                              </h3>
                              <Badge className={`${cfg.badgeBg} border-none font-bold text-xs uppercase px-2.5 py-0.5`}>
                                {cfg.label}
                              </Badge>

                              {/* Badge de Modalidade (Entrega vs Retirada) */}
                              {isDelivery ? (
                                <Badge className="bg-blue-100 text-blue-800 border border-blue-200 font-bold gap-1 text-xs">
                                  <Bike className="h-3.5 w-3.5" /> Entrega
                                </Badge>
                              ) : (
                                <Badge className="bg-purple-100 text-purple-800 border border-purple-200 font-bold gap-1 text-xs">
                                  <Store className="h-3.5 w-3.5" /> Balcão / Retirada
                                </Badge>
                              )}

                              {/* Badge de Talheres Descartáveis */}
                              {wantsCutlery ? (
                                <Badge className="bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold gap-1 text-xs">
                                  <Utensils className="h-3.5 w-3.5" /> Com Talheres
                                </Badge>
                              ) : (
                                <Badge variant="outline" className="text-gray-400 border-gray-300 font-medium gap-1 text-xs">
                                  <Utensils className="h-3.5 w-3.5 opacity-40" /> Sem Talheres
                                </Badge>
                              )}

                              {/* Badge de Cupom de Desconto */}
                              {(order.couponCode || (order.discountAmount ?? 0) > 0) && (
                                <Badge className="bg-emerald-100 text-emerald-800 border-2 border-emerald-300 font-black gap-1.5 text-xs px-2.5 py-0.5 shadow-xs">
                                  <Ticket className="h-3.5 w-3.5 text-emerald-600" />
                                  Cupom: {order.couponCode || "Aplicado"} (-R$ {Number(order.discountAmount || 0).toFixed(2).replace('.', ',')})
                                </Badge>
                              )}
                            </div>

                            <p className="text-xs lg:text-sm text-gray-600 font-medium mt-1">
                              Horário: <span className="font-bold text-gray-900">{new Date(order.createdAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}</span>
                              {" • "}
                              Cliente: <span className="font-bold text-gray-900">{order.customerName}</span>
                            </p>
                          </div>
                        </div>

                        {/* Ações de Status e Utilitários */}
                        <div className="flex flex-wrap items-center gap-2">
                          {order.status !== "delivered" && (order.status as any) !== "cancelled" && (
                            <>
                              {order.status === "pending" && (
                                <Button
                                  size="sm"
                                  onClick={() => handleStatusChange(order.id, "preparing")}
                                  disabled={updatingId === order.id}
                                  className="bg-[#E3A008] hover:bg-[#B87F00] text-[#1F1B16] font-bold rounded-lg lg:rounded-xl gap-1.5 shadow-none lg:shadow-sm h-10 lg:h-9 flex-1 lg:flex-none"
                                >
                                  <ChefHat className="h-4 w-4" /> Iniciar Preparo
                                </Button>
                              )}

                              {order.status === "preparing" && (
                                <Button
                                  size="sm"
                                  onClick={() => handleStatusChange(order.id, "ready")}
                                  disabled={updatingId === order.id}
                                  className="bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-lg lg:rounded-xl gap-1.5 shadow-none lg:shadow-sm h-10 lg:h-9 flex-1 lg:flex-none"
                                >
                                  <CheckCircle2 className="h-4 w-4" /> Marcar Pronto
                                </Button>
                              )}

                              {order.status === "ready" && (
                                <>
                                  {isDelivery ? (
                                    <Button
                                      size="sm"
                                      onClick={() => handleStatusChange(order.id, "out_for_delivery")}
                                      disabled={updatingId === order.id}
                                      className="bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg lg:rounded-xl gap-1.5 shadow-none lg:shadow-sm h-10 lg:h-9 flex-1 lg:flex-none"
                                    >
                                      <Bike className="h-4 w-4" /> Despachar (Em Rota)
                                    </Button>
                                  ) : (
                                    <Button
                                      size="sm"
                                      onClick={() => handleStatusChange(order.id, "delivered")}
                                      disabled={updatingId === order.id}
                                      className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg lg:rounded-xl gap-1.5 shadow-none lg:shadow-sm h-10 lg:h-9 flex-1 lg:flex-none"
                                    >
                                      <CheckCircle className="h-4 w-4" /> Cliente Retirou
                                    </Button>
                                  )}
                                </>
                              )}

                              {(order.status as any) === "out_for_delivery" && (
                                <Button
                                  size="sm"
                                  onClick={() => handleStatusChange(order.id, "delivered")}
                                  disabled={updatingId === order.id}
                                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg lg:rounded-xl gap-1.5 shadow-none lg:shadow-sm h-10 lg:h-9 flex-1 lg:flex-none"
                                >
                                  <CheckCircle className="h-4 w-4" /> Confirmar Entrega
                                </Button>
                              )}

                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  setPendingConfirm({
                                    type: "cancel",
                                    orderId: order.id,
                                    orderNumber: order.orderNumber,
                                  })
                                }
                                disabled={updatingId === order.id}
                                className="text-rose-600 border-rose-200 hover:bg-rose-50 font-bold rounded-lg lg:rounded-xl gap-1 h-10 lg:h-9"
                              >
                                <XCircle className="h-4 w-4" /> Cancelar
                              </Button>
                            </>
                          )}

                          {/* Botão Imprimir Comanda Térmica */}
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handlePrintReceipt(order)}
                            className="border-gray-200 hover:border-[#E3A008] hover:bg-amber-50 text-gray-700 font-bold rounded-lg lg:rounded-xl gap-1.5 h-10 lg:h-9"
                            title="Imprimir comanda térmica do pedido"
                          >
                            <Printer className="h-4 w-4 text-[#C1440E]" />
                            <span className="hidden sm:inline">Comanda</span>
                          </Button>

                          {/* Excluir Registro */}
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() =>
                              setPendingConfirm({
                                type: "delete",
                                orderId: order.id,
                                orderNumber: order.orderNumber,
                              })
                            }
                            className="text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg lg:rounded-xl h-10 w-10 lg:h-9 lg:w-9 p-0"
                            title="Excluir Registro"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>

                    {/* Conteúdo do Pedido */}
                    <CardContent className="p-3 lg:p-6 bg-white">
                      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-8">
                        {/* Coluna de Itens */}
                        <div className="lg:col-span-2 space-y-3 lg:space-y-6">
                          <div>
                            <h4 className="text-xs font-black text-gray-400 uppercase tracking-wider mb-2 lg:mb-3 flex items-center gap-2">
                              <ShoppingBag className="h-3.5 w-3.5 text-[#E3A008]" /> Itens do Pedido ({(order.items || []).length})
                            </h4>
                            <div className="space-y-2 lg:space-y-3">
                              {(order.items || []).map((item, idx) => {
                                const basePrice = Number(item.price || 0)
                                const adicsTotal = getItemAdicionaisTotal(item)
                                const itemUnitTotal = getItemUnitTotal(item)
                                const itemTotal = getItemTotal(item)
                                const hasAdicionais = Boolean(item.adicionais && item.adicionais.length > 0)

                                return (
                                  <div
                                    key={idx}
                                    className="p-2.5 lg:p-4 rounded-lg lg:rounded-2xl bg-white border border-gray-200 shadow-none lg:shadow-xs hover:border-amber-300 transition-all space-y-2 lg:space-y-3"
                                  >
                                    <div className="flex items-start justify-between gap-3">
                                      <div className="flex gap-3 min-w-0">
                                        <div className="h-9 w-9 lg:h-10 lg:w-10 bg-amber-50 rounded-lg lg:rounded-xl flex items-center justify-center font-black text-[#C1440E] border border-amber-200 text-sm shrink-0">
                                          {item.quantity}x
                                        </div>
                                        <div className="min-w-0">
                                          <p className="font-black text-gray-900 text-sm lg:text-base leading-snug">{item.name}</p>
                                          <div className="flex flex-wrap items-center gap-1.5 mt-1">
                                            <span className="text-[11px] font-bold text-gray-500 bg-gray-100 px-2 py-0.5 rounded-md">
                                              Base: R$ {basePrice.toFixed(2).replace('.', ',')}
                                            </span>
                                            {item.pastaType && (
                                              <span className="inline-block bg-amber-100 text-[#C1440E] text-[11px] font-extrabold px-2 py-0.5 rounded-md uppercase">
                                                Massa: {item.pastaType}
                                              </span>
                                            )}
                                          </div>
                                        </div>
                                      </div>

                                      <div className="text-right shrink-0">
                                        <p className="font-black text-[#C1440E] text-base lg:text-lg">
                                          R$ {itemTotal.toFixed(2).replace('.', ',')}
                                        </p>
                                        {hasAdicionais && (
                                          <p className="text-[10px] font-semibold text-gray-400">
                                            {item.quantity > 1 ? `${item.quantity}x ` : ""}
                                            (R$ {itemUnitTotal.toFixed(2).replace('.', ',')} un.)
                                          </p>
                                        )}
                                      </div>
                                    </div>

                                    {/* Bloco Destaque de Adicionais */}
                                    {hasAdicionais && (
                                      <div className="bg-amber-50/70 rounded-lg lg:rounded-xl p-2 lg:p-3 border border-amber-200/70">
                                        <div className="flex flex-wrap lg:flex-nowrap items-center justify-between gap-x-2 text-[11px] font-black text-amber-900 uppercase tracking-wider mb-2">
                                          <span className="flex items-center gap-1.5">
                                            <Sparkles className="h-3.5 w-3.5 text-[#E3A008]" />
                                            Adicionais do Item ({item.adicionais.length})
                                          </span>
                                          <span className="text-[#C1440E] font-bold text-xs">
                                            Total Adicionais: + R$ {(adicsTotal * item.quantity).toFixed(2).replace('.', ',')}
                                          </span>
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                          {item.adicionais.map((ad: any, aIdx: number) => {
                                            const adPrice = getAdicionalPrice(ad)
                                            const adQty = Number(ad.quantity || 1)
                                            const adSubtotal = adPrice * adQty

                                            return (
                                              <div
                                                key={aIdx}
                                                className="flex items-center justify-between bg-white px-2.5 py-1.5 rounded-lg border border-amber-100 text-xs shadow-2xs"
                                              >
                                                <div className="flex items-center gap-1.5 min-w-0 pr-2">
                                                  <span className="bg-amber-100 text-[#C1440E] font-black px-1.5 py-0.5 rounded text-[10px] shrink-0">
                                                    {adQty}x
                                                  </span>
                                                  <span className="font-bold text-gray-800 truncate">
                                                    {ad.name || ad.nome}
                                                  </span>
                                                </div>
                                                <span className="font-extrabold text-emerald-700 text-xs shrink-0">
                                                  {adPrice > 0 ? (
                                                    <>+ R$ {adSubtotal.toFixed(2).replace('.', ',')}</>
                                                  ) : (
                                                    <span className="text-gray-400 font-medium text-[10px]">Incluso</span>
                                                  )}
                                                </span>
                                              </div>
                                            )
                                          })}
                                        </div>
                                      </div>
                                    )}

                                    {item.notes && (
                                      <div className="text-xs text-amber-800 italic bg-amber-50 px-3 py-1.5 rounded-lg border border-amber-200/80 flex items-center gap-1.5">
                                        <FileText className="h-3 w-3 text-amber-600 shrink-0" />
                                        <span>Obs do item: {item.notes}</span>
                                      </div>
                                    )}
                                  </div>
                                )
                              })}
                            </div>
                          </div>

                          {/* Observações Gerais do Pedido */}
                          {order.notes && (
                            <div className="p-3 lg:p-4 rounded-xl lg:rounded-2xl bg-amber-50/60 border border-amber-200">
                              <h4 className="text-xs font-black text-[#C1440E] uppercase tracking-wider mb-1.5 flex items-center gap-2">
                                <FileText className="h-3.5 w-3.5" /> Observações do Cliente
                              </h4>
                              <p className="text-sm text-gray-800 font-medium whitespace-pre-wrap">{order.notes}</p>
                            </div>
                          )}
                        </div>

                        {/* Coluna do Cliente e Entrega */}
                        <div className="space-y-3 lg:space-y-6">
                          <div>
                            <h4 className="text-xs font-black text-gray-400 uppercase tracking-wider mb-2 lg:mb-3 flex items-center gap-2">
                              <User className="h-3.5 w-3.5 text-[#E3A008]" /> Cliente e Destino
                            </h4>
                            <div className="space-y-3 lg:space-y-4 bg-gray-50/80 p-3 lg:p-4 rounded-xl lg:rounded-2xl border border-gray-100">
                              {/* Telefone e WhatsApp Direto */}
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-3 min-w-0">
                                  <div className="h-8 w-8 lg:h-10 lg:w-10 rounded-lg lg:rounded-xl bg-white border border-gray-200 flex items-center justify-center text-gray-500 shrink-0">
                                    <Phone className="h-4 w-4" />
                                  </div>
                                  <div className="min-w-0">
                                    <p className="text-[10px] text-gray-400 font-bold uppercase">Telefone</p>
                                    <p className="font-bold text-gray-900 text-sm break-words">{order.customerPhone}</p>
                                  </div>
                                </div>

                                {whatsappUrl && (
                                  <a
                                    href={whatsappUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-10 lg:min-h-9 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-lg lg:rounded-xl transition-all shadow-sm shrink-0 print:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
                                    title="Conversar direto no WhatsApp"
                                    aria-label={`Conversar no WhatsApp com ${order.customerName || "cliente"} sobre o pedido #${orderLabel}`}
                                  >
                                    <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>WhatsApp</span>
                                  </a>
                                )}
                              </div>

                              {/* Endereço de Entrega */}
                              <div className="flex flex-col xl:flex-row xl:items-start justify-between gap-2.5">
                                <div className="flex items-start gap-3 min-w-0 flex-1">
                                  <div className="h-8 w-8 lg:h-10 lg:w-10 rounded-lg lg:rounded-xl bg-white border border-gray-200 flex items-center justify-center text-gray-500 shrink-0 mt-0.5">
                                    <MapPin className="h-4 w-4" />
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <p className="text-[10px] text-gray-400 font-bold uppercase">
                                      {isDelivery ? "Endereço de Entrega" : "Local de Retirada"}
                                    </p>
                                    <p className="font-bold text-gray-900 text-sm leading-snug break-words">
                                      {isDelivery ? order.address || "Endereço não informado" : "Retirada no Balcão da Loja"}
                                    </p>
                                  </div>
                                </div>

                                {isDelivery && wazeUrl && (
                                  <a
                                    href={wazeUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 min-h-10 lg:min-h-9 bg-sky-700 hover:bg-sky-800 text-white text-xs font-bold rounded-lg lg:rounded-xl transition-all shadow-sm shrink-0 self-start print:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2"
                                    title={`Abrir endereço do pedido #${orderLabel} no Waze`}
                                    aria-label={`Abrir endereço do pedido #${orderLabel} no Waze`}
                                  >
                                    <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>Waze</span>
                                  </a>
                                )}
                              </div>

                              {/* Forma de Pagamento */}
                              <div className="flex items-center gap-3">
                                <div className="h-8 w-8 lg:h-10 lg:w-10 rounded-lg lg:rounded-xl bg-white border border-gray-200 flex items-center justify-center text-gray-500 shrink-0">
                                  <CreditCard className="h-4 w-4" />
                                </div>
                                <div>
                                  <p className="text-[10px] text-gray-400 font-bold uppercase">Forma de Pagamento</p>
                                  <p className="font-bold text-gray-900 uppercase text-sm">{order.paymentMethod || "Não informado"}</p>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Totais Financeiros */}
                          {(() => {
                            const itemsSubtotal = (order.items || []).reduce(
                              (sum, it) => sum + getItemTotal(it),
                              0
                            )
                            const deliveryFee = isPickupDeliveryType(order.deliveryType)
                              ? 0
                              : Number(order.metadata?.delivery_fee ?? order.metadata?.deliveryFee ?? Math.max(0, order.total - itemsSubtotal + (order.discountAmount || 0)))
                            const hasCoupon = Boolean(order.couponCode || (order.discountAmount ?? 0) > 0)

                            return (
                              <div className="pt-3 lg:pt-4 border-t border-gray-200 space-y-2 lg:space-y-3">
                                {/* Banner de Cupom de Desconto */}
                                {hasCoupon && (
                                  <div className="p-2.5 lg:p-3 rounded-xl lg:rounded-2xl bg-emerald-50 border lg:border-2 border-emerald-200 text-emerald-900 flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                      <div className="h-8 w-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                                        <Ticket className="h-4 w-4" />
                                      </div>
                                      <div>
                                        <p className="text-[10px] font-black uppercase tracking-wider text-emerald-700">Cupom de Desconto Ativo</p>
                                        <p className="font-black text-sm text-emerald-950 uppercase">{order.couponCode || "DESCONTO APLICADO"}</p>
                                      </div>
                                    </div>
                                    <span className="text-base font-black text-emerald-700">
                                      - R$ {Number(order.discountAmount || 0).toFixed(2).replace('.', ',')}
                                    </span>
                                  </div>
                                )}

                                <div className="space-y-1.5 text-sm bg-gray-50/80 p-3 lg:p-3.5 rounded-xl lg:rounded-2xl border border-gray-100">
                                  <div className="flex items-center justify-between">
                                    <span className="text-gray-600 font-semibold">Subtotal dos Itens</span>
                                    <span className="font-bold text-gray-900">
                                      R$ {itemsSubtotal.toFixed(2).replace('.', ',')}
                                    </span>
                                  </div>

                                  <div className="flex items-center justify-between text-xs">
                                    <span className="text-gray-500 font-semibold">
                                      {isPickupDeliveryType(order.deliveryType) ? "Retirada no Balcão" : "Taxa de Entrega"}
                                    </span>
                                    <span className="font-bold text-gray-900">
                                      {deliveryFee > 0 ? `R$ ${deliveryFee.toFixed(2).replace('.', ',')}` : "Grátis"}
                                    </span>
                                  </div>

                                  {hasCoupon && (
                                    <div className="flex items-center justify-between text-xs text-emerald-700 font-bold">
                                      <span>Desconto do Cupom ({order.couponCode || "Cupom"})</span>
                                      <span>- R$ {Number(order.discountAmount || 0).toFixed(2).replace('.', ',')}</span>
                                    </div>
                                  )}
                                </div>

                                <div className="flex items-center justify-between p-3 lg:p-3.5 rounded-xl lg:rounded-2xl bg-amber-50 bg-none lg:bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200">
                                  <div>
                                    <span className="text-xs font-black text-gray-500 uppercase tracking-wider block">Total a Pagar</span>
                                    <span className="text-sm font-bold text-gray-700">{order.paymentMethod?.toUpperCase()}</span>
                                  </div>
                                  <span className="text-2xl lg:text-3xl font-black text-[#C1440E] tabular-nums">
                                    R$ {Number(order.total || 0).toFixed(2).replace('.', ',')}
                                  </span>
                                </div>
                              </div>
                            )
                          })()}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )}
        </div>
      </main>

      <AlertDialog
        open={Boolean(pendingConfirm)}
        onOpenChange={(open) => {
          if (!open) setPendingConfirm(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pendingConfirm?.type === "delete"
                ? "Excluir pedido permanentemente?"
                : "Cancelar pedido?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {pendingConfirm?.type === "delete"
                ? "Tem certeza que deseja DELETAR este pedido permanentemente?"
                : `Deseja realmente cancelar o pedido #${pendingConfirm?.orderNumber ?? ""}?`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Voltar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmAction}
              className="bg-rose-600 hover:bg-rose-700 text-white"
            >
              {pendingConfirm?.type === "delete" ? "Deletar pedido" : "Cancelar pedido"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Regras CSS Globais para Impressão de Comanda Térmica 80mm */}
      <style>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          #thermal-receipt,
          #thermal-receipt * {
            visibility: visible !important;
          }
          #thermal-receipt {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 80mm !important;
            margin: 0 !important;
            padding: 8px !important;
            display: block !important;
            background: white !important;
            color: black !important;
          }
        }
      `}</style>
    </div>
  )
}
