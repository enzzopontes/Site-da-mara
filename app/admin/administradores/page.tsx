"use client"

import { appToast } from "@/lib/app-toast"

import { useEffect, useState, useCallback, useMemo } from "react"
import { useAuth } from "@/lib/auth-context"
import { useRouter } from "next/navigation"
import { AdminTableSkeleton } from "@/components/skeletons/admin-skeleton"
import {
  ShieldCheck,
  Plus,
  Trash2,
  Crown,
  Mail,
  AlertCircle,
  RefreshCw,
  KeyRound,
  Users,
  CheckCircle2,
} from "lucide-react"
import { useAdminHeaderSearch } from "@/components/admin/admin-header-search-context"
import { isAdmin as checkIsAdmin } from "@/lib/supabase/admin"
import { getSupabaseBrowserClient } from "@/lib/supabase/client"
import { AdminSkeleton, useAdminIsDesktop } from "@/components/admin/admin-kit"
import { AdminSheet, AdminSheetButton, adminInputClass } from "@/components/admin/admin-sheet"
import {
  DesktopButton,
  DesktopCard,
  DesktopCardTitle,
  DesktopEmptyState,
  DesktopIconChip,
  DesktopModal,
  DesktopModalButton,
  DesktopNotice,
  DesktopPage,
  DesktopPageHeader,
  DesktopPill,
  DesktopStatCard,
  desktopListRowClass,
  useAdminOffline,
} from "@/components/admin/admin-desktop-kit"
import { AdministradoresMobileView } from "./mobile-view"

interface AdminItem {
  user_id: string
  email: string
  is_owner: boolean
}

const ERROR_MESSAGES_ADD: Record<string, string> = {
  forbidden: "Você não tem permissão para adicionar administradores.",
  invalid_email: "E-mail inválido. Verifique o formato digitado.",
  not_found: "Usuário não encontrado. O usuário precisa criar uma conta antes de ser promovido.",
  already_admin: "Este usuário já é um administrador.",
}

const ERROR_MESSAGES_REMOVE: Record<string, string> = {
  forbidden: "Você não tem permissão para remover administradores.",
  invalid_email: "E-mail inválido.",
  not_admin: "Este usuário não é um administrador.",
  owner_protected: "Este administrador é o proprietário principal e não pode ser removido.",
  self: "Você não pode remover o seu próprio acesso de administrador.",
}

function getInitials(email: string): string {
  if (!email) return "AD"
  const prefix = email.split("@")[0].replace(/[._-]/g, " ")
  const parts = prefix.trim().split(/\s+/)
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase()
  }
  return email.slice(0, 2).toUpperCase()
}

export default function AdminAdministradoresPage() {
  const { user, loading } = useAuth()
  const router = useRouter()
  const isDesktop = useAdminIsDesktop()
  const offline = useAdminOffline()
  const [isAdmin, setIsAdmin] = useState(false)
  const [checking, setChecking] = useState(true)

  const [admins, setAdmins] = useState<AdminItem[]>([])
  const [loadingAdmins, setLoadingAdmins] = useState(true)
  const { query: searchTerm, setQuery: setSearchTerm } = useAdminHeaderSearch({
    placeholder: "Filtrar por e-mail...",
    ariaLabel: "Filtrar administradores por e-mail",
  })
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const [newEmail, setNewEmail] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [removingEmail, setRemovingEmail] = useState<string | null>(null)
  const [confirmRemoveEmail, setConfirmRemoveEmail] = useState<string | null>(null)

  useEffect(() => {
    if (loading) return

    if (!user) {
      router.push("/login")
      return
    }

    checkIsAdmin(user.id).then((allowed) => {
      setChecking(false)
      if (allowed) {
        setIsAdmin(true)
        loadAdmins()
      } else {
        appToast.error("Acesso negado", "Você não tem permissão para acessar esta página.")
        router.push("/")
      }
    })
  }, [user, loading, router])

  const loadAdmins = useCallback(async () => {
    setLoadingAdmins(true)
    setErrorMessage(null)
    try {
      const supabase = getSupabaseBrowserClient()
      const { data, error } = await supabase.rpc("admin_list_admins")

      if (error) {
        console.error("Erro ao listar administradores:", error)
        setErrorMessage("Não foi possível carregar a lista de administradores. O recurso pode estar indisponível no momento.")
        setAdmins([])
      } else if (Array.isArray(data)) {
        setAdmins(data)
      } else {
        setAdmins([])
      }
    } catch (err: any) {
      console.error("Erro inesperado ao listar administradores:", err)
      setErrorMessage("Erro ao conectar ao servidor. Tente novamente mais tarde.")
    } finally {
      setLoadingAdmins(false)
    }
  }, [])

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage(null)
    setSuccessMessage(null)

    const emailTrimmed = newEmail.trim().toLowerCase()
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(emailTrimmed)) {
      setErrorMessage("Por favor, digite um e-mail válido.")
      return
    }

    setSubmitting(true)
    try {
      const supabase = getSupabaseBrowserClient()
      const { data, error } = await supabase.rpc("admin_add_admin", {
        p_email: emailTrimmed,
      })

      if (error) {
        console.error("Erro ao adicionar administrador:", error)
        const msg = ERROR_MESSAGES_ADD[error.message] || "Erro ao adicionar administrador."
        setErrorMessage(msg)
      } else if (data && !data.ok) {
        const code = data.error || "unknown"
        const msg = ERROR_MESSAGES_ADD[code] || "Não foi possível adicionar o administrador."
        setErrorMessage(msg)
      } else {
        setSuccessMessage(`Administrador ${emailTrimmed} adicionado com sucesso!`)
        setNewEmail("")
        await loadAdmins()
      }
    } catch (err: any) {
      console.error("Erro ao adicionar admin:", err)
      setErrorMessage("Erro de conexão ao adicionar administrador.")
    } finally {
      setSubmitting(false)
    }
  }

  const handleRemoveAdmin = async (targetEmail: string) => {
    setConfirmRemoveEmail(null)
    setErrorMessage(null)
    setSuccessMessage(null)

    setRemovingEmail(targetEmail)
    try {
      const supabase = getSupabaseBrowserClient()
      const { data, error } = await supabase.rpc("admin_remove_admin", {
        p_email: targetEmail,
      })

      if (error) {
        console.error("Erro ao remover administrador:", error)
        const msg = ERROR_MESSAGES_REMOVE[error.message] || "Erro ao remover administrador."
        setErrorMessage(msg)
      } else if (data && !data.ok) {
        const code = data.error || "unknown"
        const msg = ERROR_MESSAGES_REMOVE[code] || "Não foi possível remover o administrador."
        setErrorMessage(msg)
      } else {
        setSuccessMessage(`Administrador ${targetEmail} removido com sucesso.`)
        await loadAdmins()
      }
    } catch (err: any) {
      console.error("Erro ao remover admin:", err)
      setErrorMessage("Erro de conexão ao remover administrador.")
    } finally {
      setRemovingEmail(null)
    }
  }

  const isCurrentUserOwner = Boolean(
    user?.email &&
    admins.some((adm) => adm.is_owner === true && adm.email?.toLowerCase() === user.email?.toLowerCase())
  )

  const filteredAdmins = useMemo(() => {
    if (!searchTerm.trim()) return admins
    const term = searchTerm.toLowerCase().trim()
    return admins.filter(
      (adm) =>
        adm.email?.toLowerCase().includes(term) ||
        adm.user_id?.toLowerCase().includes(term)
    )
  }, [admins, searchTerm])

  const ownersCount = useMemo(() => admins.filter((a) => a.is_owner).length, [admins])
  const teamCount = admins.length - ownersCount

  if (loading || checking || !isAdmin) {
    return <AdminTableSkeleton rows={6} />
  }

  return (
    <div className="min-h-screen flex flex-col">
      {!isDesktop ? (
        <AdministradoresMobileView
          members={filteredAdmins}
          total={admins.length}
          owners={ownersCount}
          loading={loadingAdmins}
          onReload={loadAdmins}
          search={searchTerm}
          onSearch={setSearchTerm}
          error={errorMessage}
          success={successMessage}
          canManage={isCurrentUserOwner}
          newEmail={newEmail}
          onNewEmail={setNewEmail}
          submitting={submitting}
          onSubmit={handleAddAdmin}
          currentEmail={user?.email}
          removingEmail={removingEmail}
          onRemove={setConfirmRemoveEmail}
        />
      ) : (
      <DesktopPage>
        <DesktopPageHeader
          kicker="Segurança"
          title="Gestão de Acessos"
          subtitle="Controle de usuários, perfis de acesso e privilégios da equipe"
          actions={
            <>
              <DesktopPill tone="amber">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
                Portal Parceiro
              </DesktopPill>
              <DesktopButton variant="ghost" onClick={loadAdmins} disabled={loadingAdmins} aria-label="Atualizar lista">
                <RefreshCw className={`h-4 w-4 text-[#A16207] ${loadingAdmins ? "animate-spin motion-reduce:animate-none" : ""}`} aria-hidden />
                {loadingAdmins ? "Atualizando..." : "Atualizar"}
              </DesktopButton>
            </>
          }
        />

        {offline && (
          <DesktopNotice
            tone="offline"
            title="Você está sem internet"
            description="Convites e revogações só funcionam com conexão. O e-mail digitado fica preservado."
          />
        )}

        {errorMessage && (
          <DesktopNotice tone="error" title={errorMessage} icon={AlertCircle} onDismiss={() => setErrorMessage(null)} />
        )}

        {successMessage && (
          <div
            role="status"
            className="flex items-center gap-3 rounded-[18px] border border-[#15803D]/20 bg-[#15803D]/[0.08] px-4 py-3"
          >
            <CheckCircle2 aria-hidden className="h-5 w-5 shrink-0 text-[#15803D]" />
            <p className="min-w-0 flex-1 text-[13px] font-extrabold text-[#1F1B16]">{successMessage}</p>
          </div>
        )}

        <div className="grid grid-cols-3 gap-5">
          <DesktopStatCard label="Total" value={admins.length} icon={Users} detail="Pessoas com acesso ao painel" />
          <DesktopStatCard label="Donos" value={ownersCount} icon={Crown} valueTone="amberText" detail="Proprietários principais" />
          <DesktopStatCard label="Admins" value={teamCount} icon={ShieldCheck} iconTone="blue" detail="Equipe com acesso de gestão" />
        </div>

        <div className="grid grid-cols-12 items-start gap-5">
          {/* Lista de administradores */}
          <DesktopCard padded={false} className="col-span-8 min-w-0 overflow-hidden">
            <div className="border-b border-[#ECE7E0] p-5">
              <DesktopCardTitle
                title="Membros com Acesso"
                subtitle={`${filteredAdmins.length} usuário(s) encontrado(s)`}
                aside={<DesktopIconChip icon={Users} tone="neutral" size={40} />}
              />
            </div>

            {loadingAdmins ? (
              <div role="status" aria-label="Sincronizando lista de administradores" className="flex flex-col">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="flex min-h-[76px] items-center gap-3 border-b border-[#ECE7E0] px-5 last:border-b-0">
                    <AdminSkeleton className="h-11 w-11 rounded-[14px]" />
                    <div className="flex flex-1 flex-col gap-2">
                      <AdminSkeleton className="h-4 w-56 rounded-md" />
                      <AdminSkeleton className="h-3 w-40 rounded-md" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredAdmins.length === 0 ? (
              <div className="p-5">
                <DesktopEmptyState
                  icon={KeyRound}
                  title={searchTerm ? "Nenhum resultado para a busca" : "Nenhum administrador cadastrado"}
                  description={
                    searchTerm
                      ? "Verifique se digitou o endereço corretamente."
                      : "A lista está vazia ou a tabela no banco de dados ainda não foi inicializada."
                  }
                  action={
                    searchTerm ? (
                      <DesktopButton variant="ghost" onClick={() => setSearchTerm("")}>
                        Limpar busca
                      </DesktopButton>
                    ) : undefined
                  }
                />
              </div>
            ) : (
              <ul className="flex flex-col">
                {filteredAdmins.map((adm) => {
                  const isSelf = user?.email?.toLowerCase() === adm.email?.toLowerCase()
                  const isOwner = adm.is_owner === true
                  const initials = getInitials(adm.email)

                  return (
                    <li key={adm.user_id || adm.email} className={desktopListRowClass(false, "min-h-[76px] px-5")}>
                      <span
                        aria-hidden
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] text-[13px] font-extrabold ${
                          isOwner
                            ? "bg-gradient-to-br from-[#F5B31B] to-[#E0850C] text-[#1F1B16] shadow-[0_6px_14px_rgba(227,160,8,0.28)]"
                            : "bg-[#1F1B16]/[0.06] text-[#1F1B16]"
                        }`}
                      >
                        {initials}
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="break-all text-[14px] font-extrabold text-[#1F1B16]">{adm.email}</span>
                          {isOwner ? (
                            <DesktopPill tone="amber">
                              <Crown className="h-3 w-3" aria-hidden />
                              Proprietário
                            </DesktopPill>
                          ) : (
                            <DesktopPill tone="neutral">Administrador</DesktopPill>
                          )}
                          {isSelf && <DesktopPill tone="dark">Você</DesktopPill>}
                          <DesktopPill tone="green" dot>
                            Ativo
                          </DesktopPill>
                        </div>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-[#6B6157]">
                          <span className="rounded-[8px] bg-[#1F1B16]/[0.05] px-2 py-0.5">
                            {isOwner ? "Acesso Irrestrito (Total)" : "Operação & Cardápio"}
                          </span>
                          <span className="rounded-[8px] bg-[#1F1B16]/[0.05] px-2 py-0.5">
                            {isOwner ? "Gestão de Usuários" : "Relatórios & Pedidos"}
                          </span>
                          {adm.user_id && (
                            <span className="font-mono text-[10px] text-[#9C9188]">ID: {adm.user_id.slice(0, 8)}...</span>
                          )}
                        </div>
                      </div>

                      {isCurrentUserOwner && !isOwner && !isSelf && (
                        <DesktopButton
                          variant="danger"
                          onClick={() => setConfirmRemoveEmail(adm.email)}
                          disabled={removingEmail === adm.email}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden />
                          {removingEmail === adm.email ? "Revogando..." : "Revogar Acesso"}
                        </DesktopButton>
                      )}
                    </li>
                  )
                })}
              </ul>
            )}
          </DesktopCard>

          {/* Convite (apenas donos) */}
          <div className="col-span-4 flex min-w-0 flex-col gap-5">
            {isCurrentUserOwner ? (
              <DesktopCard>
                <DesktopCardTitle
                  title="Convidar Novo Administrador"
                  subtitle="Insira o e-mail cadastrado na plataforma para conceder acesso às ferramentas de gestão."
                  aside={<DesktopIconChip icon={Plus} tone="red" size={40} />}
                />
                <form onSubmit={handleAddAdmin} className="flex flex-col gap-3">
                  <label htmlFor="admin-email-desktop" className="text-[11px] font-bold text-[#6B6157]">
                    E-mail do administrador
                  </label>
                  <div className="relative -mt-1.5">
                    <Mail aria-hidden className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9C9188]" />
                    <input
                      id="admin-email-desktop"
                      type="email"
                      value={newEmail}
                      onChange={(e) => setNewEmail(e.target.value)}
                      placeholder="exemplo@gestor.com"
                      className={`${adminInputClass} pl-10`}
                      disabled={submitting}
                      autoComplete="off"
                      required
                    />
                  </div>
                  <DesktopButton type="submit" disabled={submitting || !newEmail.trim()} className="w-full">
                    {submitting ? "Concedendo..." : "Conceder Acesso"}
                  </DesktopButton>
                </form>
              </DesktopCard>
            ) : (
              <DesktopNotice
                tone="warning"
                icon={Crown}
                title="Visualização protegida"
                description="Apenas proprietários principais podem delegar ou revogar permissões administrativas."
              />
            )}
          </div>
        </div>
      </DesktopPage>
      )}
      <AdminSheet
        open={!isDesktop && confirmRemoveEmail !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmRemoveEmail(null)
        }}
        title="Revogar acesso?"
        footer={
          <>
            <AdminSheetButton variant="ghost" onClick={() => setConfirmRemoveEmail(null)}>
              Cancelar
            </AdminSheetButton>
            <AdminSheetButton
              variant="danger"
              onClick={() => {
                if (confirmRemoveEmail) void handleRemoveAdmin(confirmRemoveEmail)
              }}
            >
              Revogar acesso
            </AdminSheetButton>
          </>
        }
      >
        <p className="break-words text-[13px] font-semibold text-[#6B6157]">
          Tem certeza que deseja remover o acesso administrativo de {confirmRemoveEmail}?
        </p>
      </AdminSheet>
      <DesktopModal
        open={isDesktop && confirmRemoveEmail !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmRemoveEmail(null)
        }}
        width={520}
        title="Revogar acesso administrativo"
        subtitle="A pessoa perde o acesso ao painel na hora."
        footer={
          <>
            <DesktopModalButton variant="ghost" onClick={() => setConfirmRemoveEmail(null)}>
              Cancelar
            </DesktopModalButton>
            <DesktopModalButton
              variant="danger"
              onClick={() => {
                if (confirmRemoveEmail) {
                  void handleRemoveAdmin(confirmRemoveEmail)
                }
              }}
            >
              <Trash2 className="h-4 w-4" aria-hidden />
              Revogar Acesso
            </DesktopModalButton>
          </>
        }
      >
        <p className="break-words text-[14px] font-medium text-[#1F1B16]">
          Tem certeza que deseja remover o acesso administrativo de <strong className="font-extrabold">{confirmRemoveEmail}</strong>?
        </p>
      </DesktopModal>
    </div>
  )
}
