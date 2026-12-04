"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useAuth } from "@/lib/auth-context"
import { shouldShowMobileTabBar } from "@/lib/mobile-tab-routes"

type TabIconName = "index" | "cardapio" | "pedidos" | "profile"

// Ícones do redesign B (mesmos paths de Batatop-app/components/FloatingTabBar.js).
function TabIcon({ name }: { name: TabIconName }) {
  const common = {
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  }
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
      {name === "index" && (
        <>
          <path d="M3 10.5L12 3L21 10.5V19.5C21 20.33 20.33 21 19.5 21H4.5C3.67 21 3 20.33 3 19.5V10.5Z" {...common} />
          <path d="M9 21V13.5H15V21" {...common} />
        </>
      )}
      {name === "cardapio" && (
        <>
          <path d="M4 18.5V5.5C4 4.12 5.12 3 6.5 3H19C19.55 3 20 3.45 20 4V20C20 20.55 19.55 21 19 21H6.5C5.12 21 4 19.88 4 18.5Z" {...common} />
          <path d="M4 18.5C4 17.12 5.12 16 6.5 16H20" {...common} />
          <path d="M8.5 8H15.5M8.5 12H13.5" {...common} />
        </>
      )}
      {name === "pedidos" && (
        <>
          <path d="M5 5C5 3.9 5.9 3 7 3H17C18.1 3 19 3.9 19 5V20.5L15.5 18.5L12 20.5L8.5 18.5L5 20.5V5Z" {...common} />
          <path d="M8.5 8.5H15.5M8.5 12.5H13.5" {...common} />
        </>
      )}
      {name === "profile" && (
        <>
          <circle cx="12" cy="8" r="4" {...common} />
          <path d="M4.5 20.5C4.5 16.91 7.86 14.5 12 14.5C16.14 14.5 19.5 16.91 19.5 20.5" {...common} />
        </>
      )}
    </svg>
  )
}

// Geometria da cápsula (app: BAR_PADDING 8, TAB_BAR_GAP 4, MAX_TAB_PILL_WIDTH 82).
const TAB_COUNT = 4
const SLOT = `((100% - 28px) / ${TAB_COUNT})`
const PILL_WIDTH = `min(calc(${SLOT}), 82px)`

export function MobileNavbar() {
  const pathname = usePathname()
  const router = useRouter()
  const { user, openAuthModal } = useAuth()
  const [isMapActive, setIsMapActive] = useState(false)
  // Render inicial determinístico (SSR == 1º render do client): só exibe após o mount
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  // Desativa completamente a Mobile Navbar quando o usuário entra na seleção do mapa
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

  // Se o usuário entrou no mapa ou modal de endereço, desativa a mobile navbar
  if (!mounted || isMapActive) return null

  // REGRAS ESTRITAS DE VISIBILIDADE:
  // EXIBIR APENAS: Nas abas principais ("/", "/cardapio", "/pedidos", "/profile" ou "/perfil").
  // OCULTAR ESTRITAMENTE: /checkout, /carrinho, /produto/[id], /auth/*, /login, /cadastro, /enderecos, /cupons, /payments, /pedidos/[id], /admin.
  // Redesign B: agora segue o app e também aparece em /pedidos/[id], /ajuda, /notificacoes,
  // /meus-dados e /perfil/* (exceto pagamentos). A navbar já é lg:hidden, então o desktop não muda.
  if (!shouldShowMobileTabBar(pathname)) return null

  // Aba ativa pelo 1º segmento, igual ao app (pedidos/[id] acende Pedidos; perfil/* acende Perfil).
  const isActive = (path: string) => {
    if (!pathname) return false
    if (path === "/" && pathname === "/") return true
    if (path === "/cardapio" && pathname === "/cardapio") return true
    if (path === "/pedidos" && (pathname === "/pedidos" || pathname.startsWith("/pedidos/"))) return true
    if (
      path === "/perfil" &&
      (pathname === "/perfil" ||
        pathname === "/profile" ||
        pathname === "/meus-dados" ||
        pathname.startsWith("/perfil/") ||
        pathname.startsWith("/profile/"))
    )
      return true
    return false
  }

  const handleCardapioClick = () => {
    if (pathname === "/cardapio") {
      window.scrollTo({ top: 0, behavior: "smooth" })
    } else {
      router.push("/cardapio")
    }
  }

  const handleUserClick = () => {
    if (user) {
      router.push("/perfil")
    } else {
      openAuthModal()
    }
  }

  const navItems: { href: string; icon: TabIconName; label: string; action: (() => void) | null }[] = [
    { href: "/", icon: "index", label: "Início", action: null },
    { href: "/cardapio", icon: "cardapio", label: "Cardápio", action: handleCardapioClick },
    { href: "/pedidos", icon: "pedidos", label: "Pedidos", action: null },
    { href: user ? "/perfil" : "#login", icon: "profile", label: user ? "Perfil" : "Entrar", action: handleUserClick },
  ]

  const activeIndex = navItems.findIndex((item) => isActive(item.href))
  const pillLeft = `calc(8px + ${Math.max(0, activeIndex)} * (${SLOT} + 4px) + (${SLOT} - ${PILL_WIDTH}) / 2)`
  const tabClass =
    "b-press relative z-[1] flex flex-1 min-w-0 min-h-[52px] flex-col items-center justify-center gap-0.5 px-0.5 py-1.5 rounded-[26px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-b-red"

  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-50 px-4 lg:hidden font-b-body pointer-events-none"
      style={{ paddingBottom: "calc(max(env(safe-area-inset-bottom), 10px) + 8px)" }}
    >
      {/* Navbar flutuante do redesign B (cápsula branca + pílula amarela com gotinha) */}
      <nav aria-label="Navegação móvel principal" className="relative pointer-events-auto">
        <div className="relative flex min-h-[68px] items-center gap-1 rounded-[34px] bg-white p-2 shadow-b-navbar">
          {activeIndex >= 0 && (
            <span
              aria-hidden="true"
              className="absolute top-2 bottom-2 rounded-[26px] bg-b-yellow transition-[left] duration-300 ease-[cubic-bezier(0.34,1.3,0.64,1)] motion-reduce:transition-none"
              style={{ left: pillLeft, width: PILL_WIDTH }}
            />
          )}

          {navItems.map((item) => {
            const active = isActive(item.href)
            const content = (
              <>
                <span className={active ? "text-b-ink" : "text-b-ink-secondary"}>
                  <TabIcon name={item.icon} />
                </span>
                <span
                  className={`w-full truncate text-center text-[10px] leading-[13px] ${
                    active ? "font-black text-b-ink" : "font-bold text-b-ink-secondary"
                  }`}
                >
                  {item.label}
                </span>
              </>
            )

            if (item.action) {
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={item.action}
                  aria-label={item.label}
                  aria-current={active ? "page" : undefined}
                  className={tabClass}
                >
                  {content}
                </button>
              )
            }

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-label={item.label}
                aria-current={active ? "page" : undefined}
                className={tabClass}
              >
                {content}
              </Link>
            )
          })}
        </div>

        {activeIndex >= 0 && (
          /* Gotinha de queijo pendurada sob a pílula ativa */
          <span
            aria-hidden="true"
            className="absolute z-[2] h-[14px] w-[10px] rounded-[5px] bg-b-yellow transition-[left] duration-300 ease-[cubic-bezier(0.34,1.3,0.64,1)] motion-reduce:transition-none"
            style={{ top: "calc(100% - 9px)", left: `calc(${pillLeft} + (${PILL_WIDTH} - 10px) / 2)` }}
          />
        )}
      </nav>
    </div>
  )
}
