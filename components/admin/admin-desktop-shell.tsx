"use client"

// Moldura do painel admin a partir de 1024px: barra lateral "futurista" (SPEC-desktop.md §7)
// e topbar do conteúdo. Abaixo de 1024px nada daqui aparece (navegação mobile intacta).

import Link from "next/link"
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type PointerEvent,
} from "react"
import {
  Bell,
  ChevronRight,
  Clock,
  DollarSign,
  ExternalLink,
  HeartPulse,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Package,
  Search,
  ShieldCheck,
  ShoppingBag,
  Star,
  Store,
  Ticket,
  X,
  type LucideIcon,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { AdminSkeleton } from "@/components/admin/admin-kit"
import { desktopButtonClass, desktopFocus, useAdminReducedMotion } from "@/components/admin/admin-desktop-kit"

/* ------------------------------------------------------------------ */
/* Itens (ordem de app/admin/layout.tsx)                               */
/* ------------------------------------------------------------------ */

export interface AdminDesktopNavItem {
  name: string
  href: string
  icon: LucideIcon
}

export const ADMIN_DESKTOP_NAV: AdminDesktopNavItem[] = [
  { name: "Visão Geral", href: "/admin", icon: LayoutDashboard },
  { name: "Gestor de Pedidos", href: "/admin/pedidos", icon: ShoppingBag },
  { name: "Cardápio & Itens", href: "/admin/produtos", icon: Package },
  { name: "Categorias & Vitrine", href: "/admin/categorias", icon: Layers },
  { name: "Cupons de Desconto", href: "/admin/cupons", icon: Ticket },
  { name: "Campanhas Push", href: "/admin/campanhas", icon: Bell },
  { name: "Gestão Financeira", href: "/admin/caixa", icon: DollarSign },
  { name: "Saúde do Sistema", href: "/admin/saude", icon: HeartPulse },
  { name: "Banco de Imagens", href: "/admin/imagens", icon: ImageIcon },
  { name: "Banner & Promoções", href: "/admin/promocoes", icon: Megaphone },
  { name: "Avaliações", href: "/admin/feedbacks", icon: Star },
  { name: "Administradores", href: "/admin/administradores", icon: ShieldCheck },
]

const PEDIDOS_HREF = "/admin/pedidos"

export const isDesktopNavActive = (pathname: string, href: string) =>
  href === "/admin" ? pathname === "/admin" : pathname.startsWith(href)

/* ------------------------------------------------------------------ */
/* Medidas e animação (SPEC §7)                                        */
/* ------------------------------------------------------------------ */

const COLLAPSED = 80
const EXPANDED = 264
const OPEN_INTENT_MS = 120
const CLOSE_DELAY_MS = 200
const EASE_OPEN = "cubic-bezier(0.22, 1, 0.36, 1)"

const SHADOW_COLLAPSED = "0 10px 28px rgba(122,90,32,0.10), 0 0 20px rgba(227,160,8,0.18)"
const SHADOW_EXPANDED = "16px 8px 48px rgba(31,27,22,0.18), 0 0 32px rgba(227,160,8,0.30)"

/** Borda luminosa interna de 1,5: gradiente vertical #FFC53D 95% a branco 55%. */
const glowBorderStyle = {
  padding: 1.5,
  background: "linear-gradient(180deg, rgba(255,197,61,0.95) 0%, rgba(255,255,255,0.55) 100%)",
  WebkitMask: "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
  WebkitMaskComposite: "xor",
  mask: "linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)",
} as const

function Divider({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn("h-px w-full shrink-0", className)}
      style={{ background: "linear-gradient(90deg, rgba(227,160,8,0) 0%, rgba(227,160,8,0.45) 50%, rgba(227,160,8,0) 100%)" }}
    />
  )
}

/* ------------------------------------------------------------------ */
/* Barra lateral                                                       */
/* ------------------------------------------------------------------ */

export function AdminDesktopSidebar({
  pathname,
  pendingCount,
  email,
  onOpenHours,
  onSignOut,
}: {
  pathname: string
  pendingCount: number
  email?: string | null
  onOpenHours: () => void
  onSignOut: () => void
}) {
  const reduced = useAdminReducedMotion()
  const [hoverOpen, setHoverOpen] = useState(false)
  const [focusOpen, setFocusOpen] = useState(false)
  // Esc ou clique num item recolhem a barra mesmo com o foco/mouse dentro dela
  const [suppressed, setSuppressed] = useState(false)
  const [tip, setTip] = useState<{ label: string; top: number } | null>(null)
  const openTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const panelRef = useRef<HTMLElement>(null)
  const activeGlowRef = useRef<HTMLSpanElement>(null)

  const open = !suppressed && (hoverOpen || focusOpen)
  const initial = email ? email[0].toUpperCase() : "A"

  const clearTimers = () => {
    if (openTimer.current) clearTimeout(openTimer.current)
    if (closeTimer.current) clearTimeout(closeTimer.current)
    openTimer.current = null
    closeTimer.current = null
  }

  useEffect(() => clearTimers, [])

  // Pulso único do brilho do item ativo ao trocar de rota (sem loop; desligado com menos movimento)
  useEffect(() => {
    if (reduced) return
    activeGlowRef.current?.animate(
      [
        { transform: "scale(0.9)", opacity: 0.4 },
        { transform: "scale(1)", opacity: 1 },
      ],
      { duration: 300, easing: "ease-out" },
    )
  }, [pathname, reduced])

  // Só mouse/caneta abrem por hover; toque segue a navegação atual
  const handlePointerEnter = (e: PointerEvent) => {
    if (e.pointerType === "touch") return
    if (closeTimer.current) clearTimeout(closeTimer.current)
    closeTimer.current = null
    if (hoverOpen || openTimer.current) return
    openTimer.current = setTimeout(() => {
      openTimer.current = null
      setHoverOpen(true)
    }, OPEN_INTENT_MS)
  }

  const handlePointerLeave = (e: PointerEvent) => {
    if (e.pointerType === "touch") return
    if (openTimer.current) clearTimeout(openTimer.current)
    openTimer.current = null
    closeTimer.current = setTimeout(() => {
      closeTimer.current = null
      setHoverOpen(false)
      setSuppressed(false)
    }, CLOSE_DELAY_MS)
  }

  const handleFocus = (e: FocusEvent) => {
    const target = e.target as HTMLElement
    let keyboard = false
    try {
      keyboard = target.matches(":focus-visible")
    } catch {
      keyboard = false
    }
    if (keyboard) {
      setFocusOpen(true)
      setSuppressed(false)
    }
  }

  const handleBlur = (e: FocusEvent) => {
    const next = e.relatedTarget as Node | null
    if (next && panelRef.current?.contains(next)) return
    setFocusOpen(false)
    setSuppressed(false)
    setTip(null)
  }

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape") {
      // Recolhe; o foco continua no item atual
      setSuppressed(true)
      setHoverOpen(false)
      return
    }
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return
    const items = Array.from(panelRef.current?.querySelectorAll<HTMLElement>("[data-nav-item]") ?? [])
    if (items.length === 0) return
    e.preventDefault()
    const index = items.indexOf(document.activeElement as HTMLElement)
    const next =
      e.key === "ArrowDown"
        ? items[index < 0 ? 0 : (index + 1) % items.length]
        : items[index <= 0 ? items.length - 1 : index - 1]
    next.focus()
  }

  // Clique num item: navega e recolhe
  const collapseAfterClick = useCallback(() => {
    clearTimers()
    setSuppressed(true)
    setHoverOpen(false)
    setFocusOpen(false)
    setTip(null)
  }, [])

  // Tooltip com atraso curto: se a barra abrir pelo hover (120 ms), ele nem aparece
  const tipTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const showTip = (el: HTMLElement, label: string) => {
    if (tipTimer.current) clearTimeout(tipTimer.current)
    const rect = el.getBoundingClientRect()
    tipTimer.current = setTimeout(() => setTip({ label, top: rect.top + rect.height / 2 }), 150)
  }
  const hideTip = () => {
    if (tipTimer.current) clearTimeout(tipTimer.current)
    tipTimer.current = null
    setTip(null)
  }
  useEffect(() => hideTip, [])
  const tipHandlers = (label: string) => ({
    onPointerEnter: (e: PointerEvent<HTMLElement>) => e.pointerType !== "touch" && showTip(e.currentTarget, label),
    onPointerLeave: hideTip,
    onFocus: (e: FocusEvent<HTMLElement>) => showTip(e.currentTarget, label),
    onBlur: hideTip,
  })

  const widthTransition = reduced
    ? "box-shadow 80ms linear"
    : open
      ? `width 220ms ${EASE_OPEN}, box-shadow 220ms ${EASE_OPEN}, backdrop-filter 220ms ${EASE_OPEN}`
      : "width 160ms ease-out, box-shadow 160ms ease-out, backdrop-filter 160ms ease-out"

  const labelStyle = {
    opacity: open ? 1 : 0,
    transform: open || reduced ? "none" : "translateX(-6px)",
    transition: reduced
      ? "opacity 80ms linear"
      : open
        ? "opacity 160ms ease-out 60ms, transform 160ms ease-out 60ms"
        : "opacity 100ms ease-out, transform 100ms ease-out",
  } as const

  // Camadas que trocam entre recolhida e expandida (crossfade)
  const fade = (visible: boolean) =>
    ({
      opacity: visible ? 1 : 0,
      transition: reduced ? "opacity 80ms linear" : visible ? "opacity 160ms ease-out 60ms" : "opacity 100ms ease-out",
    }) as const

  return (
    <>
      <nav
        ref={panelRef}
        aria-label="Navegação do painel"
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
        onFocus={handleFocus}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        data-state={open ? "open" : "closed"}
        className="fixed bottom-4 left-4 top-4 z-40 hidden overflow-hidden rounded-[28px] lg:block"
        style={{
          width: open ? EXPANDED : COLLAPSED,
          boxShadow: open ? SHADOW_EXPANDED : SHADOW_COLLAPSED,
          backdropFilter: `blur(${open ? 32 : 20}px)`,
          WebkitBackdropFilter: `blur(${open ? 32 : 20}px)`,
          transition: widthTransition,
        }}
      >
        {/* Fundo: recolhida branco 62%; expandida gradiente branco 58% a #FFF7E6 48%. Sem backdrop-filter: branco 92%. */}
        <div aria-hidden className="absolute inset-0 bg-white/92 supports-[backdrop-filter]:bg-white/62" style={fade(!open)} />
        <div
          aria-hidden
          className="absolute inset-0 bg-white/92 supports-[backdrop-filter]:bg-[linear-gradient(180deg,rgba(255,255,255,0.58)_0%,rgba(255,247,230,0.48)_100%)]"
          style={fade(open)}
        />
        <div aria-hidden className="pointer-events-none absolute inset-0 z-20 rounded-[28px]" style={glowBorderStyle} />

        <div className="relative z-10 flex h-full w-full flex-col p-4">
          {/* Marca */}
          <Link
            href="/admin"
            aria-label="Batata Top, Gestor Operacional"
            onClick={collapseAfterClick}
            className={cn("flex h-12 shrink-0 items-center gap-3 overflow-hidden rounded-[16px]", desktopFocus)}
          >
            <span
              aria-hidden
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[16px] bg-gradient-to-br from-[#F5B31B] to-[#E0850C] text-[15px] font-extrabold text-[#1F1B16] shadow-[0_6px_16px_rgba(227,160,8,0.40)]"
            >
              BT
            </span>
            <span className="min-w-0" style={labelStyle}>
              <span className="flex items-center gap-1.5 whitespace-nowrap text-[14px] font-extrabold text-[#1F1B16]">
                BATATA TOP
                <span className="rounded-[6px] bg-[#E3A008] px-1.5 py-0.5 text-[10px] font-extrabold leading-none text-[#1F1B16]">
                  PARCEIRO
                </span>
              </span>
              <span className="block whitespace-nowrap text-[11px] font-medium text-[#6B6157]">Gestor Operacional</span>
            </span>
          </Link>

          <Divider className="mb-2.5 mt-4" />
          <p
            aria-hidden={!open}
            className="mb-1.5 shrink-0 whitespace-nowrap px-1 text-[11px] font-bold uppercase tracking-[0.08em] text-[#9C9188]"
            style={labelStyle}
          >
            Gerenciamento
          </p>

          {/* Itens: -mx-4 px-4 deixa espaço para o anel de foco, o brilho e o indicador na borda */}
          <ul className="-mx-4 flex min-h-0 flex-1 flex-col gap-1.5 [@media(max-height:960px)]:gap-0.5 overflow-y-auto overflow-x-hidden px-4 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {ADMIN_DESKTOP_NAV.map((item) => {
              const Icon = item.icon
              const active = isDesktopNavActive(pathname, item.href)
              const count = item.href === PEDIDOS_HREF ? pendingCount : 0
              const countText = count > 99 ? "99+" : String(count)
              const label = count > 0 ? `${item.name}, ${count} ${count === 1 ? "pendente" : "pendentes"}` : item.name
              return (
                <li key={item.href} className="relative shrink-0">
                  {active && (
                    <>
                      {/* Indicador 4x22 na borda esquerda da barra */}
                      <span
                        aria-hidden
                        className="absolute -left-4 top-1/2 h-[22px] w-1 -translate-y-1/2 rounded-r-full bg-gradient-to-b from-[#FFC53D] to-[#E3A008] shadow-[0_0_8px_rgba(255,197,61,0.8)]"
                      />
                      {/* Brilho do item ativo (pulsa uma vez ao trocar de rota) */}
                      <span
                        ref={activeGlowRef}
                        aria-hidden
                        className="pointer-events-none absolute inset-0 rounded-[14px] shadow-[0_0_18px_rgba(255,197,61,0.55),0_6px_14px_rgba(227,160,8,0.35)]"
                      />
                    </>
                  )}
                  <Link
                    href={item.href}
                    data-nav-item
                    aria-label={label}
                    aria-current={active ? "page" : undefined}
                    onClick={collapseAfterClick}
                    {...tipHandlers(item.name)}
                    className={cn(
                      "group relative flex h-11 [@media(max-height:960px)]:h-9 w-full items-center gap-3 overflow-hidden rounded-[14px] border pl-[13px] pr-3 text-[13px] outline-none",
                      "transition-[background-color,border-color,box-shadow] duration-[120ms] motion-reduce:transition-none",
                      active
                        ? "border-[#FFC53D]/70 bg-gradient-to-b from-[#1F1B16] to-[#3A2A14] font-bold text-white"
                        : "border-transparent font-semibold text-[#1F1B16] hover:border-[#E3A008]/35 hover:bg-white/75 hover:shadow-[0_4px_12px_rgba(227,160,8,0.15)]",
                      "focus-visible:bg-white/85 focus-visible:shadow-[0_0_0_2px_#E3A008,0_0_0_6px_rgba(227,160,8,0.28)]",
                      active && "focus-visible:bg-[#1F1B16]",
                    )}
                  >
                    <Icon
                      aria-hidden
                      className={cn(
                        "h-5 w-5 shrink-0 transition-transform duration-[120ms] group-hover:-translate-y-px motion-reduce:transition-none motion-reduce:group-hover:translate-y-0",
                        active ? "text-[#FFC53D]" : "text-[#A16207]",
                      )}
                      strokeWidth={2}
                    />
                    <span className="flex min-w-0 flex-1 items-center gap-2" style={labelStyle}>
                      <span className="truncate whitespace-nowrap">{item.name}</span>
                      {count > 0 && (
                        <span className="ml-auto inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#C1440E] px-1.5 text-[11px] font-extrabold tabular-nums text-white">
                          {countText}
                        </span>
                      )}
                      {active ? (
                        <ChevronRight aria-hidden className={cn("h-3.5 w-3.5 shrink-0 text-[#FFC53D]", count === 0 && "ml-auto")} />
                      ) : (
                        <ChevronRight
                          aria-hidden
                          className={cn(
                            "h-3.5 w-3.5 shrink-0 text-[#A16207] opacity-0 transition-opacity duration-[120ms] group-hover:opacity-100",
                            count === 0 && "ml-auto",
                          )}
                        />
                      )}
                    </span>
                  </Link>
                  {/* Contador na barra recolhida: canto superior direito do ícone */}
                  {count > 0 && (
                    <span
                      aria-hidden
                      className="pointer-events-none absolute left-[30px] top-0 inline-flex h-[18px] min-w-[18px] -translate-y-1 items-center justify-center rounded-full border-[1.5px] border-white bg-[#C1440E] px-1 text-[10px] font-extrabold tabular-nums text-white shadow-[0_2px_6px_rgba(193,68,14,0.4)]"
                      style={fade(!open)}
                    >
                      {countText}
                    </span>
                  )}
                </li>
              )
            })}
          </ul>

          {/* Rodapé */}
          <Divider className="my-3" />
          <div className="-mx-4 flex shrink-0 flex-col gap-1 px-4">
            <button
              type="button"
              data-nav-item
              aria-label="Horários & Entrega"
              onClick={() => {
                collapseAfterClick()
                onOpenHours()
              }}
              {...tipHandlers("Horários & Entrega")}
              className={cn(
                "group flex h-10 [@media(max-height:960px)]:h-8 w-full items-center gap-3 overflow-hidden rounded-[14px] border border-transparent pl-[15px] pr-3 text-[13px] font-semibold text-[#1F1B16] outline-none transition-[background-color,border-color] duration-[120ms] hover:border-[#E3A008]/35 hover:bg-white/75",
                "focus-visible:bg-white/85 focus-visible:shadow-[0_0_0_2px_#E3A008,0_0_0_6px_rgba(227,160,8,0.28)]",
              )}
            >
              <Clock aria-hidden className="h-[18px] w-[18px] shrink-0 text-[#E3A008]" />
              <span className="flex min-w-0 flex-1 items-center" style={labelStyle}>
                <span className="truncate whitespace-nowrap">Horários & Entrega</span>
                <ChevronRight aria-hidden className="ml-auto h-3.5 w-3.5 shrink-0 text-[#9C9188]" />
              </span>
            </button>
            <Link
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              data-nav-item
              aria-label="Ver Cardápio ao Vivo (abre em nova aba)"
              {...tipHandlers("Ver Cardápio ao Vivo")}
              className={cn(
                "group flex h-10 [@media(max-height:960px)]:h-8 w-full items-center gap-3 overflow-hidden rounded-[14px] border border-transparent pl-[15px] pr-3 text-[13px] font-semibold text-[#1F1B16] outline-none transition-[background-color,border-color] duration-[120ms] hover:border-[#E3A008]/35 hover:bg-white/75",
                "focus-visible:bg-white/85 focus-visible:shadow-[0_0_0_2px_#E3A008,0_0_0_6px_rgba(227,160,8,0.28)]",
              )}
            >
              <Store aria-hidden className="h-[18px] w-[18px] shrink-0 text-[#E3A008]" />
              <span className="flex min-w-0 flex-1 items-center" style={labelStyle}>
                <span className="truncate whitespace-nowrap">Ver Cardápio ao Vivo</span>
                <ExternalLink aria-hidden className="ml-auto h-3.5 w-3.5 shrink-0 text-[#9C9188]" />
              </span>
            </Link>

            {/* Conta: recolhida = avatar + Sair empilhados; expandida = cartão. */}
            <div className="relative mt-2 h-[88px]">
              <div
                aria-hidden
                className={cn("absolute left-1 top-0 flex w-10 flex-col items-center gap-2", open && "pointer-events-none")}
                style={fade(!open)}
              >
                <span
                  title={email ?? undefined}
                  className="flex h-10 w-10 items-center justify-center rounded-[14px] border-2 border-white bg-[#E3A008] text-[15px] font-extrabold text-[#1F1B16] shadow-[0_4px_12px_rgba(227,160,8,0.35)]"
                >
                  {initial}
                </span>
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={onSignOut}
                  className="flex h-10 w-10 items-center justify-center rounded-[14px] bg-[#C1440E]/10 text-[#C1440E] transition-colors hover:bg-[#C1440E]/16"
                >
                  <LogOut className="h-[18px] w-[18px]" />
                </button>
              </div>
              <div
                className={cn(
                  "absolute bottom-0 left-0 flex w-full items-center gap-2.5 rounded-[18px] border-[1.5px] border-white/95 bg-white/70 p-2.5 shadow-[0_6px_16px_rgba(122,90,32,0.08)]",
                  !open && "pointer-events-none",
                )}
                style={fade(open)}
              >
                <span
                  aria-hidden
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] border-2 border-white bg-[#E3A008] text-[14px] font-extrabold text-[#1F1B16] shadow-[0_4px_10px_rgba(227,160,8,0.3)]"
                >
                  {initial}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[12px] font-bold text-[#1F1B16]">{email}</span>
                  <span className="block text-[10px] font-medium text-[#6B6157]">Administrador</span>
                </span>
                <button
                  type="button"
                  data-nav-item
                  onClick={onSignOut}
                  className={cn(
                    "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[10px] bg-[#C1440E]/10 px-2.5 text-[12px] font-bold text-[#C1440E] transition-colors hover:bg-[#C1440E]/16",
                    desktopFocus,
                  )}
                >
                  <LogOut aria-hidden className="h-3.5 w-3.5" />
                  Sair
                </button>
              </div>
            </div>
          </div>
        </div>
      </nav>

      {/* Tooltip: só com a barra recolhida (ex.: após Esc). Fica 12 px à direita da barra. */}
      {tip && !open && (
        <div
          role="tooltip"
          className="pointer-events-none fixed z-50 hidden h-8 -translate-y-1/2 items-center gap-2 rounded-[10px] bg-[#1F1B16]/92 px-3 text-[12px] font-bold text-white shadow-[0_8px_20px_rgba(31,27,22,0.25)] backdrop-blur-[12px] lg:flex"
          style={{ left: 16 + COLLAPSED + 12, top: tip.top }}
        >
          {tip.label}
          <span className="rounded-[5px] bg-white/14 px-1.5 py-0.5 text-[10px] font-bold text-[#FFE3B0]">Enter</span>
        </div>
      )}
    </>
  )
}

/* ------------------------------------------------------------------ */
/* Topbar                                                              */
/* ------------------------------------------------------------------ */

export function AdminDesktopTopbar({
  isStoreOpen,
  storeLoading,
  onOpenHours,
  email,
  search,
}: {
  isStoreOpen: boolean
  storeLoading?: boolean
  onOpenHours: () => void
  email?: string | null
  search?: {
    placeholder: string
    ariaLabel?: string
    value: string
    onChange: (value: string) => void
  } | null
}) {
  const initial = email ? email[0].toUpperCase() : "A"
  return (
    <div className="hidden h-16 items-center gap-3 lg:flex">
      {search ? (
        <div className="relative flex h-11 w-[360px] shrink-0 items-center gap-2.5 rounded-[16px] border-[1.5px] border-white/95 bg-white/64 px-3.5 shadow-[0_10px_28px_rgba(122,90,32,0.08)] focus-within:ring-2 focus-within:ring-[#E3A008]">
          <Search aria-hidden className="h-4 w-4 shrink-0 text-[#9C9188]" />
          <input
            type="search"
            value={search.value}
            onChange={(e) => search.onChange(e.target.value)}
            placeholder={search.placeholder}
            aria-label={search.ariaLabel || search.placeholder}
            className="h-full min-w-0 flex-1 bg-transparent text-[13px] font-medium text-[#1F1B16] placeholder:text-[#9C9188] focus:outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          {search.value.length > 0 && (
            <button
              type="button"
              onClick={() => search.onChange("")}
              aria-label="Limpar busca"
              className={cn("-mr-1.5 flex h-8 w-8 items-center justify-center rounded-full text-[#9C9188] hover:bg-[#1F1B16]/5", desktopFocus)}
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      ) : (
        <p className="truncate text-[13px] font-medium text-[#6B6157]">Batata Top · Iacanga-SP</p>
      )}

      <div className="flex-1" />

      {storeLoading ? (
        <AdminSkeleton className="h-9 w-[124px] rounded-full" />
      ) : (
        <span
          role="status"
          className={cn(
            "inline-flex h-9 items-center gap-2 rounded-full border px-3.5 text-[13px] font-bold",
            isStoreOpen
              ? "border-[#15803D]/25 bg-[#15803D]/10 text-[#15803D]"
              : "border-[#C1440E]/25 bg-[#C1440E]/10 text-[#C1440E]",
          )}
        >
          <span aria-hidden className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full rounded-full bg-current opacity-60 motion-safe:animate-ping" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-current" />
          </span>
          {isStoreOpen ? "Loja aberta" : "Loja fechada"}
        </span>
      )}

      <button type="button" onClick={onOpenHours} className={desktopButtonClass("ghost", { className: "min-w-0" })}>
        <Clock aria-hidden className="h-4 w-4 text-[#A16207]" />
        Horários
      </button>

      <Link href="/" title="Voltar para a página inicial da loja" className={desktopButtonClass("amberSoft", { className: "min-w-0" })}>
        <Store aria-hidden className="h-4 w-4" />
        Ir para a loja
      </Link>

      <span
        title={email ? `${email} · Admin` : "Admin"}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] border-[1.5px] border-[#E3A008]/40 bg-[#E3A008]/14 text-[15px] font-extrabold text-[#C1440E]"
      >
        <span aria-hidden>{initial}</span>
        <span className="sr-only">{email ? `Conectado como ${email}, Admin` : "Admin"}</span>
      </span>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Skeleton da moldura (checagem de acesso)                            */
/* ------------------------------------------------------------------ */

export function AdminDesktopShellSkeleton() {
  return (
    <div role="status" aria-busy="true" aria-label="Carregando painel administrativo" className="relative min-h-screen">
      <div className="fixed bottom-4 left-4 top-4 flex w-20 flex-col items-center gap-1.5 rounded-[28px] border-[1.5px] border-white/95 bg-white/62 p-4 shadow-[0_10px_28px_rgba(122,90,32,0.10)]">
        <AdminSkeleton className="h-12 w-12 rounded-[16px]" />
        <div className="h-6" />
        {Array.from({ length: 12 }, (_, i) => (
          <AdminSkeleton key={i} className="h-11 w-12" />
        ))}
      </div>
      <div className="flex flex-col gap-5 pb-8 pl-32 pr-6 pt-6">
        <div className="flex h-16 items-center gap-3">
          <AdminSkeleton className="h-4 w-44" />
          <div className="flex-1" />
          <AdminSkeleton className="h-9 w-[124px] rounded-full" />
          <AdminSkeleton className="h-11 w-[120px]" />
          <AdminSkeleton className="h-11 w-[140px]" />
          <AdminSkeleton className="h-11 w-11" />
        </div>
        <div className="space-y-2">
          <AdminSkeleton className="h-3.5 w-28" />
          <AdminSkeleton className="h-9 w-72" />
          <AdminSkeleton className="h-3.5 w-80" />
        </div>
        <div className="grid grid-cols-[minmax(0,899fr)_minmax(0,368fr)] gap-5">
          <AdminSkeleton className="h-[220px] rounded-[28px]" />
          <AdminSkeleton className="h-[220px] rounded-[28px]" />
        </div>
        <div className="grid grid-cols-5 gap-5">
          {[0, 1, 2, 3, 4].map((i) => (
            <AdminSkeleton key={i} className="h-[127px] rounded-[22px]" />
          ))}
        </div>
      </div>
    </div>
  )
}
