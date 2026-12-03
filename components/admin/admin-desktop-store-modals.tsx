"use client"

// Popup "Horários de funcionamento" no desktop (modal 880). Mesmas funções do
// <AdminHoursSheet> do mobile e do antigo <BusinessHours showToggle>: abertura, fechamento,
// ciclo automático, modo atual, "Voltar ao automático" e (showControls) loja, entregas e taxa.

import { useEffect, useState, type FormEvent } from "react"
import { Clock, RotateCcw } from "lucide-react"
import { cn } from "@/lib/utils"
import { AdminSwitch } from "@/components/admin/admin-kit"
import { AdminField, AdminSheetBlock, adminInputClass } from "@/components/admin/admin-sheet"
import { DesktopModal, DesktopModalButton, DesktopPill, desktopFocus } from "@/components/admin/admin-desktop-kit"
import { useAdminStore, type AdminStore } from "@/components/admin/use-admin-store"

const brl = (v: number) => `R$ ${v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

function SwitchRow({
  id,
  label,
  hint,
  checked,
  disabled,
  onChange,
}: {
  id: string
  label: string
  hint?: string
  checked: boolean
  disabled?: boolean
  onChange: () => void
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <label htmlFor={id} className="min-w-0 flex-1 cursor-pointer">
        <span className="block text-[13px] font-bold text-[#1F1B16]">{label}</span>
        {hint && <span className="block text-[12px] font-medium text-[#6B6157]">{hint}</span>}
      </label>
      <AdminSwitch id={id} checked={checked} disabled={disabled} onCheckedChange={onChange} />
    </div>
  )
}

function SectionLabel({ children }: { children: string }) {
  return <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#9C9188]">{children}</p>
}

export function AdminDesktopHoursModal({
  store,
  open,
  onOpenChange,
  showControls = false,
}: {
  store: AdminStore
  open: boolean
  onOpenChange: (open: boolean) => void
  showControls?: boolean
}) {
  const [openInput, setOpenInput] = useState(store.openTime)
  const [closeInput, setCloseInput] = useState(store.closeTime)
  const [autoInput, setAutoInput] = useState(store.autoSchedule)

  // Recarrega os valores salvos ao abrir e quando o status termina de carregar
  useEffect(() => {
    if (!open) return
    setOpenInput(store.openTime)
    setCloseInput(store.closeTime)
    setAutoInput(store.autoSchedule)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, store.loading, Boolean(store.status)])

  const invalid = !store.status || !openInput || !closeInput
  const saving = store.busy === "schedule"
  const dirty = openInput !== store.openTime || closeInput !== store.closeTime || autoInput !== store.autoSchedule

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (invalid) return
    const ok = await store.saveSchedule(openInput, closeInput, autoInput)
    if (ok) onOpenChange(false)
  }

  return (
    <DesktopModal
      open={open}
      onOpenChange={onOpenChange}
      title={showControls ? "Horários & entrega" : "Horários de funcionamento"}
      subtitle="Abertura e fechamento automáticos da loja"
      preventOutsideClose={dirty}
      footer={
        <>
          <DesktopModalButton variant="ghost" onClick={() => onOpenChange(false)}>
            Cancelar
          </DesktopModalButton>
          <DesktopModalButton type="submit" form="admin-desktop-hours-form" disabled={saving || invalid}>
            {saving ? "Salvando..." : "Salvar horários"}
          </DesktopModalButton>
        </>
      }
    >
      {store.error && (
        <p role="alert" className="rounded-[14px] bg-[#C1440E]/[0.08] px-3.5 py-2.5 text-[12px] font-semibold text-[#C1440E]">
          Não foi possível atualizar o status agora. Os valores abaixo podem estar desatualizados.
        </p>
      )}

      <div className="grid grid-cols-2 gap-6">
        {/* Esquerda: horário programado */}
        <form id="admin-desktop-hours-form" onSubmit={handleSubmit} className="flex flex-col gap-4">
          <SectionLabel>Horário programado</SectionLabel>
          <div className="grid grid-cols-2 gap-3">
            <AdminField label="Abertura" htmlFor="admin-desktop-open-time" error={!openInput ? "Informe o horário" : undefined}>
              <input
                id="admin-desktop-open-time"
                type="time"
                required
                value={openInput}
                disabled={!store.status}
                onChange={(e) => setOpenInput(e.target.value)}
                aria-invalid={!openInput}
                className={adminInputClass}
              />
            </AdminField>
            <AdminField label="Fechamento" htmlFor="admin-desktop-close-time" error={!closeInput ? "Informe o horário" : undefined}>
              <input
                id="admin-desktop-close-time"
                type="time"
                required
                value={closeInput}
                disabled={!store.status}
                onChange={(e) => setCloseInput(e.target.value)}
                aria-invalid={!closeInput}
                className={adminInputClass}
              />
            </AdminField>
          </div>

          <AdminSheetBlock>
            <SwitchRow
              id="admin-desktop-auto-schedule"
              label="Ativar ciclo automático"
              hint="Abre e fecha a loja no horário programado sem precisar de ninguém online."
              checked={autoInput}
              onChange={() => setAutoInput((v) => !v)}
            />
          </AdminSheetBlock>

          <p className="text-[12px] font-medium leading-relaxed text-[#9C9188]">
            Forçar abrir ou fechar vale até o próximo horário programado ({openInput || store.openTime} ou{" "}
            {closeInput || store.closeTime}). Depois a loja volta a seguir o ciclo normalmente.
          </p>
        </form>

        {/* Direita: situação atual e controles */}
        <div className="flex flex-col gap-4">
          <SectionLabel>Situação agora</SectionLabel>
          <div className="flex flex-wrap items-center gap-1.5">
            <DesktopPill outline>
              <Clock aria-hidden className="h-3 w-3" />
              Iacanga-SP: {store.currentTime || "--:--"}
            </DesktopPill>
            <DesktopPill tone={store.unavailable ? "amber" : store.isOpen ? "green" : "red"} dot>
              {store.unavailable ? "Status indisponível" : store.isOpen ? "Loja aberta" : "Loja fechada"}
            </DesktopPill>
            {!store.unavailable && store.isOpen && (
              <DesktopPill tone="amber">
                Fila: {store.waitTimeMin}-{store.waitTimeMax} min
              </DesktopPill>
            )}
          </div>

          {showControls && (
            <AdminSheetBlock>
              <SwitchRow
                id="desktop-store-open"
                label={store.unavailable ? "Status indisponível" : store.isOpen ? "Loja aberta" : "Loja fechada"}
                hint="Forçar abrir ou fechar agora"
                checked={!store.unavailable && store.isOpen}
                disabled={!store.status || store.busy !== null}
                onChange={store.toggleStore}
              />
              <div className="h-px bg-[#ECE7E0]" />
              <SwitchRow
                id="desktop-delivery"
                label="Entregas"
                hint={store.unavailable ? "Indisponível" : store.isDeliveryEnabled ? "Ativas" : "Pausadas"}
                checked={!store.unavailable && store.isDeliveryEnabled}
                disabled={!store.status || store.busy !== null}
                onChange={store.toggleDelivery}
              />
              <div className="h-px bg-[#ECE7E0]" />
              <SwitchRow
                id="desktop-fee"
                label="Taxa de entrega"
                hint={store.unavailable ? "Indisponível" : store.isDeliveryFeeEnabled ? `Taxa ativa (${brl(store.deliveryFee)})` : "Taxa desativada"}
                checked={!store.unavailable && store.isDeliveryFeeEnabled}
                disabled={!store.status || store.busy !== null}
                onChange={store.toggleFee}
              />
            </AdminSheetBlock>
          )}

          <AdminSheetBlock className="gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-semibold text-[#6B6157]">Modo atual</span>
              {store.unavailable ? (
                <DesktopPill tone="amber">Indisponível</DesktopPill>
              ) : store.isManualOverride ? (
                <DesktopPill tone="amber">Sobreposição manual ativa</DesktopPill>
              ) : (
                <DesktopPill tone="blue">
                  Automático ({store.openTime} às {store.closeTime})
                </DesktopPill>
              )}
            </div>
            {store.isManualOverride ? (
              <button
                type="button"
                onClick={store.resetToAuto}
                disabled={store.busy !== null}
                className={cn(
                  "inline-flex h-11 items-center justify-center gap-2 rounded-[14px] border border-[#ECE7E0] bg-white text-[13px] font-bold text-[#2563EB] hover:bg-white/80 disabled:opacity-50",
                  desktopFocus,
                )}
              >
                <RotateCcw aria-hidden className="h-4 w-4" />
                {store.busy === "auto" ? "Voltando..." : "Voltar ao automático"}
              </button>
            ) : (
              <p className="text-[12px] font-medium text-[#9C9188]">
                Ao forçar abrir ou fechar, aparece aqui o botão &quot;Voltar ao automático&quot;.
              </p>
            )}
          </AdminSheetBlock>
        </div>
      </div>
    </DesktopModal>
  )
}

function StoreModalWithState({ onOpenChange }: { onOpenChange: (open: boolean) => void }) {
  const store = useAdminStore()
  return <AdminDesktopHoursModal store={store} open onOpenChange={onOpenChange} showControls />
}

/**
 * Popup completo da loja no desktop (status, entregas, taxa e horários) com estado próprio.
 * Só consulta o banco enquanto está aberto. Usado pela topbar e pela barra lateral.
 */
export function AdminDesktopStoreModalHost({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  if (!open) return null
  return <StoreModalWithState onOpenChange={onOpenChange} />
}
