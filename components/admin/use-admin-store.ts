"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { storeStatusManager, type StoreStatus } from "@/lib/store-status-manager"
import { appToast } from "@/lib/app-toast"

export type AdminStoreAction = "store" | "delivery" | "fee" | "auto" | "schedule" | "feeValue"

const DEFAULT_OPEN = "10:00"
const DEFAULT_CLOSE = "22:30"

function nowInIacanga() {
  return new Date().toLocaleTimeString("pt-BR", {
    timeZone: "America/Sao_Paulo",
    hour: "2-digit",
    minute: "2-digit",
  })
}

/**
 * Estado e ações da loja para o painel admin (mesmas regras do <BusinessHours showToggle>):
 * abrir/fechar manual, entregas, taxa, horário automático e volta ao automático.
 */
export function useAdminStore() {
  const [status, setStatus] = useState<StoreStatus | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [busy, setBusy] = useState<AdminStoreAction | null>(null)
  const [currentTime, setCurrentTime] = useState("")
  const mounted = useRef(true)

  const refresh = useCallback(async () => {
    try {
      const s = await storeStatusManager.getStatus({ strict: true })
      if (!mounted.current) return
      setStatus(s)
      setError(false)
    } catch {
      if (mounted.current) setError(true)
    } finally {
      if (mounted.current) setLoading(false)
    }
  }, [])

  useEffect(() => {
    mounted.current = true
    setCurrentTime(nowInIacanga())
    refresh()
    const clock = setInterval(() => setCurrentTime(nowInIacanga()), 15000)
    const poll = setInterval(refresh, 15000)
    const onChanged = (e: Event) => {
      const detail = (e as CustomEvent<StoreStatus | undefined>).detail
      if (detail) setStatus(detail)
      else refresh()
    }
    window.addEventListener("store-status-changed", onChanged)
    return () => {
      mounted.current = false
      clearInterval(clock)
      clearInterval(poll)
      window.removeEventListener("store-status-changed", onChanged)
    }
  }, [refresh])

  const run = useCallback(
    async <T,>(action: AdminStoreAction, fn: () => Promise<T>, errorTitle: string): Promise<T | undefined> => {
      setBusy(action)
      try {
        const result = await fn()
        await refresh()
        return result
      } catch {
        appToast.error(errorTitle, "Verifique a conexão e tente de novo.")
        return undefined
      } finally {
        if (mounted.current) setBusy(null)
      }
    },
    [refresh],
  )

  const openTime = status?.openTime || DEFAULT_OPEN
  const closeTime = status?.closeTime || DEFAULT_CLOSE

  const toggleStore = useCallback(async () => {
    const isOpenNow = await run("store", () => storeStatusManager.toggleStoreStatus(), "Não foi possível mudar o status da loja")
    if (isOpenNow === undefined) return
    appToast.info(
      isOpenNow ? "Loja Aberta Manualmente" : "Loja Fechada Manualmente",
      `Sobreposição manual ativa. O status retornará ao agendamento automático no próximo ciclo (${isOpenNow ? closeTime : openTime}).`,
    )
  }, [run, openTime, closeTime])

  const toggleDelivery = useCallback(async () => {
    const enabled = await run("delivery", () => storeStatusManager.toggleDeliveryStatus(), "Não foi possível mudar as entregas")
    if (enabled === undefined) return
    appToast.success(enabled ? "Entregas ativadas" : "Entregas pausadas")
  }, [run])

  const toggleFee = useCallback(async () => {
    const enabled = await run("fee", () => storeStatusManager.toggleDeliveryFeeStatus(), "Não foi possível mudar a taxa")
    if (enabled === undefined) return
    appToast.success(enabled ? "Taxa de entrega ativada" : "Taxa de entrega desativada")
  }, [run])

  const resetToAuto = useCallback(async () => {
    const result = await run("auto", () => storeStatusManager.resetToAutoSchedule(), "Não foi possível voltar ao automático")
    if (result === undefined) return
    appToast.success("Modo Automático Restaurado", "A loja voltou a seguir estritamente o horário programado de funcionamento.")
  }, [run])

  const saveSchedule = useCallback(
    async (open: string, close: string, auto: boolean) => {
      const result = await run("schedule", () => storeStatusManager.updateSchedule(open, close, auto), "Erro ao salvar horários")
      if (result === undefined) return false
      appToast.success("Horários Salvos com Sucesso!", `Abertura programada: ${open} | Fechamento programado: ${close}`)
      return true
    },
    [run],
  )

  /** Salva o valor da taxa e, se mudou, liga/desliga a cobrança. */
  const saveFee = useCallback(
    async (fee: number, enabled: boolean) => {
      const result = await run(
        "feeValue",
        async () => {
          await storeStatusManager.updateDeliveryFee(fee)
          const current = await storeStatusManager.getStatus({ strict: true })
          if ((current.isDeliveryFeeEnabled ?? true) !== enabled) {
            await storeStatusManager.toggleDeliveryFeeStatus()
          }
          return true
        },
        "Erro ao salvar a taxa",
      )
      if (!result) return false
      appToast.success("Taxa de entrega salva", enabled ? `Cobrança ativa: R$ ${fee.toFixed(2).replace(".", ",")}` : "Cobrança desativada")
      return true
    },
    [run],
  )

  return {
    status,
    loading,
    error,
    /** Terminou de carregar sem status: os valores padrão abaixo não são reais. */
    unavailable: !loading && !status,
    busy,
    currentTime,
    refresh,
    isOpen: status?.isOpen ?? true,
    isDeliveryEnabled: status?.isDeliveryEnabled ?? true,
    isDeliveryFeeEnabled: status?.isDeliveryFeeEnabled ?? true,
    deliveryFee: status?.deliveryFee ?? 3,
    isManualOverride: status?.manualOverride ?? false,
    autoSchedule: status?.autoSchedule ?? true,
    waitTimeMin: status?.waitTimeMin ?? 30,
    waitTimeMax: status?.waitTimeMax ?? 45,
    openTime,
    closeTime,
    toggleStore,
    toggleDelivery,
    toggleFee,
    resetToAuto,
    saveSchedule,
    saveFee,
  }
}

export type AdminStore = ReturnType<typeof useAdminStore>
