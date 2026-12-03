"use client"

// Kit visual "vidro claro" do painel admin a partir de 1024px (desktop).
// Valores de C:\dev\Batatop-app\.agents\design-admin\desktop\SPEC-desktop.md (frame 1440).
// Reaproveita os tokens do kit mobile (admin-kit.tsx) e não altera nada abaixo de 1024px.
// Tudo é escopado: nenhum estilo global, nenhuma tela de cliente.

import Link from "next/link"
import {
  useState,
  useSyncExternalStore,
  type ComponentPropsWithoutRef,
  type ReactNode,
} from "react"
import * as DialogPrimitive from "@radix-ui/react-dialog"
import { AlertTriangle, WifiOff, X, type LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { ADMIN_PORTAL_SCOPE, type AdminTone } from "@/components/admin/admin-kit"

/* ------------------------------------------------------------------ */
/* Tokens e classes base                                               */
/* ------------------------------------------------------------------ */

/** Foco visível do desktop (anel âmbar 2 px por fora + halo). */
export const desktopFocus =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A008] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F8F6F2]"

/** Cartão vidro do desktop: branco 64%, borda branca 95% 1.5, raio 22, sombra quente. Sem padding. */
export const desktopCardClass =
  "rounded-[22px] border-[1.5px] border-white/95 bg-white/64 shadow-[0_10px_28px_rgba(122,90,32,0.08)]"

/** Fundo 14% + texto na cor do tom. */
export const desktopToneSoft: Record<AdminTone | "teal", string> = {
  amber: "bg-[#E3A008]/14 text-[#A16207]",
  amberText: "bg-[#A16207]/14 text-[#A16207]",
  red: "bg-[#C1440E]/14 text-[#C1440E]",
  green: "bg-[#15803D]/14 text-[#15803D]",
  blue: "bg-[#2563EB]/14 text-[#2563EB]",
  purple: "bg-[#7C3AED]/14 text-[#7C3AED]",
  dark: "bg-[#1F1B16]/10 text-[#1F1B16]",
  neutral: "bg-[#1F1B16]/[0.06] text-[#6B6157]",
  teal: "bg-[#0F766E]/14 text-[#0F766E]",
}

export const desktopToneText: Record<AdminTone | "teal", string> = {
  amber: "text-[#A16207]",
  amberText: "text-[#A16207]",
  red: "text-[#C1440E]",
  green: "text-[#15803D]",
  blue: "text-[#2563EB]",
  purple: "text-[#7C3AED]",
  dark: "text-[#1F1B16]",
  neutral: "text-[#6B6157]",
  teal: "text-[#0F766E]",
}

export type DesktopTone = AdminTone | "teal"

/* ------------------------------------------------------------------ */
/* Hooks                                                               */
/* ------------------------------------------------------------------ */

function subscribeOnline(callback: () => void) {
  window.addEventListener("online", callback)
  window.addEventListener("offline", callback)
  return () => {
    window.removeEventListener("online", callback)
    window.removeEventListener("offline", callback)
  }
}

/** true quando o navegador está sem rede. No servidor retorna false. */
export function useAdminOffline() {
  return useSyncExternalStore(
    subscribeOnline,
    () => !navigator.onLine,
    () => false,
  )
}

const REDUCED_QUERY = "(prefers-reduced-motion: reduce)"

function subscribeReduced(callback: () => void) {
  const mql = window.matchMedia(REDUCED_QUERY)
  mql.addEventListener("change", callback)
  return () => mql.removeEventListener("change", callback)
}

/** true quando o sistema pede menos movimento. */
export function useAdminReducedMotion() {
  return useSyncExternalStore(
    subscribeReduced,
    () => window.matchMedia(REDUCED_QUERY).matches,
    () => false,
  )
}

/* ------------------------------------------------------------------ */
/* Fundo                                                               */
/* ------------------------------------------------------------------ */

/**
 * Auras do desktop (Figma 1440, blur 120): #FFC53D 45% d=720 em (1080,-260);
 * #FF7A3D 18% d=640 em (-200,520); #8FB8FF 20% d=640 em (1100,760).
 * Gradiente radial (área = d + 240), sem filter blur.
 */
export function AdminDesktopAuras({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#F8F6F2]", className)}>
      <div
        className="absolute h-[960px] w-[960px]"
        style={{ right: -480, top: -380, background: "radial-gradient(circle closest-side, rgba(255,197,61,0.45) 0%, rgba(255,197,61,0.3) 35%, rgba(255,197,61,0) 100%)" }}
      />
      <div
        className="absolute h-[880px] w-[880px]"
        style={{ left: -320, top: 400, background: "radial-gradient(circle closest-side, rgba(255,122,61,0.18) 0%, rgba(255,122,61,0.12) 35%, rgba(255,122,61,0) 100%)" }}
      />
      <div
        className="absolute h-[880px] w-[880px]"
        style={{ right: -420, top: 640, background: "radial-gradient(circle closest-side, rgba(143,184,255,0.2) 0%, rgba(143,184,255,0.13) 35%, rgba(143,184,255,0) 100%)" }}
      />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Estrutura de página                                                 */
/* ------------------------------------------------------------------ */

/** Contêiner de página desktop: gap vertical 20 entre blocos. O layout já dá as margens laterais. */
export function DesktopPage({ className, ...props }: ComponentPropsWithoutRef<"div">) {
  return <div className={cn("relative flex w-full flex-col gap-5 pt-5", className)} {...props} />
}

/**
 * Cabeçalho de página: kicker 13/600 (vermelho por padrão; "live" mostra ponto verde),
 * título 32/800, subtítulo 13/500. Ações à direita (use <DesktopButton>).
 */
export function DesktopPageHeader({
  kicker,
  live,
  title,
  subtitle,
  actions,
  className,
}: {
  kicker?: ReactNode
  /** Kicker em verde com ponto (ex.: "Ao vivo"). */
  live?: boolean
  title: ReactNode
  subtitle?: ReactNode
  actions?: ReactNode
  className?: string
}) {
  return (
    <header className={cn("flex items-end justify-between gap-6", className)}>
      <div className="min-w-0">
        {kicker && (
          <p className={cn("flex items-center gap-1.5 text-[13px] font-semibold", live ? "text-[#15803D]" : "text-[#C1440E]")}>
            {live && <span aria-hidden className="h-2 w-2 rounded-full bg-[#15803D]" />}
            {kicker}
          </p>
        )}
        <h1 className="truncate text-[32px] font-extrabold leading-[1.15] tracking-[-0.02em] text-[#1F1B16]">{title}</h1>
        {subtitle && <p className="truncate text-[13px] font-medium text-[#6B6157]">{subtitle}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-3 pb-0.5">{actions}</div>}
    </header>
  )
}

/** Título de seção 20/800 com texto auxiliar à direita (12/500 mudo) ou ação. */
export function DesktopSectionTitle({
  title,
  aside,
  as: Tag = "h2",
  className,
}: {
  title: ReactNode
  aside?: ReactNode
  as?: "h2" | "h3"
  className?: string
}) {
  return (
    <div className={cn("flex items-center justify-between gap-4", className)}>
      <Tag className="text-[20px] font-extrabold tracking-[-0.01em] text-[#1F1B16]">{title}</Tag>
      {aside && <div className="shrink-0 text-[12px] font-medium text-[#9C9188]">{aside}</div>}
    </div>
  )
}

/** Cartão vidro com padding 20 e gap 12. */
export function DesktopCard({
  className,
  padded = true,
  ...props
}: ComponentPropsWithoutRef<"div"> & { padded?: boolean }) {
  return <div className={cn(desktopCardClass, padded && "flex flex-col gap-3 p-5", className)} {...props} />
}

/** Cabeçalho interno de cartão: título 17/800 + subtítulo 12/500 + item à direita. */
export function DesktopCardTitle({
  title,
  subtitle,
  aside,
  as: Tag = "h2",
  className,
}: {
  title: ReactNode
  subtitle?: ReactNode
  aside?: ReactNode
  as?: "h2" | "h3"
  className?: string
}) {
  return (
    <div className={cn("flex items-start justify-between gap-3", className)}>
      <div className="min-w-0">
        <Tag className="text-[17px] font-extrabold leading-tight text-[#1F1B16]">{title}</Tag>
        {subtitle && <p className="mt-1 text-[12px] font-medium text-[#6B6157]">{subtitle}</p>}
      </div>
      {aside && <div className="shrink-0">{aside}</div>}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Botões                                                              */
/* ------------------------------------------------------------------ */

export type DesktopButtonVariant = "primary" | "ghost" | "danger" | "dark" | "amberSoft" | "success" | "white"

/**
 * Classes de botão desktop (use em <Link> também). Altura 44, largura mínima 120, raio 14, 13/700.
 * primary = gradiente âmbar; ghost = branco 80% + borda; danger = fantasma com texto vermelho;
 * dark = #1F1B16; amberSoft = âmbar 14% ("Ir para a loja"); success = verde (WhatsApp); white = branco sólido.
 * icon = botão quadrado 44 (sem largura mínima).
 */
export function desktopButtonClass(variant: DesktopButtonVariant = "primary", options?: { icon?: boolean; className?: string }) {
  return cn(
    "inline-flex h-11 shrink-0 select-none items-center justify-center gap-2 rounded-[14px] text-[13px] font-bold whitespace-nowrap transition-[transform,background-color,box-shadow,opacity] duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none",
    options?.icon ? "w-11 px-0" : "min-w-[120px] px-5",
    variant === "primary" &&
      "bg-gradient-to-br from-[#F5B31B] to-[#E0850C] text-[#1F1B16] shadow-[0_8px_18px_rgba(227,160,8,0.28)] hover:shadow-[0_10px_22px_rgba(227,160,8,0.38)]",
    variant === "ghost" &&
      "border-[1.5px] border-white/95 bg-white/80 text-[#1F1B16] shadow-[0_6px_16px_rgba(122,90,32,0.06)] hover:bg-white",
    variant === "danger" &&
      "border-[1.5px] border-white/95 bg-white/80 text-[#C1440E] shadow-[0_6px_16px_rgba(122,90,32,0.06)] hover:bg-white",
    variant === "dark" && "bg-[#1F1B16] text-white hover:bg-[#2A2119]",
    variant === "amberSoft" && "border-[1.5px] border-[#E3A008]/40 bg-[#E3A008]/14 text-[#A16207] hover:bg-[#E3A008]/22",
    variant === "success" && "bg-[#15803D] text-white hover:bg-[#166534]",
    variant === "white" && "bg-white text-[#C1440E] hover:bg-white/90",
    desktopFocus,
    options?.className,
  )
}

export function DesktopButton({
  variant = "primary",
  icon,
  className,
  type = "button",
  ...props
}: ComponentPropsWithoutRef<"button"> & { variant?: DesktopButtonVariant; icon?: boolean }) {
  return <button type={type} className={desktopButtonClass(variant, { icon, className })} {...props} />
}

/** Link com visual de botão desktop. external abre em nova aba. */
export function DesktopButtonLink({
  href,
  variant = "primary",
  external,
  className,
  children,
  ...props
}: Omit<ComponentPropsWithoutRef<typeof Link>, "href"> & {
  href: string
  variant?: DesktopButtonVariant
  external?: boolean
}) {
  return (
    <Link
      href={href}
      className={desktopButtonClass(variant, { className })}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      {...props}
    >
      {children}
    </Link>
  )
}

/* ------------------------------------------------------------------ */
/* Pílulas, chips de ícone, chips de filtro                            */
/* ------------------------------------------------------------------ */

/** Pílula 11/700, padding 10x5, raio total, fundo = cor 14%. outline = branco com borda (ex.: relógio). */
export function DesktopPill({
  tone = "amber",
  dot,
  outline,
  children,
  className,
}: {
  tone?: DesktopTone
  dot?: boolean
  outline?: boolean
  children: ReactNode
  className?: string
}) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-[5px] text-[11px] font-bold leading-none tabular-nums",
        outline ? "border border-[#ECE7E0] bg-white/85 text-[#1F1B16]" : desktopToneSoft[tone],
        className,
      )}
    >
      {dot && <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-current" />}
      {children}
    </span>
  )
}

const chipBox = { 32: "h-8 w-8 rounded-[10px]", 40: "h-10 w-10 rounded-[14px]", 44: "h-11 w-11 rounded-[14px]" } as const
const chipIcon = { 32: "h-4 w-4", 40: "h-[19px] w-[19px]", 44: "h-[21px] w-[21px]" } as const

/** Chip de ícone (32/40/44), fundo cor 14%. */
export function DesktopIconChip({
  icon: Icon,
  tone = "amber",
  size = 40,
  className,
}: {
  icon: LucideIcon
  tone?: DesktopTone
  size?: keyof typeof chipBox
  className?: string
}) {
  return (
    <span aria-hidden className={cn("flex shrink-0 items-center justify-center", chipBox[size], desktopToneSoft[tone], className)}>
      <Icon className={chipIcon[size]} strokeWidth={2} />
    </span>
  )
}

export interface DesktopChipOption<T extends string> {
  value: T
  label: string
  count?: number
}

/** Chips de filtro em linha, com contador. Ativo #1F1B16; inativo branco 80% com borda. */
export function DesktopChips<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  className,
}: {
  options: DesktopChipOption<T>[]
  value: T
  onChange: (value: T) => void
  ariaLabel: string
  className?: string
}) {
  return (
    <div role="group" aria-label={ariaLabel} className={cn("flex flex-wrap gap-2", className)}>
      {options.map((opt) => {
        const active = opt.value === value
        return (
          <button
            key={opt.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(opt.value)}
            className={cn(
              "inline-flex h-9 items-center gap-2 rounded-full px-3.5 text-[13px] font-semibold transition-colors duration-150",
              active
                ? "bg-[#1F1B16] font-bold text-white"
                : "border-[1.5px] border-white/95 bg-white/80 text-[#6B6157] hover:bg-white hover:text-[#1F1B16]",
              desktopFocus,
            )}
          >
            {opt.label}
            {opt.count !== undefined && (
              <span
                className={cn(
                  "inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold tabular-nums",
                  active ? "bg-white/15 text-white" : "bg-[#1F1B16]/[0.06] text-[#6B6157]",
                )}
              >
                {opt.count}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Stat card e linha de lista                                          */
/* ------------------------------------------------------------------ */

/** Stat card: padding 18, raio 22, rótulo 13/600, chip de ícone 32 à direita, valor 24/800, detalhe 11/500. */
export function DesktopStatCard({
  label,
  value,
  detail,
  icon,
  iconTone = "amber",
  valueTone = "dark",
  className,
}: {
  label: ReactNode
  value: ReactNode
  detail?: ReactNode
  icon?: LucideIcon
  iconTone?: DesktopTone
  valueTone?: DesktopTone
  className?: string
}) {
  return (
    <div className={cn(desktopCardClass, "flex min-w-0 flex-col p-[18px]", className)}>
      <div className="flex items-start justify-between gap-2">
        <p className="truncate pt-1.5 text-[13px] font-semibold text-[#6B6157]">{label}</p>
        {icon && <DesktopIconChip icon={icon} tone={iconTone} size={32} />}
      </div>
      <p className={cn("mt-2 truncate text-[24px] font-extrabold leading-tight tracking-[-0.01em] tabular-nums", desktopToneText[valueTone])}>
        {value}
      </p>
      {detail && <p className="mt-2 truncate text-[11px] font-medium text-[#6B6157]">{detail}</p>}
    </div>
  )
}

/**
 * Classes de linha de tabela/lista: altura mínima 64, divisor, hover branco 80%.
 * selected = fundo âmbar 10% + borda esquerda 3 âmbar.
 */
export function desktopListRowClass(selected?: boolean, className?: string) {
  return cn(
    "relative flex min-h-16 w-full items-center gap-3 border-b border-[#ECE7E0] px-4 py-3 text-left transition-colors duration-150 last:border-b-0",
    selected
      ? "bg-[#E3A008]/10 shadow-[inset_3px_0_0_#E3A008]"
      : "hover:bg-white/80",
    desktopFocus,
    className,
  )
}

/* ------------------------------------------------------------------ */
/* Estados: aviso, vazio                                               */
/* ------------------------------------------------------------------ */

/**
 * Aviso de tela. tone "offline" (âmbar, wifi-off), "error" (vermelho), "warning" (âmbar).
 * onRetry mostra "Tentar novamente"; onDismiss mostra "Dispensar". Sem detalhes técnicos.
 */
export function DesktopNotice({
  tone = "error",
  title,
  description,
  icon,
  onRetry,
  retryLabel = "Tentar novamente",
  onDismiss,
  action,
  className,
}: {
  tone?: "offline" | "error" | "warning"
  title: string
  description?: ReactNode
  icon?: LucideIcon
  onRetry?: () => void
  retryLabel?: string
  onDismiss?: () => void
  /** Ação extra no lugar dos botões padrão. */
  action?: ReactNode
  className?: string
}) {
  const Icon = icon ?? (tone === "offline" ? WifiOff : AlertTriangle)
  const isError = tone === "error"
  return (
    <div
      role={isError ? "alert" : "status"}
      className={cn(
        "flex items-center gap-3 rounded-[18px] border px-4 py-3",
        isError ? "border-[#C1440E]/20 bg-[#C1440E]/[0.08]" : "border-[#E3A008]/30 bg-[#E3A008]/[0.10]",
        className,
      )}
    >
      <Icon aria-hidden className={cn("h-5 w-5 shrink-0", isError ? "text-[#C1440E]" : "text-[#A16207]")} />
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-extrabold text-[#1F1B16]">{title}</p>
        {description && <p className="mt-0.5 text-[12px] font-medium text-[#6B6157]">{description}</p>}
      </div>
      {action}
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className={cn(
            "h-9 shrink-0 rounded-[12px] bg-white/85 px-3.5 text-[12px] font-bold hover:bg-white",
            isError ? "text-[#C1440E]" : "text-[#A16207]",
            desktopFocus,
          )}
        >
          {retryLabel}
        </button>
      )}
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className={cn("h-9 shrink-0 rounded-[12px] px-3 text-[12px] font-bold text-[#6B6157] hover:bg-white/60", desktopFocus)}
        >
          Dispensar
        </button>
      )}
    </div>
  )
}

/** Hook para avisos dispensáveis: volta a aparecer quando a chave muda (ex.: novo erro). */
export function useDismissible(key: string | number | null) {
  const [dismissedKey, setDismissedKey] = useState<string | number | null>(null)
  return { dismissed: key !== null && dismissedKey === key, dismiss: () => setDismissedKey(key) }
}

/** Lista vazia: cartão tracejado com ícone 40 mudo, título, descrição e próximo passo. */
export function DesktopEmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon: LucideIcon
  title: string
  description?: ReactNode
  action?: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-2 rounded-[22px] border-[1.5px] border-dashed border-[#1F1B16]/12 bg-white/40 px-6 py-8 text-center",
        className,
      )}
    >
      <Icon aria-hidden className="h-10 w-10 text-[#9C9188]" strokeWidth={1.75} />
      <p className="mt-1 text-[14px] font-extrabold text-[#1F1B16]">{title}</p>
      {description && <p className="max-w-[340px] text-[12px] font-medium text-[#6B6157]">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Modal desktop (substitui o bottom sheet a partir de 1024px)         */
/* ------------------------------------------------------------------ */

export interface DesktopModalContentProps {
  title: ReactNode
  subtitle?: ReactNode
  children: ReactNode
  /** Botões do rodapé alinhados à direita (use <DesktopModalButton>). */
  footer?: ReactNode
  /** Largura em px (padrão 880, do SPEC). */
  width?: number
  /** Desliga o fechamento ao clicar fora (ex.: formulário com dados digitados). */
  preventOutsideClose?: boolean
  className?: string
  bodyClassName?: string
}

/**
 * Conteúdo do modal desktop: centrado, 880, raio 32, fundo #FBF9F5, padding 32, scrim #1F1B16 45%.
 * Cabeçalho: título 22/800 + subtítulo + X. Rodapé fixo com divisor, 24 acima e 32 abaixo.
 * Deve ficar dentro de um Root do Radix Dialog: passe na prop `desktop` do <AdminSheet>
 * ou use <DesktopModal>, que já monta o Root.
 */
export function DesktopModalContent({
  title,
  subtitle,
  children,
  footer,
  width = 880,
  preventOutsideClose,
  className,
  bodyClassName,
}: DesktopModalContentProps) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-[100] bg-[#1F1B16]/45 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 duration-200 motion-reduce:animate-none" />
      <DialogPrimitive.Content
        {...(subtitle ? {} : { "aria-describedby": undefined })}
        onInteractOutside={preventOutsideClose ? (e) => e.preventDefault() : undefined}
        style={{ width: `min(${width}px, calc(100vw - 48px))` }}
        className={cn(
          ADMIN_PORTAL_SCOPE,
          "fixed left-1/2 top-1/2 z-[100] flex max-h-[calc(100dvh-48px)] -translate-x-1/2 -translate-y-1/2 flex-col rounded-[32px] bg-[#FBF9F5] shadow-[0_32px_80px_rgba(31,27,22,0.28)] outline-none",
          "data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 duration-200 motion-reduce:animate-none",
          className,
        )}
      >
        <div className="flex shrink-0 items-start gap-4 px-8 pb-4 pt-8">
          <div className="min-w-0 flex-1">
            <DialogPrimitive.Title className="text-[22px] font-extrabold leading-tight tracking-[-0.01em] text-[#1F1B16]">
              {title}
            </DialogPrimitive.Title>
            {subtitle && (
              <DialogPrimitive.Description className="mt-1 text-[13px] font-medium text-[#6B6157]">
                {subtitle}
              </DialogPrimitive.Description>
            )}
          </div>
          <DialogPrimitive.Close
            aria-label="Fechar"
            className={cn(
              "flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] bg-[#1F1B16]/[0.06] text-[#1F1B16] transition-colors hover:bg-[#1F1B16]/10",
              desktopFocus,
            )}
          >
            <X className="h-5 w-5" />
          </DialogPrimitive.Close>
        </div>

        <div className={cn("flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-8", footer ? "pb-6" : "pb-8", bodyClassName)}>
          {children}
        </div>

        {footer && (
          <div className="mx-8 flex shrink-0 items-center justify-end gap-3 border-t border-[#ECE7E0] pb-8 pt-6">{footer}</div>
        )}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  )
}

/** Modal desktop completo (Root + conteúdo). */
export function DesktopModal({
  open,
  onOpenChange,
  ...props
}: DesktopModalContentProps & { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DesktopModalContent {...props} />
    </DialogPrimitive.Root>
  )
}

/** Botão do rodapé do modal: altura 44, raio 15. ghost = 140 de largura mínima, primary = 180. */
export function DesktopModalButton({
  variant = "primary",
  className,
  type = "button",
  ...props
}: ComponentPropsWithoutRef<"button"> & { variant?: "primary" | "ghost" | "danger" }) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex h-11 items-center justify-center gap-2 rounded-[15px] px-5 text-[14px] font-bold transition-[transform,opacity,box-shadow] duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none",
        variant === "primary" &&
          "min-w-[180px] bg-gradient-to-br from-[#F5B31B] to-[#E0850C] text-[#1F1B16] shadow-[0_8px_18px_rgba(227,160,8,0.28)]",
        variant === "ghost" && "min-w-[140px] border border-[#ECE7E0] bg-white text-[#1F1B16] hover:bg-white/80",
        variant === "danger" && "min-w-[180px] bg-[#C1440E] text-white",
        desktopFocus,
        className,
      )}
      {...props}
    />
  )
}
