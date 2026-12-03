"use client"

// Acessos no mobile (< 1024px). Só apresentação: RPCs e validações ficam em page.tsx.

import type { FormEvent } from "react"
import { CheckCircle2, Crown, KeyRound, Mail, Plus, RefreshCw, Trash2, Users } from "lucide-react"
import { cn } from "@/lib/utils"
import {
  AdminButton,
  AdminEmptyState,
  AdminErrorBanner,
  AdminHeader,
  AdminHeaderAction,
  AdminIconChip,
  AdminPill,
  AdminScreen,
  AdminSearchField,
  AdminSectionTitle,
  AdminSkeleton,
  AdminStatCard,
  GlassCard,
  adminFocus,
} from "@/components/admin/admin-kit"
import { adminInputClass } from "@/components/admin/admin-sheet"
import { ADMIN_MORE_HREF } from "@/components/admin/admin-nav"

interface Member {
  user_id: string
  email: string
  is_owner: boolean
}

export function AdministradoresMobileView({
  members,
  total,
  owners,
  loading,
  onReload,
  search,
  onSearch,
  error,
  success,
  canManage,
  newEmail,
  onNewEmail,
  submitting,
  onSubmit,
  currentEmail,
  removingEmail,
  onRemove,
}: {
  members: Member[]
  total: number
  owners: number
  loading: boolean
  onReload: () => void
  search: string
  onSearch: (value: string) => void
  error: string | null
  success: string | null
  canManage: boolean
  newEmail: string
  onNewEmail: (value: string) => void
  submitting: boolean
  onSubmit: (e: FormEvent) => void
  currentEmail: string | undefined
  removingEmail: string | null
  onRemove: (email: string) => void
}) {
  return (
    <AdminScreen
      header={
        <AdminHeader
          variant="inner"
          backHref={ADMIN_MORE_HREF}
          backLabel="Voltar para Mais"
          kicker={loading && total === 0 ? "Equipe" : `${total} ${total === 1 ? "membro" : "membros"}`}
          title="Acessos"
          action={
            <AdminHeaderAction
              icon={RefreshCw}
              label="Atualizar lista"
              onClick={() => {
                if (!loading) onReload()
              }}
              className={loading ? "[&_svg]:animate-spin" : undefined}
            />
          }
        />
      }
    >
      <div className="grid grid-cols-3 gap-2.5">
        <AdminStatCard compact label="Total" value={total} />
        <AdminStatCard compact label="Donos" value={owners} tone="amberText" />
        <AdminStatCard compact label="Admins" value={total - owners} />
      </div>

      {error && <AdminErrorBanner title={error} onRetry={onReload} retryLabel="Atualizar" />}
      {success && (
        <p role="status" className="flex items-center gap-2 rounded-[18px] bg-[#15803D]/10 p-3.5 text-[13px] font-bold text-[#15803D]">
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          <span className="min-w-0 break-words">{success}</span>
        </p>
      )}

      {canManage ? (
        <GlassCard>
          <h2 className="text-[16px] font-extrabold">Convidar administrador</h2>
          <form onSubmit={onSubmit} className="flex flex-col gap-2.5">
            <label htmlFor="admin-email-mobile" className="sr-only">
              E-mail do administrador
            </label>
            <div className="relative">
              <Mail aria-hidden className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9C9188]" />
              <input
                id="admin-email-mobile"
                type="email"
                value={newEmail}
                onChange={(e) => onNewEmail(e.target.value)}
                placeholder="E-mail do novo admin"
                disabled={submitting}
                required
                className={cn(adminInputClass, "pl-10 text-[16px]")}
              />
            </div>
            <AdminButton type="submit" disabled={submitting || !newEmail.trim()}>
              <Plus className="h-4 w-4" />
              {submitting ? "Concedendo..." : "Conceder acesso"}
            </AdminButton>
          </form>
          <p className="text-[11px] font-medium text-[#9C9188]">
            O e-mail precisa ter conta na plataforma. Só proprietários podem adicionar ou remover acessos.
          </p>
        </GlassCard>
      ) : (
        <GlassCard>
          <p className="flex items-center gap-2 text-[12px] font-semibold text-[#6B6157]">
            <Crown className="h-5 w-5 shrink-0 text-[#A16207]" />
            Visualização protegida: apenas proprietários principais podem delegar ou revogar permissões administrativas.
          </p>
        </GlassCard>
      )}

      <AdminSectionTitle title="Membros com acesso" actionLabel="Atualizar" onAction={onReload} />
      <AdminSearchField value={search} onChange={onSearch} placeholder="Filtrar por e-mail..." ariaLabel="Filtrar administradores por e-mail" />

      {loading ? (
        <div role="status" aria-label="Carregando administradores" className="flex flex-col gap-3">
          {[0, 1, 2].map((i) => (
            <AdminSkeleton key={i} className="h-[112px] rounded-[22px]" />
          ))}
        </div>
      ) : members.length === 0 ? (
        <AdminEmptyState
          icon={KeyRound}
          title={search ? "Nenhum resultado para a busca" : "Nenhum administrador cadastrado"}
          description={search ? "Verifique se digitou o endereço corretamente." : "A lista está vazia ou o recurso ainda não foi configurado."}
        />
      ) : (
        <ul className="flex flex-col gap-3">
          {members.map((m) => {
            const isSelf = currentEmail?.toLowerCase() === m.email?.toLowerCase()
            const removable = canManage && !m.is_owner && !isSelf
            return (
              <li key={m.user_id || m.email}>
                <GlassCard padded={false} className="flex items-center gap-3 p-4">
                  <AdminIconChip icon={m.is_owner ? Crown : Users} size={44} />
                  <div className="min-w-0 flex-1">
                    <p className="break-all text-[13px] font-extrabold">{m.email}</p>
                    <p className="text-[11px] font-semibold text-[#6B6157]">
                      {m.is_owner ? "Proprietário" : "Administrador"}
                      {isSelf ? " · Você" : ""}
                      {m.is_owner ? " · Acesso irrestrito (total) · Gestão de usuários" : " · Operação & Cardápio · Relatórios & Pedidos"}
                    </p>
                    {m.user_id && <p className="font-mono text-[10px] text-[#9C9188]">ID: {m.user_id.slice(0, 8)}...</p>}
                    <AdminPill tone="green" className="mt-1">
                      Ativo
                    </AdminPill>
                  </div>
                  {removable && (
                    <button
                      type="button"
                      onClick={() => onRemove(m.email)}
                      disabled={removingEmail === m.email}
                      aria-label={`Revogar acesso de ${m.email}`}
                      className={cn(
                        "flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] text-[#C1440E] active:bg-[#C1440E]/10 disabled:opacity-50",
                        adminFocus,
                      )}
                    >
                      {removingEmail === m.email ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Trash2 className="h-[18px] w-[18px]" />}
                    </button>
                  )}
                </GlassCard>
              </li>
            )
          })}
        </ul>
      )}
    </AdminScreen>
  )
}
