"use client"

import { useEffect, useState, type FormEvent } from "react"
import { Clock, RotateCcw } from "lucide-react"
import { cn } from "@/lib/utils"
import { AdminPill, AdminSwitch, adminFocus } from "@/components/admin/admin-kit"
import {
  AdminField,
  AdminSegmented,
  AdminSheet,
  AdminSheetBlock,
  AdminSheetButton,
  adminInputClass,
} from "@/components/admin/admin-sheet"
import { useAdminStore, type AdminStore } from "@/components/admin/use-admin-store"

const brl = (v: number) => `R$ ${v.toFixed(2).replace(".", ",")}`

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
    <div className="flex items-center justify-between gap-3">
      <label htmlFor={id} className="min-w-0 flex-1">
        <span className="block text-[13px] font-bold text-[#1F1B16]">{label}</span>
        {hint && <span className="block text-[11px] font-medium text-[#6B6157]">{hint}</span>}
      </label>
      <AdminSwitch id={id} checked={checked} disabled={disabled} onCheckedChange={onChange} />
    </div>
  )
}

/**
 * Popup "Horários de funcionamento". Mesmas funções do modal do <BusinessHours>:
 * abertura/fechamento, ciclo automático, modo atual e "Voltar ao automático".
 * showControls inclui abrir/fechar loja, entregas e taxa (substitui o modal completo no mobile).
 */
export function AdminHoursSheet({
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

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (invalid) return
    const ok = await store.saveSchedule(openInput, closeInput, autoInput)
    if (ok) onOpenChange(false)
  }

  return (
    <AdminSheet
      open={open}
      onOpenChange={onOpenChange}
      title={showControls ? "Horários & entrega" : "Horários de funcionamento"}
      subtitle="Abertura e fechamento automáticos"
      footer={
        <>
          <AdminSheetButton variant="ghost" onClick={() => onOpenChange(false)}>
            Cancelar
          </AdminSheetButton>
          <AdminSheetButton type="submit" form="admin-hours-form" disabled={saving || invalid}>
            {saving ? "Salvando..." : "Salvar horários"}
          </AdminSheetButton>
        </>
      }
    >
      {/* Situação atual */}
      <div className="flex flex-wrap items-center gap-1.5">
        <AdminPill tone="neutral">
          <Clock aria-hidden className="h-3 w-3" />
          Iacanga-SP: {store.currentTime || "--:--"}
        </AdminPill>
        <AdminPill tone={store.unavailable ? "amber" : store.isOpen ? "green" : "red"} dot>
          {store.unavailable ? "Status indisponível" : store.isOpen ? "Loja aberta" : "Loja fechada"}
        </AdminPill>
        {!store.unavailable && store.isOpen && (
          <AdminPill tone="amber">
            Fila: {store.waitTimeMin}-{store.waitTimeMax} min
          </AdminPill>
        )}
      </div>

      {store.error && (
        <p role="alert" className="text-[12px] font-semibold text-[#C1440E]">
          Não foi possível atualizar o status agora. Os valores abaixo podem estar desatualizados.
        </p>
      )}

      {showControls && (
        <AdminSheetBlock>
          <SwitchRow
            id="sheet-store-open"
            label={store.unavailable ? "Status indisponível" : store.isOpen ? "Loja aberta" : "Loja fechada"}
            hint="Forçar abrir ou fechar agora"
            checked={!store.unavailable && store.isOpen}
            disabled={!store.status || store.busy !== null}
            onChange={store.toggleStore}
          />
          <div className="h-px bg-[#ECE7E0]" />
          <SwitchRow
            id="sheet-delivery"
            label="Entregas"
            hint={store.unavailable ? "Indisponível" : store.isDeliveryEnabled ? "Ativas" : "Pausadas"}
            checked={!store.unavailable && store.isDeliveryEnabled}
            disabled={!store.status || store.busy !== null}
            onChange={store.toggleDelivery}
          />
          <div className="h-px bg-[#ECE7E0]" />
          <SwitchRow
            id="sheet-fee"
            label="Taxa de entrega"
            hint={store.unavailable ? "Indisponível" : store.isDeliveryFeeEnabled ? `Taxa ativa (${brl(store.deliveryFee)})` : "Taxa desativada"}
            checked={!store.unavailable && store.isDeliveryFeeEnabled}
            disabled={!store.status || store.busy !== null}
            onChange={store.toggleFee}
          />
        </AdminSheetBlock>
      )}

      <form id="admin-hours-form" onSubmit={handleSubmit} className="flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-3">
          <AdminField label="Abertura" htmlFor="admin-open-time" error={!openInput ? "Informe o horário" : undefined}>
            <input
              id="admin-open-time"
              type="time"
              required
              value={openInput}
              disabled={!store.status}
              onChange={(e) => setOpenInput(e.target.value)}
              aria-invalid={!openInput}
              className={adminInputClass}
            />
          </AdminField>
          <AdminField label="Fechamento" htmlFor="admin-close-time" error={!closeInput ? "Informe o horário" : undefined}>
            <input
              id="admin-close-time"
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
            id="admin-auto-schedule"
            label="Ciclo automático"
            hint="Abre e fecha a loja no horário programado sem precisar de ninguém online."
            checked={autoInput}
            onChange={() => setAutoInput((v) => !v)}
          />
        </AdminSheetBlock>
      </form>

      <AdminSheetBlock className="gap-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[12px] font-semibold text-[#6B6157]">Modo atual</span>
          {store.unavailable ? (
            <AdminPill tone="amber">Indisponível</AdminPill>
          ) : store.isManualOverride ? (
            <AdminPill tone="amber">Sobreposição manual ativa</AdminPill>
          ) : (
            <AdminPill tone="blue">
              Automático ({store.openTime} às {store.closeTime})
            </AdminPill>
          )}
        </div>
        {store.isManualOverride && (
          <button
            type="button"
            onClick={store.resetToAuto}
            disabled={store.busy !== null}
            className={cn(
              "inline-flex min-h-11 items-center justify-center gap-2 rounded-[14px] border border-[#ECE7E0] bg-white text-[13px] font-bold text-[#2563EB] active:scale-[0.98] disabled:opacity-50",
              adminFocus,
            )}
          >
            <RotateCcw aria-hidden className="h-4 w-4" />
            {store.busy === "auto" ? "Voltando..." : "Voltar ao automático"}
          </button>
        )}
      </AdminSheetBlock>

      <p className="text-[11px] font-medium leading-relaxed text-[#9C9188]">
        Forçar abrir ou fechar vale até o próximo horário programado ({openInput || store.openTime} ou{" "}
        {closeInput || store.closeTime}). Depois a loja volta a seguir o ciclo normalmente.
      </p>
    </AdminSheet>
  )
}

const FEE_PRESETS = ["2", "3", "4", "5"] as const

function parseFee(raw: string): number | null {
  const normalized = raw.replace(/[^\d,.]/g, "").replace(",", ".")
  if (!normalized) return null
  const n = Number(normalized)
  if (!Number.isFinite(n)) return null
  return Math.round(n * 100) / 100
}

/** Popup "Taxa de entrega": valor, atalhos R$ 2–5 e cobrança ativa. */
export function AdminFeeSheet({
  store,
  open,
  onOpenChange,
}: {
  store: AdminStore
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [raw, setRaw] = useState(store.deliveryFee.toFixed(2).replace(".", ","))
  const [enabled, setEnabled] = useState(store.isDeliveryFeeEnabled)

  useEffect(() => {
    if (!open) return
    setRaw(store.deliveryFee.toFixed(2).replace(".", ","))
    setEnabled(store.isDeliveryFeeEnabled)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, store.loading, Boolean(store.status)])

  const fee = parseFee(raw)
  const error = fee === null ? "Informe um valor, ex.: 3,00" : fee < 0 || fee > 50 ? "Use um valor entre R$ 0,00 e R$ 50,00" : undefined
  const preset = fee !== null && FEE_PRESETS.find((p) => Number(p) === fee)
  const saving = store.busy === "feeValue"

  const handleConfirm = async () => {
    if (fee === null || error) return
    const ok = await store.saveFee(fee, enabled)
    if (ok) onOpenChange(false)
  }

  return (
    <AdminSheet
      open={open}
      onOpenChange={onOpenChange}
      title="Taxa de entrega"
      subtitle="Valor padrão do delivery"
      footer={
        <>
          <AdminSheetButton variant="ghost" onClick={() => onOpenChange(false)}>
            Voltar
          </AdminSheetButton>
          <AdminSheetButton onClick={handleConfirm} disabled={saving || !store.status || Boolean(error)}>
            {saving ? "Salvando..." : "Confirmar taxa"}
          </AdminSheetButton>
        </>
      }
    >
      <AdminSheetBlock className="items-center gap-1 py-6">
        <label htmlFor="admin-fee-value" className="sr-only">
          Valor da taxa em reais
        </label>
        <div className="flex items-baseline justify-center gap-1.5">
          <span className="text-[40px] font-extrabold leading-none text-[#1F1B16]">R$</span>
          <input
            id="admin-fee-value"
            inputMode="decimal"
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
            onBlur={() => fee !== null && !error && setRaw(fee.toFixed(2).replace(".", ","))}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? "admin-fee-value-error" : undefined}
            className="w-[5.2ch] bg-transparent text-[40px] font-extrabold leading-none tabular-nums text-[#1F1B16] focus:outline-none"
          />
        </div>
        <span className="text-[12px] font-medium text-[#9C9188]">Valor da taxa</span>
        {error && (
          <p id="admin-fee-value-error" role="alert" className="text-[11px] font-semibold text-[#C1440E]">
            {error}
          </p>
        )}
      </AdminSheetBlock>

      <AdminSegmented
        ariaLabel="Valores rápidos"
        options={FEE_PRESETS.map((p) => ({ value: p, label: `R$ ${p}` }))}
        value={preset || null}
        onChange={(v) => setRaw(`${v},00`)}
      />

      <AdminSheetBlock>
        <SwitchRow id="admin-fee-enabled" label="Cobrança de taxa ativa" checked={enabled} onChange={() => setEnabled((v) => !v)} />
      </AdminSheetBlock>
    </AdminSheet>
  )
}

function StoreSheetWithState({ onOpenChange }: { onOpenChange: (open: boolean) => void }) {
  const store = useAdminStore()
  return <AdminHoursSheet store={store} open onOpenChange={onOpenChange} showControls />
}

/**
 * Popup completo da loja (status, entregas, taxa e horários) com estado próprio.
 * Só consulta o banco enquanto está aberto. Use no layout e na tela "Mais".
 */
export function AdminStoreSheetHost({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  if (!open) return null
  return <StoreSheetWithState onOpenChange={onOpenChange} />
}
