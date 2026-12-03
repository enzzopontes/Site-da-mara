"use client"

// Kit visual "vidro claro" do painel admin (abaixo de 1024px).
// Valores exatos do SPEC do app (C:\dev\Batatop-app\.agents\design-admin\SPEC.md).
// Tudo aqui é escopado: nada altera estilos globais nem telas de cliente.

import Link from "next/link"
import { useSyncExternalStore, type ComponentPropsWithoutRef, type ReactNode } from "react"
import { AlertTriangle, ChevronLeft, ChevronRight, Search, X, type LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { adminFont } from "@/components/admin/admin-font"

/* ------------------------------------------------------------------ */
/* Tokens                                                              */
/* ------------------------------------------------------------------ */

export const adminTokens = {
  bg: "#F8F6F2",
  sheet: "#FBF9F5",
  text: "#1F1B16",
  sub: "#6B6157",
  mute: "#9C9188",
  amber: "#E3A008",
  red: "#C1440E",
  amberText: "#A16207",
  green: "#15803D",
  blue: "#2563EB",
  purple: "#7C3AED",
  line: "#ECE7E0",
} as const

export type AdminTone = "amber" | "amberText" | "red" | "green" | "blue" | "purple" | "dark" | "neutral"

/** Fundo 14% + texto na cor do tom (pílulas e chips de ícone). */
const toneSoft: Record<AdminTone, string> = {
  amber: "bg-[#E3A008]/14 text-[#A16207]",
  amberText: "bg-[#A16207]/14 text-[#A16207]",
  red: "bg-[#C1440E]/14 text-[#C1440E]",
  green: "bg-[#15803D]/14 text-[#15803D]",
  blue: "bg-[#2563EB]/14 text-[#2563EB]",
  purple: "bg-[#7C3AED]/14 text-[#7C3AED]",
  dark: "bg-[#1F1B16]/10 text-[#1F1B16]",
  neutral: "bg-[#6B6157]/12 text-[#6B6157]",
}

export const toneText: Record<AdminTone, string> = {
  amber: "text-[#A16207]",
  amberText: "text-[#A16207]",
  red: "text-[#C1440E]",
  green: "text-[#15803D]",
  blue: "text-[#2563EB]",
  purple: "text-[#7C3AED]",
  dark: "text-[#1F1B16]",
  neutral: "text-[#6B6157]",
}

/**
 * Classes para elementos fora da árvore do layout (portais, sheets).
 * Define a fonte e a cor base sem depender de herança.
 */
export const ADMIN_PORTAL_SCOPE = cn(
  adminFont.variable,
  "font-[family-name:var(--font-admin)] text-[#1F1B16] antialiased",
)

/** Classes para o contêiner raiz do layout: o visual novo só vale abaixo de 1024px. */
export const ADMIN_LAYOUT_SCOPE = cn(
  adminFont.variable,
  "max-lg:font-[family-name:var(--font-admin)] max-lg:bg-[#F8F6F2] max-lg:text-[#1F1B16] max-lg:antialiased",
)

/** Foco visível padrão do kit. */
export const adminFocus =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A008] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F8F6F2]"

/* ------------------------------------------------------------------ */
/* Breakpoint                                                          */
/* ------------------------------------------------------------------ */

const DESKTOP_QUERY = "(min-width: 1024px)"

function subscribeDesktop(callback: () => void) {
  const mql = window.matchMedia(DESKTOP_QUERY)
  mql.addEventListener("change", callback)
  return () => mql.removeEventListener("change", callback)
}

/** true a partir de 1024px (lg). No servidor retorna false. */
export function useAdminIsDesktop() {
  return useSyncExternalStore(
    subscribeDesktop,
    () => window.matchMedia(DESKTOP_QUERY).matches,
    () => false,
  )
}

/* ------------------------------------------------------------------ */
/* Fundo                                                               */
/* ------------------------------------------------------------------ */

/**
 * Auras de cor do fundo. Usa gradiente radial (sem filter blur) para não pesar no celular.
 * Use uma vez por tela; o layout já renderiza uma fixa atrás do conteúdo.
 */
export function AdminAuras({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#F8F6F2]", className)}>
      {/* Figma: elipses d=320/300 com blur 120. Aqui: área = d + 2x120, centro igual ao do frame de 390. */}
      <div
        className="absolute h-[560px] w-[560px]"
        style={{ right: -230, top: -210, background: "radial-gradient(circle closest-side, rgba(255,197,61,0.45) 0%, rgba(255,197,61,0.3) 30%, rgba(255,197,61,0) 100%)" }}
      />
      <div
        className="absolute h-[540px] w-[540px]"
        style={{ left: -280, top: 180, background: "radial-gradient(circle closest-side, rgba(255,122,61,0.18) 0%, rgba(255,122,61,0.12) 30%, rgba(255,122,61,0) 100%)" }}
      />
      <div
        className="absolute h-[540px] w-[540px]"
        style={{ right: -230, top: 520, background: "radial-gradient(circle closest-side, rgba(143,184,255,0.2) 0%, rgba(143,184,255,0.13) 30%, rgba(143,184,255,0) 100%)" }}
      />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Estrutura de tela                                                   */
/* ------------------------------------------------------------------ */

/** Contêiner de tela: padding lateral 20, gap 12 entre blocos. */
export function AdminScreen({
  header,
  children,
  className,
}: {
  header?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <div className={cn("relative mx-auto flex w-full max-w-[640px] flex-col gap-3 px-5 pt-[calc(16px+env(safe-area-inset-top))] pb-5", className)}>
      {header}
      {children}
    </div>
  )
}

/**
 * Cabeçalho de tela.
 * variant "tab": título 26/800 (telas das abas). "inner": 24/800 com botão voltar.
 */
export function AdminHeader({
  kicker,
  title,
  variant = "tab",
  backHref,
  backLabel = "Voltar",
  action,
  className,
}: {
  kicker?: ReactNode
  title: ReactNode
  variant?: "tab" | "inner"
  backHref?: string
  backLabel?: string
  action?: ReactNode
  className?: string
}) {
  return (
    <header className={cn("flex items-center gap-3 pb-1", className)}>
      {variant === "inner" && backHref && (
        <Link
          href={backHref}
          aria-label={backLabel}
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] border-[1.5px] border-white/95 bg-white text-[#1F1B16] shadow-[0_6px_16px_rgba(122,90,32,0.08)] active:scale-[0.97] transition-transform",
            adminFocus,
          )}
        >
          <ChevronLeft className="h-5 w-5" />
        </Link>
      )}
      <div className="min-w-0 flex-1">
        {kicker && <p className="truncate text-[12px] font-semibold text-[#6B6157]">{kicker}</p>}
        <h1
          className={cn(
            "truncate font-extrabold leading-tight tracking-[-0.02em] text-[#1F1B16]",
            variant === "tab" ? "text-[26px]" : "text-[24px]",
          )}
        >
          {title}
        </h1>
      </div>
      {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
    </header>
  )
}

type HeaderActionProps = {
  icon: LucideIcon
  label: string
  primary?: boolean
  badge?: number
  className?: string
} & (
  | { href: string; external?: boolean; onClick?: never }
  | { href?: never; external?: never; onClick: () => void }
)

/** Ação do cabeçalho 44x44, raio 14. primary = gradiente âmbar (use para "+"). */
export function AdminHeaderAction(props: HeaderActionProps) {
  const { icon: Icon, label, primary, badge, className } = props
  const classes = cn(
    "relative flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] transition-transform active:scale-[0.96]",
    primary
      ? "bg-gradient-to-br from-[#F5B31B] to-[#E0850C] text-[#1F1B16] shadow-[0_8px_18px_rgba(227,160,8,0.28)]"
      : "border-[1.5px] border-white/95 bg-white/64 text-[#1F1B16] shadow-[0_10px_28px_rgba(122,90,32,0.08)]",
    adminFocus,
    className,
  )
  const content = (
    <>
      <Icon className="h-5 w-5" aria-hidden />
      {badge !== undefined && badge > 0 && (
        <span className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#C1440E] px-1 text-[10px] font-extrabold text-white ring-2 ring-[#F8F6F2]">
          {badge > 99 ? "99+" : badge}
        </span>
      )}
    </>
  )
  if (props.href !== undefined) {
    return (
      <Link
        href={props.href}
        aria-label={label}
        title={label}
        className={classes}
        {...(props.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      >
        {content}
      </Link>
    )
  }
  return (
    <button type="button" onClick={props.onClick} aria-label={label} title={label} className={classes}>
      {content}
    </button>
  )
}

/** Título de seção 16/800 com ação opcional à direita (12/700 âmbar texto). */
export function AdminSectionTitle({
  title,
  actionLabel,
  actionHref,
  onAction,
  as: Tag = "h2",
  className,
}: {
  title: ReactNode
  actionLabel?: string
  actionHref?: string
  onAction?: () => void
  as?: "h2" | "h3"
  className?: string
}) {
  const actionClass = cn("rounded-md px-1 py-1 text-[12px] font-bold text-[#A16207] active:opacity-70", adminFocus)
  return (
    <div className={cn("flex items-center justify-between gap-3", className)}>
      <Tag className="text-[16px] font-extrabold text-[#1F1B16]">{title}</Tag>
      {actionLabel && actionHref && (
        <Link href={actionHref} className={actionClass}>
          {actionLabel}
        </Link>
      )}
      {actionLabel && !actionHref && onAction && (
        <button type="button" onClick={onAction} className={actionClass}>
          {actionLabel}
        </button>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Cartão de vidro                                                     */
/* ------------------------------------------------------------------ */

/** Classes do cartão vidro: branco 64%, borda branca 95% 1.5, raio 22, sombra quente, sem blur. */
export const glassCardClass =
  "rounded-[22px] border-[1.5px] border-white/95 bg-white/64 shadow-[0_10px_28px_rgba(122,90,32,0.08)]"

export function GlassCard({
  className,
  padded = true,
  ...props
}: ComponentPropsWithoutRef<"div"> & { padded?: boolean }) {
  return <div className={cn(glassCardClass, padded && "flex flex-col gap-2.5 p-4", className)} {...props} />
}

/* ------------------------------------------------------------------ */
/* Botões                                                              */
/* ------------------------------------------------------------------ */

export type AdminButtonVariant = "primary" | "ghost" | "danger" | "dark"

/** Classes de botão (para usar em <Link> também). Altura 44, raio 14, 13/700. */
export function adminButtonClass(variant: AdminButtonVariant = "primary", className?: string) {
  return cn(
    "inline-flex h-11 select-none items-center justify-center gap-2 rounded-[14px] px-4 text-[13px] font-bold transition-[transform,opacity] active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50",
    variant === "primary" &&
      "bg-gradient-to-br from-[#F5B31B] to-[#E0850C] text-[#1F1B16] shadow-[0_8px_18px_rgba(227,160,8,0.28)]",
    variant === "ghost" && "border border-[#ECE7E0] bg-white/70 text-[#1F1B16]",
    variant === "danger" && "border border-[#ECE7E0] bg-white/70 text-[#C1440E]",
    variant === "dark" && "bg-[#1F1B16] text-white",
    adminFocus,
    className,
  )
}

export function AdminButton({
  variant = "primary",
  className,
  type = "button",
  ...props
}: ComponentPropsWithoutRef<"button"> & { variant?: AdminButtonVariant }) {
  return <button type={type} className={adminButtonClass(variant, className)} {...props} />
}

/* ------------------------------------------------------------------ */
/* Pílula, chip de ícone, chips de filtro, switch                      */
/* ------------------------------------------------------------------ */

/** Pílula de status: padding 10x5, raio total, 11/700, fundo = cor 14%. */
export function AdminPill({
  tone = "amber",
  dot,
  children,
  className,
}: {
  tone?: AdminTone
  dot?: boolean
  children: ReactNode
  className?: string
}) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-[5px] text-[11px] font-bold leading-none",
        toneSoft[tone],
        className,
      )}
    >
      {dot && <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-current" />}
      {children}
    </span>
  )
}

const iconChipSize = { 40: "h-10 w-10", 44: "h-11 w-11", 52: "h-[52px] w-[52px]", 56: "h-14 w-14" } as const
const iconSize = { 40: "h-[19px] w-[19px]", 44: "h-[21px] w-[21px]", 52: "h-[25px] w-[25px]", 56: "h-[27px] w-[27px]" } as const

/** Chip de ícone quadrado (40/44/52/56), raio 14, fundo cor 14%, ícone ~48%. */
export function AdminIconChip({
  icon: Icon,
  tone = "amber",
  size = 40,
  className,
}: {
  icon: LucideIcon
  tone?: AdminTone
  size?: keyof typeof iconChipSize
  className?: string
}) {
  return (
    <span aria-hidden className={cn("flex shrink-0 items-center justify-center rounded-[14px]", iconChipSize[size], toneSoft[tone], className)}>
      <Icon className={iconSize[size]} strokeWidth={2} />
    </span>
  )
}

export interface AdminChipOption<T extends string> {
  value: T
  label: string
  count?: number
}

/** Chips de filtro (quebram linha, gap 6). Ativo escuro, inativo branco 80%. */
export function AdminChips<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  className,
}: {
  options: AdminChipOption<T>[]
  value: T
  onChange: (value: T) => void
  ariaLabel: string
  className?: string
}) {
  return (
    <div role="group" aria-label={ariaLabel} className={cn("flex flex-wrap gap-1.5", className)}>
      {options.map((opt) => {
        const active = opt.value === value
        return (
          <button
            key={opt.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(opt.value)}
            className={cn(
              "inline-flex min-h-9 items-center gap-1 rounded-full px-3.5 py-2 text-[12px] font-bold transition-colors",
              active ? "bg-[#1F1B16] text-white" : "border border-white/95 bg-white/80 text-[#6B6157]",
              adminFocus,
            )}
          >
            {opt.label}
            {opt.count !== undefined && <span className="tabular-nums">{opt.count}</span>}
          </button>
        )
      })}
    </div>
  )
}

/** Switch 44x26 (bolinha 20). Ligado âmbar, desligado escuro 15%. */
export function AdminSwitch({
  checked,
  onCheckedChange,
  label,
  disabled,
  id,
  className,
}: {
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  /** Rótulo acessível (obrigatório se não houver <label htmlFor>) */
  label?: string
  disabled?: boolean
  id?: string
  className?: string
}) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        "relative inline-flex h-[26px] w-11 shrink-0 items-center rounded-full p-[3px] transition-colors duration-200 disabled:opacity-50",
        checked ? "bg-[#E3A008]" : "bg-[#1F1B16]/15",
        adminFocus,
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          "h-5 w-5 rounded-full bg-white shadow-[0_2px_4px_rgba(31,27,22,0.2)] transition-transform duration-200 motion-reduce:transition-none",
          checked ? "translate-x-[18px]" : "translate-x-0",
        )}
      />
    </button>
  )
}

/* ------------------------------------------------------------------ */
/* Busca, stat, linha de navegação                                     */
/* ------------------------------------------------------------------ */

/** Campo de busca em cartão (raio 16, padding 13). */
export function AdminSearchField({
  value,
  onChange,
  placeholder,
  ariaLabel,
  className,
}: {
  value: string
  onChange: (value: string) => void
  placeholder: string
  ariaLabel?: string
  className?: string
}) {
  return (
    <div
      className={cn(
        "relative flex items-center gap-2.5 rounded-[16px] border-[1.5px] border-white/95 bg-white/64 px-[13px] shadow-[0_10px_28px_rgba(122,90,32,0.08)] focus-within:ring-2 focus-within:ring-[#E3A008]",
        className,
      )}
    >
      <Search aria-hidden className="h-4 w-4 shrink-0 text-[#9C9188]" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel || placeholder}
        className="h-[46px] min-w-0 flex-1 bg-transparent text-[13px] font-medium text-[#1F1B16] placeholder:text-[#9C9188] focus:outline-none [&::-webkit-search-cancel-button]:hidden"
      />
      {value.length > 0 && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Limpar busca"
          className={cn("-mr-1.5 flex h-8 w-8 items-center justify-center rounded-full text-[#9C9188] active:bg-[#1F1B16]/5", adminFocus)}
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  )
}

/** Cartão de estatística. compact = versão em trio (padding 12, raio 18, rótulo 10, valor 22). */
export function AdminStatCard({
  label,
  value,
  detail,
  tone = "dark",
  compact,
  className,
}: {
  label: ReactNode
  value: ReactNode
  detail?: ReactNode
  tone?: AdminTone
  compact?: boolean
  className?: string
}) {
  return (
    <div
      className={cn(
        "flex min-w-0 flex-col gap-1 border-[1.5px] border-white/95 bg-white/64 shadow-[0_10px_28px_rgba(122,90,32,0.08)]",
        compact ? "rounded-[18px] p-3" : "rounded-[22px] p-3.5",
        className,
      )}
    >
      <p className={cn("truncate font-semibold text-[#6B6157]", compact ? "text-[10px]" : "text-[11px]")}>{label}</p>
      <p className={cn("truncate font-extrabold tabular-nums leading-tight tracking-[-0.01em]", toneText[tone], compact ? "text-[22px]" : "text-[24px]")}>
        {value}
      </p>
      {detail && <p className="truncate text-[11px] font-medium text-[#9C9188]">{detail}</p>}
    </div>
  )
}

type NavRowProps = {
  icon: LucideIcon
  title: ReactNode
  subtitle?: ReactNode
  tone?: AdminTone
  trailing?: ReactNode
  className?: string
} & (
  | { href: string; external?: boolean; onClick?: never }
  | { href?: never; external?: never; onClick: () => void }
)

/** Linha-cartão de navegação (tela "Mais"): chip 52 + título 16/800 + sub + seta. */
export function AdminNavRow(props: NavRowProps) {
  const { icon, title, subtitle, tone = "amber", trailing, className } = props
  const classes = cn(glassCardClass, "flex w-full items-center gap-3.5 p-4 text-left transition-transform active:scale-[0.99]", adminFocus, className)
  const content = (
    <>
      <AdminIconChip icon={icon} tone={tone} size={52} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[16px] font-extrabold text-[#1F1B16]">{title}</span>
        {subtitle && <span className="block truncate text-[13px] font-medium text-[#6B6157]">{subtitle}</span>}
      </span>
      {trailing ?? <ChevronRight aria-hidden className="h-5 w-5 shrink-0 text-[#9C9188]" />}
    </>
  )
  if (props.href !== undefined) {
    return (
      <Link
        href={props.href}
        className={classes}
        {...(props.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      >
        {content}
      </Link>
    )
  }
  return (
    <button type="button" onClick={props.onClick} className={classes}>
      {content}
    </button>
  )
}

/* ------------------------------------------------------------------ */
/* Estados: skeleton, vazio, erro                                      */
/* ------------------------------------------------------------------ */

/** Bloco de skeleton no tom do kit. Passe as dimensões do conteúdo final. */
export function AdminSkeleton({ className }: { className?: string }) {
  // <span> em bloco: pode ficar dentro de <p> (ex.: valor do AdminStatCard) sem HTML inválido
  return <span aria-hidden className={cn("block animate-pulse rounded-[14px] bg-[#1F1B16]/[0.07] motion-reduce:animate-none", className)} />
}

export function AdminEmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon: LucideIcon
  title: string
  description?: string
  action?: ReactNode
  className?: string
}) {
  return (
    <div className={cn("flex flex-col items-center gap-2 px-4 py-6 text-center", className)}>
      <AdminIconChip icon={Icon} tone="amber" size={52} />
      <p className="mt-1 text-[14px] font-extrabold text-[#1F1B16]">{title}</p>
      {description && <p className="max-w-[280px] text-[12px] font-medium text-[#6B6157]">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}

/** Banner de erro com ação de recuperação. Não mostra detalhes técnicos. */
export function AdminErrorBanner({
  title,
  description,
  onRetry,
  retryLabel = "Tentar de novo",
  className,
}: {
  title: string
  description?: string
  onRetry?: () => void
  retryLabel?: string
  className?: string
}) {
  return (
    <div role="alert" className={cn("flex items-start gap-3 rounded-[18px] border border-[#C1440E]/20 bg-[#C1440E]/[0.08] p-3.5", className)}>
      <AlertTriangle aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-[#C1440E]" />
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-extrabold text-[#1F1B16]">{title}</p>
        {description && <p className="mt-0.5 text-[12px] font-medium text-[#6B6157]">{description}</p>}
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className={cn("shrink-0 rounded-[12px] bg-white/80 px-3 py-2 text-[12px] font-bold text-[#C1440E] active:scale-[0.97]", adminFocus)}
        >
          {retryLabel}
        </button>
      )}
    </div>
  )
}
