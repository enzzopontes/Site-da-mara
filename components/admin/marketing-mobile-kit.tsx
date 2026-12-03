"use client"

// Peças compartilhadas pelas telas de marketing (cupons, campanhas, promoções) abaixo de 1024px.
// Compõe o kit existente (admin-kit / admin-sheet); não redefine componentes dele.

import type { ReactNode } from "react"
import { AdminScreen, AdminSkeleton, AdminSwitch } from "@/components/admin/admin-kit"
import { AdminSheet, AdminSheetButton } from "@/components/admin/admin-sheet"

/** Linha de popup com rótulo e switch. */
export function AdminSwitchRow({
  label,
  hint,
  checked,
  onCheckedChange,
}: {
  label: string
  hint?: string
  checked: boolean
  onCheckedChange: (checked: boolean) => void
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-[18px] border border-[#ECE7E0] bg-white/75 p-3.5">
      <div className="min-w-0">
        <p className="text-[13px] font-bold text-[#1F1B16]">{label}</p>
        {hint && <p className="mt-0.5 text-[11px] font-medium text-[#6B6157]">{hint}</p>}
      </div>
      <AdminSwitch checked={checked} onCheckedChange={onCheckedChange} label={label} />
    </div>
  )
}

/** Confirmação em folha (abaixo de 1024px). No desktop cada tela mantém o AlertDialog. */
export function AdminConfirmSheet({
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
    <AdminSheet
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose()
      }}
      title={title}
      subtitle={description}
      footer={
        <>
          <AdminSheetButton variant="ghost" onClick={onClose}>
            {cancelLabel}
          </AdminSheetButton>
          <AdminSheetButton variant={destructive ? "danger" : "primary"} onClick={onConfirm}>
            {confirmLabel}
          </AdminSheetButton>
        </>
      }
    >
      {children}
    </AdminSheet>
  )
}

/** Skeleton de tela: cabeçalho, blocos e cartões com as alturas aproximadas do conteúdo final. */
export function AdminMarketingSkeleton({ stats = false }: { stats?: boolean }) {
  return (
    <div role="status" aria-busy="true" aria-label="Carregando">
      <AdminScreen>
        <AdminSkeleton className="h-11 w-56" />
        {stats && (
          <div className="grid grid-cols-3 gap-2.5">
            {[0, 1, 2].map((i) => (
              <AdminSkeleton key={i} className="h-[68px] rounded-[18px]" />
            ))}
          </div>
        )}
        <AdminSkeleton className="h-[120px] rounded-[22px]" />
        <AdminSkeleton className="h-[164px] rounded-[22px]" />
        <AdminSkeleton className="h-[164px] rounded-[22px]" />
      </AdminScreen>
    </div>
  )
}
