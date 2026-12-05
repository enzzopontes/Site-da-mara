"use client"

import * as React from "react"
import * as AlertDialogPrimitive from "@radix-ui/react-alert-dialog"
import { Trash2 } from "lucide-react"

interface ClearCartDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
  isSubmitting?: boolean
}

export function ClearCartDialog({
  open,
  onOpenChange,
  onConfirm,
  isSubmitting = false,
}: ClearCartDialogProps) {
  return (
    <AlertDialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <AlertDialogPrimitive.Portal>
        {/* Backdrop suave com blur e fade-in */}
        <AlertDialogPrimitive.Overlay
          className="fixed inset-0 z-50 bg-[rgba(36,18,10,0.5)] backdrop-blur-xs transition-opacity duration-300 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0"
        />

        {/* Container responsivo: Bottom Sheet no Mobile e Modal Centralizado no Desktop */}
        <AlertDialogPrimitive.Content
          className="fixed bottom-0 sm:bottom-auto sm:top-1/2 left-0 sm:left-1/2 -translate-x-0 sm:-translate-x-1/2 sm:-translate-y-1/2 z-50 w-full sm:max-w-md bg-white sm:rounded-3xl p-6 shadow-2xl border-[#ECE7E0] outline-hidden rounded-t-[28px] border-0 max-lg:px-5 font-b-body transition-all duration-300 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:slide-out-to-bottom sm:data-[state=closed]:zoom-out-95 data-[state=open]:slide-in-from-bottom sm:data-[state=open]:zoom-in-95"
        >
          {/* Indicador de puxar (Drag Handle) no Mobile */}
          <div className="w-12 h-1.5 rounded-full mx-auto mb-4 sm:hidden bg-b-border" />

          {/* Cabeçalho com Ícone Estilizado da Lixeira */}
          <div className="flex flex-col items-center text-center space-y-3">
            <div className="w-14 h-14 border-red-100 flex items-center justify-center rounded-full bg-[#FDE3E1] text-b-red border-0 shadow-none">
              <Trash2 className="w-7 h-7 stroke-[2.2]" />
            </div>

            <div className="space-y-1">
              <AlertDialogPrimitive.Title className="font-black font-b-display text-2xl leading-[30px] tracking-[-0.3px] text-b-ink">
                Deseja esvaziar sua sacola?
              </AlertDialogPrimitive.Title>

              <AlertDialogPrimitive.Description className="leading-relaxed max-w-xs mx-auto text-sm font-semibold text-b-ink-secondary">
                Todos os itens e cupons aplicados serão removidos da sua sacola.
              </AlertDialogPrimitive.Description>
            </div>
          </div>

          {/* Ações (Botoes de Cancelar e Esvaziar) */}
          <div className="grid grid-cols-2 gap-3 mt-6">
            <AlertDialogPrimitive.Cancel asChild>
              <button
                type="button"
                disabled={isSubmitting}
                className="h-12 border-[#ECE7E0] text-sm active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50 max-lg:h-[52px] rounded-[26px] border-0 bg-b-cream hover:bg-b-cream-dark text-b-ink font-extrabold"
              >
                Cancelar
              </button>
            </AlertDialogPrimitive.Cancel>

            <AlertDialogPrimitive.Action asChild>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={(e) => {
                  e.preventDefault()
                  onOpenChange(false)
                  onConfirm()
                }}
                className="h-12 text-white text-sm shadow-sm hover:shadow active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50 flex items-center justify-center max-lg:h-[52px] rounded-[26px] bg-b-red hover:bg-b-red-dark font-extrabold"
              >
                {isSubmitting ? "Esvaziando..." : "Esvaziar sacola"}
              </button>
            </AlertDialogPrimitive.Action>
          </div>
        </AlertDialogPrimitive.Content>
      </AlertDialogPrimitive.Portal>
    </AlertDialogPrimitive.Root>
  )
}
