"use client"

import { useState } from "react"
import { Clock, ExternalLink, LogOut, Store } from "lucide-react"
import { useAuth } from "@/lib/auth-context"
import { cn } from "@/lib/utils"
import {
  AdminHeader,
  AdminNavRow,
  AdminScreen,
  AdminSectionTitle,
  adminFocus,
  glassCardClass,
} from "@/components/admin/admin-kit"
import { ADMIN_MORE_PAGES } from "@/components/admin/admin-nav"
import { AdminStoreSheetHost } from "@/components/admin/admin-store-sheets"

// Tela "Mais": todas as ferramentas que não estão nas abas, a loja e a conta.
// O acesso é protegido pelo guard de admin em app/admin/layout.tsx (e pelo proxy em /admin).
export default function AdminMaisPage() {
  const { user, signOut } = useAuth()
  const [storeSheetOpen, setStoreSheetOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const email = user?.email || ""
  const initial = email ? email[0].toUpperCase() : "A"

  const handleSignOut = async () => {
    setSigningOut(true)
    try {
      await signOut()
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <AdminScreen header={<AdminHeader kicker="Todas as ferramentas" title="Mais" />}>
      <nav aria-label="Ferramentas do painel" className="flex flex-col gap-3">
        {ADMIN_MORE_PAGES.map((page) => (
          <AdminNavRow key={page.href} href={page.href} icon={page.icon} title={page.label} subtitle={page.description} />
        ))}
      </nav>

      <AdminSectionTitle title="Loja" className="pt-2" />
      <AdminNavRow
        icon={Clock}
        title="Horários & entrega"
        subtitle="Abrir, fechar, entregas e taxa"
        onClick={() => setStoreSheetOpen(true)}
      />
      <AdminNavRow
        href="/"
        external
        icon={Store}
        title="Ver cardápio ao vivo"
        subtitle="Abre a loja em nova aba"
        trailing={<ExternalLink aria-hidden className="h-[18px] w-[18px] shrink-0 text-[#9C9188]" />}
      />

      <AdminSectionTitle title="Conta" className="pt-2" />
      <div className={cn(glassCardClass, "flex items-center gap-3.5 p-4")}>
        <span
          aria-hidden
          className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-[14px] bg-[#E3A008] text-[18px] font-extrabold text-[#1F1B16]"
        >
          {initial}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14px] font-extrabold text-[#1F1B16]">{email || "Administrador"}</p>
          <p className="text-[12px] font-medium text-[#6B6157]">Administrador</p>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          disabled={signingOut}
          className={cn(
            "inline-flex h-11 shrink-0 items-center gap-1.5 rounded-[14px] border border-[#ECE7E0] bg-white/70 px-3.5 text-[13px] font-bold text-[#C1440E] active:scale-[0.97] disabled:opacity-60",
            adminFocus,
          )}
        >
          <LogOut aria-hidden className="h-4 w-4" />
          {signingOut ? "Saindo..." : "Sair"}
        </button>
      </div>

      <AdminStoreSheetHost open={storeSheetOpen} onOpenChange={setStoreSheetOpen} />
    </AdminScreen>
  )
}
