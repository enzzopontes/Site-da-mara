"use client"

import { useState, useEffect, useMemo, useRef } from "react"
import Link from "next/link"
import Image from "next/image"
import { usePathname } from "next/navigation"
import { useCart } from "@/lib/cart-context"
import { useAuth } from "@/lib/auth-context"
import { shouldShowMobileTabBar } from "@/lib/mobile-tab-routes"
import { storeStatusManager, type StoreStatus } from "@/lib/store-status-manager"
import { buildCartTagPath, CART_TAG_ROTATION_DEG, formatCartTagText } from "@/lib/b-home"

const DEFAULT_TAG_SIZE = { width: 212, height: 48 }

function BagIcon() {
  return (
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
      <path
        d="M5 7H19L20 19.5C20.08 20.33 19.43 21 18.6 21H5.4C4.57 21 3.92 20.33 4 19.5L5 7Z"
        stroke="var(--b-cream)"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M9 7V6C9 4.34 10.34 3 12 3C13.66 3 15 4.34 15 6V7"
        stroke="var(--b-cream)"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

interface CartTagBProps {
  text: string
  bottom: string
  busy: boolean
  onClick: (e: React.MouseEvent) => void
}

/** Etiqueta inclinada da sacola do redesign B (port de Batatop-app/components/CartBar.js). */
function CartTagB({ text, bottom, busy, onClick }: CartTagBProps) {
  const linkRef = useRef<HTMLAnchorElement>(null)
  const [size, setSize] = useState(DEFAULT_TAG_SIZE)

  useEffect(() => {
    const el = linkRef.current
    if (!el) return
    const update = () => {
      const width = el.offsetWidth
      const height = el.offsetHeight
      if (width <= 0 || height <= 0) return
      setSize((prev) =>
        Math.abs(prev.width - width) < 0.5 && Math.abs(prev.height - height) < 0.5 ? prev : { width, height },
      )
    }
    update()
    if (typeof ResizeObserver === "undefined") return
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const path = useMemo(
    () => buildCartTagPath(size.width, size.height, { tipWidth: 22, rightRadius: 12, tipRadius: 4 }),
    [size.width, size.height],
  )
  const label = busy ? "Verificando..." : text

  return (
    <div className="lg:hidden fixed right-[22px] z-[51] font-b-body" style={{ bottom }}>
      <div style={{ transform: `rotate(${CART_TAG_ROTATION_DEG}deg)` }}>
        <div className="b-tag-enter">
          <Link
            ref={linkRef}
            href="/checkout"
            onClick={onClick}
            aria-busy={busy}
            aria-label={`Ver sacola: ${text}`}
            className="b-press relative block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-b-ink focus-visible:ring-offset-2 rounded-xl"
            style={{ maxWidth: "calc(100vw - 44px)" }}
          >
            {path && (
              <svg
                aria-hidden="true"
                focusable="false"
                className="absolute left-0 top-0 overflow-visible"
                width={size.width}
                height={size.height + 6}
                viewBox={`0 0 ${size.width} ${size.height + 6}`}
              >
                <g transform="translate(0 3)">
                  <path d={path} fill="rgba(36, 18, 10, 0.18)" />
                </g>
                <path d={path} fill="var(--b-red)" />
                <circle cx={21} cy={size.height / 2} r={4.75} fill="var(--b-cream)" />
              </svg>
            )}
            <span className="relative flex min-h-12 min-w-[212px] items-center justify-center gap-2 py-3 pl-[38px] pr-[22px]">
              {busy ? (
                <span className="h-4 w-4 shrink-0 rounded-full border-2 border-white/40 border-t-white animate-spin" aria-hidden="true" />
              ) : (
                <BagIcon />
              )}
              {/* Texto "Ver sacola" só para leitores/testes e2e: o rótulo visível segue o do app */}
              <span className="sr-only">Ver sacola</span>
              <span className="truncate text-sm leading-[18px] font-black text-white">{label}</span>
            </span>
          </Link>
        </div>
      </div>
    </div>
  )
}

const hasLocalAuthToken = (): boolean => {
  if (typeof window === "undefined") return false
  try {
    const hasCookie = Boolean(
      document.cookie &&
        (document.cookie.includes("sb-") ||
          document.cookie.includes("supabase.auth.token"))
    )
    const hasStorage = Object.keys(localStorage).some(
      (k) => k.startsWith("sb-") || k.includes("supabase.auth.token")
    )
    return hasCookie || hasStorage
  } catch {
    return false
  }
}

export function CartBar() {
  const pathname = usePathname()
  const { items, getTotalPrice } = useCart()
  const { user, loading: authLoading, openAuthModal } = useAuth()
  const [isMapActive, setIsMapActive] = useState(false)
  const [isDeliveryFeeEnabled, setIsDeliveryFeeEnabled] = useState(true)
  const [deliveryFee, setDeliveryFee] = useState(0)
  const [statusLoaded, setStatusLoaded] = useState(false)

  useEffect(() => {
    let active = true
    const applyStatus = (status?: StoreStatus | null) => {
      if (!active || !status) return
      setIsDeliveryFeeEnabled(Boolean(status.isDeliveryFeeEnabled))
      setDeliveryFee(typeof status.deliveryFee === "number" ? status.deliveryFee : 0)
      setStatusLoaded(true)
    }

    storeStatusManager.getStatus().then(applyStatus).catch(() => {})

    const handleStatusChange = (e: Event) => {
      const detail = (e as CustomEvent<StoreStatus>).detail
      if (detail) {
        applyStatus(detail)
      } else {
        storeStatusManager.getStatus().then(applyStatus).catch(() => {})
      }
    }

    window.addEventListener("store-status-changed", handleStatusChange)
    return () => {
      active = false
      window.removeEventListener("store-status-changed", handleStatusChange)
    }
  }, [])

  useEffect(() => {
    const handleMapState = (e: any) => {
      setIsMapActive(Boolean(e.detail?.active))
    }

    const checkDataset = () => {
      const active =
        document.body.dataset.mapActive === "true" ||
        document.documentElement.dataset.mapActive === "true" ||
        document.body.dataset.addressModalOpen === "true"
      setIsMapActive(active)
    }

    window.addEventListener("map-view-active", handleMapState)
    window.addEventListener("address-modal-state", handleMapState)

    const observer = new MutationObserver(checkDataset)
    observer.observe(document.body, { attributes: true, attributeFilter: ["data-map-active", "data-address-modal-open"] })
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-map-active", "data-address-modal-open"] })

    checkDataset()

    return () => {
      window.removeEventListener("map-view-active", handleMapState)
      window.removeEventListener("address-modal-state", handleMapState)
      observer.disconnect()
    }
  }, [])

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0)
  const totalPrice = getTotalPrice()

  // Regras estritas de ocultação da Barra Flutuante da Sacola
  const isHiddenRoute =
    !pathname ||
    pathname === "/checkout" ||
    pathname.startsWith("/checkout") ||
    pathname === "/carrinho" ||
    pathname.startsWith("/auth") ||
    pathname.startsWith("/login") ||
    pathname.startsWith("/cadastro") ||
    pathname.startsWith("/enderecos") ||
    pathname.startsWith("/cupons") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/payments") ||
    pathname.startsWith("/perfil/pagamentos") ||
    pathname.startsWith("/excluir-conta") ||
    pathname.startsWith("/selecionar-endereco") ||
    pathname.startsWith("/reset-password")

  // Exibir somente quando totalItems > 0 e não estiver em rota restrita nem com mapa ativo
  if (totalItems <= 0 || isHiddenRoute || isMapActive) {
    return null
  }

  // Verifica se a TabBar móvel está visível para calcular o offset inferior
  const isMainTab =
    pathname === "/" ||
    pathname === "/cardapio" ||
    pathname === "/pedidos" ||
    pathname === "/perfil" ||
    pathname === "/profile"

  // Se a TabBar estiver ativa no mobile, fica acima dela (bottom-16 = 64px)
  const bottomPositionClass = isMainTab
    ? "bottom-16 lg:bottom-0"
    : "bottom-0"

  const handleCheckoutClick = (e: React.MouseEvent) => {
    // 1. Se autenticado ou com token presente nos cookies/localStorage, permite navegação direta
    if (user || hasLocalAuthToken()) {
      return
    }

    // 2. Se a autenticação ainda está carregando, bloqueia sem abrir modal indevidamente
    if (authLoading) {
      e.preventDefault()
      return
    }

    // 3. Usuário comprovadamente não autenticado: abre modal de auth
    e.preventDefault()
    openAuthModal()
  }

  const isCheckingAuth = authLoading && !user && !hasLocalAuthToken()

  // Redesign B (< 1024px): vértice da etiqueta 14px sobre a navbar flutuante, igual ao app.
  const safeBottom = "max(env(safe-area-inset-bottom), 10px)"
  // A navbar agora também aparece em subpáginas (lib/mobile-tab-routes), então a etiqueta acompanha.
  const tagBottom = shouldShowMobileTabBar(pathname) ? `calc(70px + ${safeBottom})` : `calc(${safeBottom} + 8px)`

  // No detalhe do pedido a etiqueta cobriria o botão "Copiar Código Pix" no mobile
  const isOrderDetail = pathname.startsWith("/pedidos/")

  return (
    <>
    {!isOrderDetail && (
      <CartTagB
        text={formatCartTagText(totalItems, totalPrice)}
        bottom={tagBottom}
        busy={isCheckingAuth}
        onClick={handleCheckoutClick}
      />
    )}
    <aside
      aria-label="Resumo da sacola flutuante"
      className={`max-lg:hidden fixed ${bottomPositionClass} left-0 right-0 z-50 bg-white border-t border-[#ECE7E0] shadow-[0_-4px_12px_-1px_rgba(0,0,0,0.06)] rounded-none transition-all duration-300 ease-out animate-in slide-in-from-bottom-4`}
    >
      <div className="w-full max-w-lg mx-auto px-4 py-3 flex items-center justify-between">
        {/* Logo + Preço */}
        <Link
          href="/checkout"
          onClick={handleCheckoutClick}
          className="flex-1 flex items-center gap-2 pr-2 min-w-0 group cursor-pointer"
        >
          <Image
            src="/brand/logo.png"
            alt="Batata Top Logo"
            width={48}
            height={48}
            className="w-12 h-12 object-contain flex-shrink-0"
          />
          <div className="flex-1 min-w-0 flex flex-col">
            <span className="text-xs text-[#6B6157] font-normal truncate">
              {!statusLoaded ? (
                "Total sem entrega"
              ) : isDeliveryFeeEnabled && deliveryFee > 0 ? (
                <>
                  Total + entrega{" "}
                  <strong className="font-bold text-[#1F1B16]">
                    R$ {deliveryFee.toFixed(2).replace(".", ",")}
                  </strong>
                </>
              ) : (
                <>
                  Total com <strong className="font-bold text-[#1F1B16]">entrega grátis</strong>
                </>
              )}
            </span>
            <div className="mt-0.5 flex items-baseline">
              <span className="text-base font-bold text-[#1F1B16] tracking-tight group-hover:text-[#E3A008] transition-colors whitespace-nowrap">
                R$ {totalPrice.toFixed(2).replace(".", ",")}
              </span>
              <span className="text-xs text-[#9C9188] font-normal ml-1.5 truncate">
                / {totalItems} {totalItems === 1 ? "item" : "itens"}
              </span>
            </div>
          </div>
        </Link>

        {/* Botão "Ver sacola" idêntico ao app (w-1/2, radius 4px, sem sombra extra) */}
        <Link
          href="/checkout"
          onClick={handleCheckoutClick}
          aria-busy={isCheckingAuth}
          className="w-1/2 py-3 px-4 bg-[#E3A008] hover:bg-[#C1440E] active:scale-[0.98] text-white font-bold text-base rounded-[4px] flex items-center justify-center transition-all duration-200 cursor-pointer"
        >
          {isCheckingAuth ? (
            <span className="flex items-center gap-2 text-sm font-semibold">
              <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
              <span>Verificando...</span>
            </span>
          ) : (
            "Ver sacola"
          )}
        </Link>
      </div>
    </aside>
    {/* Desktop: espaço no fim da página do tamanho da barra fixa, para ela não cobrir os links jurídicos do rodapé */}
    <div aria-hidden="true" className="max-lg:hidden h-[73px] bg-b-red" />
    </>
  )
}
