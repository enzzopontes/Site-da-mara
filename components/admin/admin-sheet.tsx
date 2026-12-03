"use client"

// Bottom sheet do painel admin (abaixo de 1024px) e peças de formulário dos popups.
// Renderiza em portal, por isso aplica o escopo de fonte/cor no próprio conteúdo.

import type { ComponentPropsWithoutRef, ReactNode } from "react"
import * as DialogPrimitive from "@radix-ui/react-dialog"
import { X } from "lucide-react"
import { cn } from "@/lib/utils"
import { Dialog } from "@/components/ui/dialog"
import { ADMIN_PORTAL_SCOPE, adminFocus, useAdminIsDesktop } from "@/components/admin/admin-kit"

export interface AdminSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: ReactNode
  subtitle?: ReactNode
  children: ReactNode
  /** Botões do rodapé (use <AdminSheetButton>). Ficam fixos e afastados da borda inferior. */
  footer?: ReactNode
  /**
   * A partir de 1024px, renderiza este <DialogContent> (de "@/components/ui/dialog") no lugar da folha.
   * Use para manter o desktop exatamente como era ao migrar um Dialog existente.
   * Sem esta prop, o desktop mostra a mesma folha centralizada.
   */
  desktop?: ReactNode
  /** Classes extras do contêiner da folha (mobile). */
  className?: string
  /** Desliga o fechamento ao tocar fora (ex.: formulário com dados digitados). */
  preventOutsideClose?: boolean
}

export function AdminSheet({
  open,
  onOpenChange,
  title,
  subtitle,
  children,
  footer,
  desktop,
  className,
  preventOutsideClose,
}: AdminSheetProps) {
  const isDesktop = useAdminIsDesktop()

  if (isDesktop && desktop) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        {desktop}
      </Dialog>
    )
  }

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[100] bg-[#2A2119]/75 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 duration-200" />
        <DialogPrimitive.Content
          {...(subtitle ? {} : { "aria-describedby": undefined })}
          onInteractOutside={preventOutsideClose ? (e) => e.preventDefault() : undefined}
          className={cn(
            ADMIN_PORTAL_SCOPE,
            "fixed z-[100] flex max-h-[92dvh] flex-col bg-[#FBF9F5] shadow-[0_-12px_40px_rgba(42,33,25,0.25)] outline-none",
            isDesktop
              ? "left-1/2 top-1/2 w-[min(560px,calc(100%-2rem))] -translate-x-1/2 -translate-y-1/2 rounded-[32px] data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 duration-200"
              : "inset-x-0 bottom-0 mx-auto w-full max-w-[640px] rounded-t-[32px] data-[state=open]:animate-in data-[state=open]:slide-in-from-bottom data-[state=closed]:animate-out data-[state=closed]:slide-out-to-bottom duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:animate-none",
            className,
          )}
        >
          {/* Puxador */}
          {!isDesktop && <div aria-hidden className="mx-auto mt-2.5 h-[5px] w-11 shrink-0 rounded-full bg-[#1F1B16]/18" />}

          {/* Cabeçalho */}
          <div className="flex shrink-0 items-start gap-3 px-5 pb-3 pt-4">
            <div className="min-w-0 flex-1">
              <DialogPrimitive.Title className="text-[21px] font-extrabold leading-tight tracking-[-0.01em] text-[#1F1B16]">
                {title}
              </DialogPrimitive.Title>
              {subtitle && (
                <DialogPrimitive.Description className="mt-0.5 text-[12px] font-medium text-[#6B6157]">
                  {subtitle}
                </DialogPrimitive.Description>
              )}
            </div>
            <DialogPrimitive.Close
              aria-label="Fechar"
              className={cn("-mr-2 -mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[#6B6157] active:bg-[#1F1B16]/5", adminFocus)}
            >
              <X className="h-[18px] w-[18px]" />
            </DialogPrimitive.Close>
          </div>

          {/* Corpo rolável */}
          <div
            className={cn(
              "flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain px-5",
              footer ? "pb-3" : "pb-[calc(32px+env(safe-area-inset-bottom))]",
            )}
          >
            {children}
          </div>

          {/* Rodapé: afastado da borda inferior + área segura do iOS */}
          {footer && (
            <div className="grid shrink-0 auto-cols-fr grid-flow-col gap-3 border-t border-[#ECE7E0]/70 px-5 pt-3 pb-[calc(32px+env(safe-area-inset-bottom))]">
              {footer}
            </div>
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}

/** Botão de rodapé de popup: raio 15, py 14, 13/800, mesma largura dos vizinhos. */
export function AdminSheetButton({
  variant = "primary",
  className,
  type = "button",
  ...props
}: ComponentPropsWithoutRef<"button"> & { variant?: "primary" | "ghost" | "danger" }) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-[15px] px-3 py-3.5 text-[13px] font-extrabold transition-[transform,opacity] active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50",
        variant === "primary" &&
          "bg-gradient-to-br from-[#F5B31B] to-[#E0850C] text-[#1F1B16] shadow-[0_8px_18px_rgba(227,160,8,0.28)]",
        variant === "ghost" && "border border-[#ECE7E0] bg-white text-[#1F1B16]",
        variant === "danger" && "bg-[#C1440E] text-white",
        adminFocus,
        className,
      )}
      {...props}
    />
  )
}

/** Classes da caixa de campo: padding 14x12, raio 14, branco 85%, borda linha, 13/600. */
export const adminInputClass =
  "w-full min-h-12 rounded-[14px] border border-[#ECE7E0] bg-white/85 px-3.5 py-3 text-[13px] font-semibold text-[#1F1B16] placeholder:font-medium placeholder:text-[#9C9188] focus:border-[#E3A008] focus:outline-none focus:ring-2 focus:ring-[#E3A008]/30 disabled:opacity-60 aria-[invalid=true]:border-[#C1440E]"

/** Campo com rótulo 11/700 e erro inline. */
export function AdminField({
  label,
  htmlFor,
  error,
  hint,
  children,
  className,
}: {
  label: ReactNode
  htmlFor: string
  error?: string
  hint?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <label htmlFor={htmlFor} className="text-[11px] font-bold text-[#6B6157]">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${htmlFor}-error`} role="alert" className="text-[11px] font-semibold text-[#C1440E]">
          {error}
        </p>
      ) : (
        hint && <p className="text-[11px] font-medium text-[#9C9188]">{hint}</p>
      )}
    </div>
  )
}

/** Bloco de conteúdo dentro do popup: raio 18, padding 14, branco 75%, borda. */
export function AdminSheetBlock({ className, ...props }: ComponentPropsWithoutRef<"div">) {
  return <div className={cn("flex flex-col gap-2.5 rounded-[18px] border border-[#ECE7E0] bg-white/75 p-3.5", className)} {...props} />
}

/** Controle segmentado: fundo escuro 6%, item ativo escuro. */
export function AdminSegmented<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  className,
}: {
  options: { value: T; label: string }[]
  value: T | null
  onChange: (value: T) => void
  ariaLabel: string
  className?: string
}) {
  return (
    <div role="radiogroup" aria-label={ariaLabel} className={cn("flex gap-1 rounded-[16px] bg-[#1F1B16]/[0.06] p-1", className)}>
      {options.map((opt) => {
        const active = opt.value === value
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(opt.value)}
            className={cn(
              "min-h-10 flex-1 rounded-[12px] py-[9px] text-[12px] font-bold transition-colors",
              active ? "bg-[#1F1B16] text-white" : "text-[#6B6157]",
              adminFocus,
            )}
          >
            {opt.label}
          </button>
        )
      })}
    </div>
  )
}

/** Área de imagem dos popups: gradiente quente, raio 18. */
export function AdminImageArea({ className, ...props }: ComponentPropsWithoutRef<"div">) {
  return (
    <div
      className={cn("relative flex items-center justify-center overflow-hidden rounded-[18px] bg-gradient-to-br from-[#FFE9B8] to-[#F6BC5C]", className)}
      {...props}
    />
  )
}
