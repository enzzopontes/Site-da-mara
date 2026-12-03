"use client"

// Peças compartilhadas pelas telas de marketing (cupons, campanhas, promoções e banners da Home)
// a partir de 1024px. Compõe o kit desktop (admin-desktop-kit) e o kit de popup (admin-sheet);
// não redefine componentes deles e não altera nada abaixo de 1024px.

import type { ReactNode } from "react"
import { cn } from "@/lib/utils"
import { AdminSkeleton, AdminSwitch } from "@/components/admin/admin-kit"
import { DesktopModal, DesktopModalButton, DesktopPage, desktopCardClass } from "@/components/admin/admin-desktop-kit"

/** Linha de modal desktop com rótulo, ajuda e switch (fundo branco 75%, raio 18). */
export function DesktopSwitchRow({
  label,
  hint,
  checked,
  onCheckedChange,
  disabled,
  tone = "default",
  className,
}: {
  label: string
  hint?: ReactNode
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  disabled?: boolean
  /** amber = destaque âmbar (ex.: banner no carrossel). */
  tone?: "default" | "amber"
  className?: string
}) {
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-4 rounded-[18px] border p-4",
        tone === "amber" ? "border-[#E3A008]/35 bg-[#E3A008]/[0.08]" : "border-[#ECE7E0] bg-white/75",
        className,
      )}
    >
      <div className="min-w-0">
        <p className="text-[13px] font-bold text-[#1F1B16]">{label}</p>
        {hint && <p className="mt-0.5 text-[12px] font-medium text-[#6B6157]">{hint}</p>}
      </div>
      <AdminSwitch checked={checked} onCheckedChange={onCheckedChange} label={label} disabled={disabled} />
    </div>
  )
}

/** Rótulo de seção dentro de modal: 11/700 caixa alta, mudo. */
export function DesktopModalSectionLabel({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <p className="text-[11px] font-bold uppercase tracking-[0.04em] text-[#6B6157]">{children}</p>
      {aside && <div className="shrink-0 text-[12px] font-medium text-[#9C9188]">{aside}</div>}
    </div>
  )
}

/** Confirmação desktop (substitui o AlertDialog antigo). Largura 520, rodapé Cancelar + ação. */
export function DesktopConfirmModal({
  open,
  onClose,
  title,
  description,
  cancelLabel = "Cancelar",
  confirmLabel,
  destructive,
  onConfirm,
  children,
}: {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  cancelLabel?: string
  confirmLabel: string
  destructive?: boolean
  onConfirm: () => void
  children?: ReactNode
}) {
  return (
    <DesktopModal
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose()
      }}
      width={520}
      title={title}
      subtitle={description}
      footer={
        <>
          <DesktopModalButton variant="ghost" onClick={onClose}>
            {cancelLabel}
          </DesktopModalButton>
          <DesktopModalButton variant={destructive ? "danger" : "primary"} onClick={onConfirm}>
            {confirmLabel}
          </DesktopModalButton>
        </>
      }
    >
      {children}
    </DesktopModal>
  )
}

/** Skeleton desktop das telas de marketing: cabeçalho, stats opcionais e cartões com a altura final. */
export function DesktopMarketingSkeleton({ stats = 0, cards = 4 }: { stats?: number; cards?: number }) {
  return (
    <DesktopPage role="status" aria-busy="true" aria-label="Carregando">
      <div className="flex items-end justify-between gap-6">
        <div className="flex flex-col gap-2">
          <AdminSkeleton className="h-3.5 w-40" />
          <AdminSkeleton className="h-9 w-72" />
          <AdminSkeleton className="h-3.5 w-96" />
        </div>
        <AdminSkeleton className="h-11 w-40 rounded-[14px]" />
      </div>
      {stats > 0 && (
        <div className="grid gap-5" style={{ gridTemplateColumns: `repeat(${stats}, minmax(0, 1fr))` }}>
          {Array.from({ length: stats }, (_, i) => (
            <AdminSkeleton key={i} className="h-[112px] rounded-[22px]" />
          ))}
        </div>
      )}
      <AdminSkeleton className="h-9 w-80 rounded-full" />
      <div className="grid grid-cols-2 gap-5">
        {Array.from({ length: cards }, (_, i) => (
          <div key={i} className={cn(desktopCardClass, "flex h-[196px] flex-col gap-3 p-5")}>
            <AdminSkeleton className="h-6 w-32 rounded-full" />
            <AdminSkeleton className="h-5 w-3/4" />
            <AdminSkeleton className="h-4 w-1/2" />
            <AdminSkeleton className="mt-auto h-11 w-full rounded-[14px]" />
          </div>
        ))}
      </div>
    </DesktopPage>
  )
}
