"use client"

import { appToast } from "@/lib/app-toast"

import { useEffect, useState, useRef } from "react"
import { usePathname, useRouter } from "next/navigation"
import { useAuth } from "@/lib/auth-context"
import { isAdmin as checkIsAdmin } from "@/lib/supabase/admin"
import { getSupabaseBrowserClient } from "@/lib/supabase/client"
import { storeStatusManager, StoreStatus } from "@/lib/store-status-manager"
import {
  AdminHeaderSearchProvider,
  useAdminHeaderSearchState,
} from "@/components/admin/admin-header-search-context"
import { ADMIN_LAYOUT_SCOPE, AdminAuras, AdminSkeleton } from "@/components/admin/admin-kit"
import { AdminTabBar } from "@/components/admin/admin-tab-bar"
import { AdminMobileHeader } from "@/components/admin/admin-mobile-header"
import { AdminStoreSheetHost } from "@/components/admin/admin-store-sheets"
import { ADMIN_OWN_HEADER_ROUTES } from "@/components/admin/admin-nav"
import { AdminDesktopAuras } from "@/components/admin/admin-desktop-kit"
import {
  AdminDesktopShellSkeleton,
  AdminDesktopSidebar,
  AdminDesktopTopbar,
} from "@/components/admin/admin-desktop-shell"
import { AdminDesktopStoreModalHost } from "@/components/admin/admin-desktop-store-modals"

// Abaixo de 1024px a navegação é a barra flutuante (components/admin/admin-tab-bar.tsx)
// e as demais telas ficam na tela "Mais" (app/admin/mais). Config em components/admin/admin-nav.ts.
// A partir de 1024px: barra lateral recolhida (80) que abre por cima do conteúdo
// (components/admin/admin-desktop-shell.tsx, 12 itens na ordem de ADMIN_DESKTOP_NAV).

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <AdminHeaderSearchProvider>
      <AdminLayoutContent>{children}</AdminLayoutContent>
    </AdminHeaderSearchProvider>
  )
}

function AdminLayoutContent({
  children,
}: {
  children: React.ReactNode
}) {
  const { user, loading, signOut } = useAuth()
  const router = useRouter()
  const pathname = usePathname()
  const {
    config: searchConfig,
    query: searchQuery,
    setQuery: setSearchQuery,
  } = useAdminHeaderSearchState()

  const [isAdmin, setIsAdmin] = useState(false)
  const [checkingAuth, setCheckingAuth] = useState(true)
  const [storeStatus, setStoreStatus] = useState<StoreStatus | null>(null)
  // Popup da loja no mobile (bottom sheet)
  const [storeSheetOpen, setStoreSheetOpen] = useState(false)
  // Popup da loja no desktop (modal 880): topbar "Horários" e barra lateral "Horários & Entrega"
  const [desktopStoreOpen, setDesktopStoreOpen] = useState(false)
  const [pendingCount, setPendingCount] = useState(0)
  const processedOrdersRef = useRef<Set<string>>(new Set())
  const isPlayingAudioRef = useRef(false)
  const audioQueueRef = useRef(0)

  // Destravamento automático do áudio na primeira interação do usuário (sem botão visível)
  useEffect(() => {
    localStorage.removeItem("admin-audio-enabled")

    const unlockAudio = () => {
      try {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext
        if (AudioCtx) {
          const ctx = new AudioCtx()
          if (ctx.state === "suspended") {
            ctx.resume()
          }
        }
        // Áudio curto mudo para liberar política de autoplay no navegador
        const dummy = new Audio("data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA")
        dummy.volume = 0.01
        dummy.play().catch(() => {})
      } catch (err) {
        // Silencioso
      }
      window.removeEventListener("pointerdown", unlockAudio)
      window.removeEventListener("keydown", unlockAudio)
      window.removeEventListener("touchstart", unlockAudio)
      window.removeEventListener("click", unlockAudio)
    }

    window.addEventListener("pointerdown", unlockAudio, { passive: true })
    window.addEventListener("keydown", unlockAudio, { passive: true })
    window.addEventListener("touchstart", unlockAudio, { passive: true })
    window.addEventListener("click", unlockAudio, { passive: true })

    return () => {
      window.removeEventListener("pointerdown", unlockAudio)
      window.removeEventListener("keydown", unlockAudio)
      window.removeEventListener("touchstart", unlockAudio)
      window.removeEventListener("click", unlockAudio)
    }
  }, [])

  // Tocar som 3 vezes em sequência (tanan, tanan, tanan) com ~300ms de pausa
  const playThreeTimesSequence = async () => {
    const playOnce = () =>
      new Promise<void>((resolve) => {
        try {
          const audio = new Audio("/sounds/new_order.mp3")
          audio.volume = 1.0
          audio.onended = () => resolve()
          audio.onerror = () => {
            resolve()
          }
          const p = audio.play()
          if (p !== undefined) {
            p.catch(() => resolve())
          }
        } catch {
          resolve()
        }
      })

    try {
      if ("vibrate" in navigator) {
        navigator.vibrate([400, 200, 400, 200, 400])
      }
      for (let i = 0; i < 3; i++) {
        await playOnce()
        if (i < 2) {
          await new Promise((r) => setTimeout(r, 300))
        }
      }
    } catch {
      // Silencioso
    }
  }

  // Fila de áudio concorrente segura (evita sobreposição se 2 pedidos chegarem juntos)
  const triggerOrderAlert = async () => {
    audioQueueRef.current += 1
    if (isPlayingAudioRef.current) return
    isPlayingAudioRef.current = true
    while (audioQueueRef.current > 0) {
      audioQueueRef.current -= 1
      await playThreeTimesSequence()
    }
    isPlayingAudioRef.current = false
  }

  // Gerenciador de alertas repetidos do Bark (iOS) a cada 60s enquanto o pedido for 'pending' (máx 5x)
  const pendingBarkOrdersRef = useRef<Map<string, { attempts: number; lastSent: number }>>(new Map())

  const triggerBarkPendingOrder = async (orderId: string) => {
    const item = pendingBarkOrdersRef.current.get(orderId)
    if (item) {
      item.lastSent = Date.now()
    }
    try {
      const res = await fetch("/api/bark", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ action: "notify", orderId }),
      })
      const data = await res.json().catch(() => ({}))
      const nextAttempts = Math.max((item?.attempts || 0) + 1, Number(data.attempt || 0))
      if (data.skipped || nextAttempts >= 5 || res.status === 401 || res.status === 403 || res.status === 404) {
        pendingBarkOrdersRef.current.delete(orderId)
      } else if (item) {
        item.attempts = nextAttempts
        item.lastSent = Date.now()
      }
    } catch (err) {
      if (item) {
        item.attempts = (item.attempts || 0) + 1
        item.lastSent = Date.now()
        if (item.attempts >= 5) {
          pendingBarkOrdersRef.current.delete(orderId)
        }
      }
      console.warn("[BarkWatchdog] Falha ao disparar Bark para pedido pendente:", orderId, err)
    }
  }

  // Intervalo do Bark Watchdog a cada 60 segundos
  useEffect(() => {
    if (!isAdmin) return

    // Carregar pedidos atualmente pendentes no banco
    const initPendingOrders = async () => {
      try {
        const sb = getSupabaseBrowserClient()
        const { data } = await sb
          .from("orders")
          .select("id, status, metadata")
          .eq("status", "pending")
          .limit(20)

        if (data) {
          data.forEach((o: any) => {
            const attempts = Number(o.metadata?.bark_attempts || 0)
            if (attempts < 5) {
              pendingBarkOrdersRef.current.set(o.id, {
                attempts,
                lastSent: Date.now(),
              })
            }
          })
        }
      } catch (err) {
        console.warn("[BarkWatchdog] Falha ao pré-carregar pedidos pendentes:", err)
      }
    }
    initPendingOrders()

    const interval = setInterval(() => {
      const now = Date.now()
      pendingBarkOrdersRef.current.forEach((info, orderId) => {
        if (info.attempts >= 5) {
          pendingBarkOrdersRef.current.delete(orderId)
          return
        }
        // Dispara se passou pelo menos 55 segundos desde o último envio
        if (now - info.lastSent >= 55000) {
          triggerBarkPendingOrder(orderId)
        }
      })
    }, 15000) // Checa a cada 15s para precisão do intervalo de 60s

    return () => clearInterval(interval)
  }, [isAdmin])

  // Listener global do Supabase Realtime para novos pedidos (ativo em qualquer tela do admin)
  useEffect(() => {
    if (!isAdmin) return

    let supabase: any
    try {
      supabase = getSupabaseBrowserClient()
    } catch {
      return
    }

    // Pré-carrega IDs de pedidos confirmados existentes para não disparar som em pedidos antigos
    // (pedidos em 'awaiting_payment' NÃO são pré-carregados, para tocar quando o PIX for pago)
    const preloadExistingOrders = async () => {
      try {
        const { data } = await supabase
          .from("orders")
          .select("id")
          .in("status", ["pending", "preparing", "ready"])
          .limit(100)
        if (data) {
          data.forEach((o: any) => processedOrdersRef.current.add(o.id))
        }
      } catch {
        // Silencioso
      }
    }
    preloadExistingOrders()

    const channel = supabase
      .channel("admin-global-new-orders")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "orders",
        },
        (payload: any) => {
          const newOrder = payload.new
          if (!newOrder?.id) return

          const orderId = newOrder.id
          const status = newOrder.status

          // Já tocou som para este pedido -> deduplicar
          if (processedOrdersRef.current.has(orderId)) return

          // Pedido cancelado ou ainda aguardando pagamento do PIX -> NÃO toca
          if (status === "awaiting_payment" || status === "cancelled") return

          // Toca apenas quando o pedido é confirmado:
          // 1. Dinheiro / Cartão na entrega (INSERT com status 'pending')
          // 2. PIX aceito e pago (UPDATE com status passando para 'preparing' ou 'pending')
          // Gerenciamento da fila anti-perda do Bark:
          if (status === "pending") {
            if (!pendingBarkOrdersRef.current.has(orderId)) {
              pendingBarkOrdersRef.current.set(orderId, {
                attempts: 1,
                lastSent: Date.now(),
              })
              // Dispara alarme crítico Bark imediatamente no primeiro instante
              triggerBarkPendingOrder(orderId)
            }
          } else {
            // Pedido foi aceito, em preparo, cancelado ou entregue -> cancela repetição do Bark
            pendingBarkOrdersRef.current.delete(orderId)
          }

          if (status === "pending" || status === "preparing") {
            processedOrdersRef.current.add(orderId)
            triggerOrderAlert()
          }
        }
      )
      .subscribe()

    return () => {
      if (supabase && channel) {
        supabase.removeChannel(channel)
      }
    }
  }, [isAdmin])

  // Contador de pedidos pendentes (badge da aba Pedidos no mobile)
  useEffect(() => {
    if (!isAdmin) return
    let supabase: any
    try {
      supabase = getSupabaseBrowserClient()
    } catch {
      return
    }
    let active = true
    const load = async () => {
      try {
        const { count } = await supabase
          .from("orders")
          .select("id", { count: "exact", head: true })
          .eq("status", "pending")
        if (active) setPendingCount(count || 0)
      } catch {
        // Silencioso
      }
    }
    load()
    const interval = setInterval(load, 20000)
    const channel = supabase
      .channel("admin-pending-badge")
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, load)
      .subscribe()
    return () => {
      active = false
      clearInterval(interval)
      supabase.removeChannel(channel)
    }
  }, [isAdmin])

  // Auth check centralizado para todo o portal /admin
  useEffect(() => {
    if (loading) return

    if (!user) {
      router.push("/login")
      return
    }

    checkIsAdmin(user.id).then((allowed) => {
      setCheckingAuth(false)
      if (allowed) {
        setIsAdmin(true)
      } else {
        appToast.error("Acesso negado", "Você não tem permissão para acessar o painel administrativo.")
        router.push("/")
      }
    })
  }, [user, loading, router])

  // Store status listener
  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const s = await storeStatusManager.getStatus()
        setStoreStatus(s)
      } catch (err) {
        console.error("Erro ao carregar status da loja:", err)
      }
    }

    fetchStatus()

    const onStatusChanged = (e: any) => {
      if (e.detail) {
        setStoreStatus(e.detail)
      } else {
        fetchStatus()
      }
    }

    window.addEventListener("store-status-changed", onStatusChanged)
    return () => {
      window.removeEventListener("store-status-changed", onStatusChanged)
    }
  }, [])

  if (loading || checkingAuth) {
    return (
      <>
        <div
          role="status"
          aria-busy="true"
          aria-label="Carregando painel administrativo"
          className={`lg:hidden relative min-h-screen ${ADMIN_LAYOUT_SCOPE}`}
        >
          <AdminAuras />
          <div className="relative flex flex-col gap-3 px-5 pt-[calc(16px+env(safe-area-inset-top))]">
            <AdminSkeleton className="h-3 w-36" />
            <AdminSkeleton className="h-8 w-28" />
            <AdminSkeleton className="h-[188px] w-full rounded-[28px]" />
            <div className="grid grid-cols-4 gap-2.5">
              {[0, 1, 2, 3].map((i) => (
                <AdminSkeleton key={i} className="h-[76px] rounded-[18px]" />
              ))}
            </div>
            <AdminSkeleton className="h-[76px] w-full rounded-[22px]" />
            <AdminSkeleton className="h-[200px] w-full rounded-[22px]" />
          </div>
        </div>
        <div className={`hidden lg:block lg:bg-[#F8F6F2] lg:font-[family-name:var(--font-admin)] ${ADMIN_LAYOUT_SCOPE}`}>
          <AdminDesktopAuras />
          <AdminDesktopShellSkeleton />
        </div>
      </>
    )
  }

  if (!isAdmin) {
    return null
  }

  const isStoreOpen = storeStatus?.isOpen ?? false
  const hasOwnMobileHeader = ADMIN_OWN_HEADER_ROUTES.includes(pathname)

  return (
    <div
      className={`flex h-screen overflow-hidden lg:bg-[#F8F6F2] lg:font-[family-name:var(--font-admin)] lg:text-[#1F1B16] lg:antialiased ${ADMIN_LAYOUT_SCOPE}`}
    >
      {/* Fundo "vidro claro": auras do mobile (< lg) e do desktop (>= lg) */}
      <AdminAuras className="lg:hidden" />
      <AdminDesktopAuras className="hidden lg:block" />

      {/* BARRA LATERAL DESKTOP (>= lg): recolhida 80, abre por cima no hover/foco */}
      <AdminDesktopSidebar
        pathname={pathname}
        pendingCount={pendingCount}
        email={user?.email}
        onOpenHours={() => setDesktopStoreOpen(true)}
        onSignOut={() => signOut()}
      />

      {/* ÁREA PRINCIPAL: CABEÇALHO MOBILE + CANVAS SCROLLÁVEL */}
      <div className="relative flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Header mobile (< lg) no estilo "vidro claro" */}
        <header className={`shrink-0 z-20 lg:hidden ${hasOwnMobileHeader ? "max-lg:hidden" : ""}`}>
          <AdminMobileHeader
            pathname={pathname}
            isStoreOpen={isStoreOpen}
            onOpenStoreSheet={() => setStoreSheetOpen(true)}
            searchConfig={searchConfig}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
          />
        </header>

        {/* Canvas de Conteúdo com Scroll Próprio. Desktop: conteúdo em x=128, margem direita 24. */}
        <main className="flex-1 overflow-y-auto pb-[calc(104px+env(safe-area-inset-bottom))] lg:pb-8 lg:pl-32 lg:pr-6 lg:pt-6">
          {/* Topbar desktop (dentro do conteúdo) */}
          <AdminDesktopTopbar
            isStoreOpen={isStoreOpen}
            storeLoading={storeStatus === null}
            onOpenHours={() => setDesktopStoreOpen(true)}
            email={user?.email}
            search={
              searchConfig
                ? {
                    placeholder: searchConfig.placeholder,
                    ariaLabel: searchConfig.ariaLabel,
                    value: searchQuery,
                    onChange: setSearchQuery,
                  }
                : null
            }
          />
          {children}
        </main>
      </div>

      {/* BARRA DE ABAS FLUTUANTE (< lg): Início, Pedidos, Cardápio, Caixa, Mais */}
      <AdminTabBar pendingCount={pendingCount} />

      {/* Popup da loja no mobile (status, entregas, taxa, horários) */}
      <AdminStoreSheetHost open={storeSheetOpen} onOpenChange={setStoreSheetOpen} />

      {/* Popup da loja no desktop (status, entregas, taxa, horários) */}
      <AdminDesktopStoreModalHost open={desktopStoreOpen} onOpenChange={setDesktopStoreOpen} />
    </div>
  )
}
