"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { adminFocus } from "@/components/admin/admin-kit"
import { ADMIN_MORE_TAB, ADMIN_TABS, isAdminRouteActive, isAdminTabRoute } from "@/components/admin/admin-nav"

/**
 * Barra de abas flutuante do painel (só abaixo de 1024px).
 * Início, Pedidos, Cardápio, Caixa e Mais (tela com as demais ferramentas).
 */
export function AdminTabBar({ pendingCount = 0 }: { pendingCount?: number }) {
  const pathname = usePathname() || "/admin"
  const moreActive = !isAdminTabRoute(pathname)
  const items = [...ADMIN_TABS, ADMIN_MORE_TAB]

  return (
    <nav
      aria-label="Navegação do painel"
      className="lg:hidden fixed inset-x-0 bottom-0 z-30 px-5 pb-[calc(12px+env(safe-area-inset-bottom))] pointer-events-none"
    >
      <div className="pointer-events-auto mx-auto flex max-w-[600px] items-stretch justify-between gap-1 rounded-[28px] border-[1.5px] border-white/95 bg-white/85 p-2 shadow-[0_12px_32px_rgba(122,90,32,0.14)]">
        {items.map((tab) => {
          const Icon = tab.icon
          const active = tab.href === ADMIN_MORE_TAB.href ? moreActive : isAdminRouteActive(pathname, tab.href)
          const showBadge = tab.href === "/admin/pedidos" && pendingCount > 0
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={active ? "page" : undefined}
              aria-label={showBadge ? `${tab.label}, ${pendingCount} pendente(s)` : undefined}
              className={cn(
                "relative flex min-h-[52px] min-w-0 flex-1 flex-col items-center justify-center gap-[3px] rounded-[20px] px-2.5 py-2 transition-colors duration-150",
                active ? "bg-[#1F1B16]" : "active:bg-[#1F1B16]/5",
                adminFocus,
              )}
            >
              <span className="relative">
                <Icon aria-hidden className={cn("h-[18px] w-[18px]", active ? "text-[#FFC53D]" : "text-[#6B6157]")} strokeWidth={2} />
                {showBadge && (
                  <span
                    aria-hidden
                    className="absolute -right-2.5 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#C1440E] px-1 text-[9px] font-extrabold leading-none text-white ring-2 ring-white"
                  >
                    {pendingCount > 99 ? "99+" : pendingCount}
                  </span>
                )}
              </span>
              <span className={cn("truncate text-[10px] leading-tight", active ? "font-bold text-white" : "font-semibold text-[#6B6157]")}>
                {tab.label}
              </span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
