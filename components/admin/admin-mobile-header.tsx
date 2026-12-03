"use client"

import { Clock } from "lucide-react"
import { AdminHeader, AdminHeaderAction, AdminPill, AdminSearchField } from "@/components/admin/admin-kit"
import { ADMIN_MORE_HREF, findAdminNavEntry, isAdminTabRoute } from "@/components/admin/admin-nav"
import type { AdminHeaderSearchConfig } from "@/components/admin/admin-header-search-context"

/**
 * Cabeçalho genérico do layout abaixo de 1024px, para telas que ainda não desenham o próprio.
 * Telas das abas: sem voltar. Telas do "Mais": voltar para a tela Mais.
 */
export function AdminMobileHeader({
  pathname,
  isStoreOpen,
  onOpenStoreSheet,
  searchConfig,
  searchQuery,
  onSearchChange,
}: {
  pathname: string
  isStoreOpen: boolean
  onOpenStoreSheet: () => void
  searchConfig: AdminHeaderSearchConfig | null
  searchQuery: string
  onSearchChange: (value: string) => void
}) {
  const entry = findAdminNavEntry(pathname)
  const isTab = isAdminTabRoute(pathname)

  return (
    <div className="flex flex-col gap-3 px-5 pt-[calc(16px+env(safe-area-inset-top))] pb-2">
      <AdminHeader
        variant={isTab ? "tab" : "inner"}
        backHref={isTab ? undefined : ADMIN_MORE_HREF}
        backLabel="Voltar para Mais"
        kicker={
          <span className="flex items-center gap-1.5">
            <span aria-hidden className={`h-1.5 w-1.5 shrink-0 rounded-full ${isStoreOpen ? "bg-[#22C55E]" : "bg-[#C1440E]"}`} />
            {entry?.fullName || "Portal do Parceiro"}
          </span>
        }
        title={entry?.label || "Painel Admin"}
        action={
          <>
            <AdminPill tone={isStoreOpen ? "green" : "red"} className="max-[359px]:hidden">
              {isStoreOpen ? "Aberta" : "Fechada"}
            </AdminPill>
            <AdminHeaderAction icon={Clock} label="Horários de funcionamento" onClick={onOpenStoreSheet} />
          </>
        }
      />
      {searchConfig && (
        <AdminSearchField
          value={searchQuery}
          onChange={onSearchChange}
          placeholder={searchConfig.placeholder}
          ariaLabel={searchConfig.ariaLabel}
        />
      )}
    </div>
  )
}
