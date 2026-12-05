"use client"

import { useState, useEffect, useRef } from "react"
import Link from "next/link"
import Image from "next/image"
import { useAuth } from "@/lib/auth-context"
import { appToast } from "@/lib/app-toast"
import { BAccountHeader } from "@/components/b-account-header"
import { DesktopHeaderB, DesktopFooterB } from "@/components/desktop-b-chrome"
import { 
  Trash2, 
  FileText, 
  Smartphone, 
  Mail, 
  CheckCircle2, 
  ArrowLeft,
  ChevronDown,
  Check,
  Loader2,
  LogIn,
  ShieldAlert
} from "lucide-react"

const REASON_OPTIONS = [
  { value: "privacy", label: "Preocupações com privacidade de dados" },
  { value: "not_using", label: "Não utilizo mais o serviço" },
  { value: "duplicate", label: "Possuo outra conta cadastrada" },
  { value: "experience", label: "Experiência insatisfatória com o app" },
  { value: "other", label: "Outro motivo" }
]

export default function ExcluirContaPage() {
  const { user, loading: authLoading, signOut } = useAuth()
  const [identifier, setIdentifier] = useState("")
  const [reason, setReason] = useState("")
  const [confirmText, setConfirmText] = useState("")
  const [password, setPassword] = useState("")
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [needsReauth, setNeedsReauth] = useState(false)
  const [reauthLoading, setReauthLoading] = useState(false)
  const [isOpenSelect, setIsOpenSelect] = useState(false)
  const [loading, setLoading] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [protocol, setProtocol] = useState("")
  const selectRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (user?.email) {
      setIdentifier((prev) => prev || user.email || "")
    }
  }, [user])

  // Fecha dropdown ao clicar fora
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (selectRef.current && !selectRef.current.contains(event.target as Node)) {
        setIsOpenSelect(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  const selectedReasonObj = REASON_OPTIONS.find((opt) => opt.value === reason)

  const isConfirmed = confirmText.trim().toUpperCase() === "EXCLUIR"

  const handleReauth = async () => {
    setReauthLoading(true)
    try {
      await signOut()
    } catch {
      // Segue para o login mesmo se o encerramento remoto falhar
    }
    window.location.assign("/login?returnUrl=/excluir-conta")
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!identifier.trim() || !isConfirmed) return

    setLoading(true)
    setErrorMsg(null)
    setNeedsReauth(false)

    try {
      const res = await fetch("/api/user/delete-data", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ identifier, reason, source: "site", ...(password ? { password } : {}) })
      })
      const data = await res.json().catch(() => null)
      if (!res.ok || !data?.success || !data?.protocol) {
        const isReauth = data?.code === "reauth_required"
        if (isReauth) setNeedsReauth(true)
        const msg = isReauth
          ? "Por segurança, entre novamente com o código do e-mail e exclua a conta em seguida."
          : data?.error || "Não foi possível processar sua solicitação. Faça login e tente novamente."
        setErrorMsg(msg)
        appToast.error("Erro na solicitação", msg)
        return
      }
      setProtocol(data.protocol)
      setSubmitted(true)
      try {
        await signOut({ forgetAccount: true })
      } catch {
        // Mantém o card de protocolo visível mesmo se o encerramento remoto falhar após bloqueio
      }
    } catch {
      const msg = "Falha de comunicação ao enviar solicitação de exclusão. Tente novamente."
      setErrorMsg(msg)
      appToast.error("Erro de conexão", msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen max-lg:bg-b-cream max-lg:font-b-body max-lg:text-b-ink lg:bg-b-cream lg:text-b-ink flex flex-col justify-between max-lg:pt-0 py-3 pb-44 lg:p-0 lg:font-b-body max-lg:px-0 px-4 antialiased selection:bg-[#E3A008] lg:selection:bg-b-yellow selection:text-white">
      {/* Redesign B (< 1024px): topo vermelho com queijo (port de Batatop-app/app/profile/excluir-conta.js) */}
      <BAccountHeader title="Excluir conta" backHref="/" backLabel="Voltar para o Início" asHeading={false} />
      {/* Redesign B desktop (>= 1024px): header "queijo derretido" */}
      <DesktopHeaderB />
      {/* Botão de Retorno */}
      <div className="max-lg:hidden max-w-xl w-full mx-auto mb-2 sm:mb-4 lg:max-w-[880px] lg:mt-10 lg:mb-5">
        <Link 
          href="/" 
          className="inline-flex items-center gap-1 text-[13px] font-extrabold lg:text-b-red hover:text-[#1F1B16] lg:hover:underline transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Voltar para o Início
        </Link>
      </div>

      <main className="w-full max-w-xl mx-auto my-auto max-lg:px-5 max-lg:pt-2 lg:max-w-[880px] lg:mb-20">
        <div className="bg-white max-lg:rounded-[20px] max-lg:shadow-b-card max-lg:border-(--b-border) lg:rounded-none lg:bg-transparent lg:shadow-none border lg:border-0 p-4 lg:p-0 transition-all">
          
          {/* 1. Cabeçalho */}
          <header className="text-center mb-4 lg:mb-6 lg:grid lg:grid-cols-[44px_minmax(0,1fr)] lg:items-center lg:gap-x-3 lg:text-left">
            <Link href="/" className="inline-block relative w-11 h-11 sm:w-20 sm:h-20 mx-auto mb-1.5 sm:mb-3 lg:row-span-2 lg:mx-0 lg:mb-0 lg:h-11 lg:w-11">
              <Image
                src="/brand/logo.png"
                alt="Batata Top Delivery"
                fill
                className="object-contain"
                priority
              />
            </Link>
            <h1 className="max-lg:font-b-display max-lg:text-[22px] max-lg:font-black max-lg:text-b-ink text-xl lg:font-b-display lg:text-lg lg:leading-6 lg:font-black lg:text-b-ink lg:self-end tracking-tight">
              Batata Top
            </h1>
            <p className="text-xs font-bold max-lg:text-b-red lg:text-b-ink-secondary lg:normal-case lg:tracking-normal lg:font-semibold lg:mt-0 lg:self-start uppercase tracking-wider mt-0.5 sm:mt-1">
              Iacanga - SP
            </p>
            <p className="text-xs sm:text-base max-lg:text-b-ink-secondary lg:col-span-2 lg:mt-5 lg:font-b-display lg:text-[40px] lg:leading-[48px] lg:font-black lg:tracking-[-0.5px] lg:text-b-ink mt-1 sm:mt-2 font-medium">
              Central de Privacidade e Exclusão de Dados
            </p>
          </header>

          {/* 2. Explicação Transparente (LGPD / Google Play) */}
          <section className="space-y-2 sm:space-y-3 mb-4 lg:mb-5">
            <div className="p-3 sm:p-4 lg:p-5 max-lg:rounded-[14px] lg:rounded-[24px] max-lg:bg-b-cream lg:bg-[#FFF7E3] border max-lg:border-(--b-border) lg:border-(--b-border) text-xs sm:text-sm leading-snug sm:leading-relaxed space-y-2 sm:space-y-3">
              <div className="flex items-start gap-2.5 sm:gap-3">
                <div className="p-1.5 max-lg:bg-[#FDE3E1] max-lg:text-b-red max-lg:rounded-full lg:bg-red-50 lg:text-b-red lg:rounded-lg shrink-0 mt-0.5">
                  <Trash2 className="w-4 h-4" />
                </div>
                <div>
                  <strong className="font-bold max-lg:text-b-ink lg:text-b-ink block">
                    O que será permanentemente excluído:
                  </strong>
                  <p className="max-lg:text-b-ink-secondary lg:text-b-ink-secondary mt-0.5">
                    Seus dados de perfil (nome, e-mail, telefone), histórico de endereços cadastrados, preferências de entrega e tokens de pagamento salvos.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5 sm:gap-3 pt-2 sm:pt-3 border-t border-[#E8E2D9] lg:border-(--b-border)">
                <div className="p-1.5 max-lg:bg-[#FFE7A1] max-lg:text-b-red max-lg:rounded-full lg:bg-amber-50 lg:text-b-red lg:rounded-lg shrink-0 mt-0.5">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <strong className="font-bold max-lg:text-b-ink lg:text-b-ink block">
                    Retenção obrigatória por lei:
                  </strong>
                  <p className="max-lg:text-b-ink-secondary lg:text-b-ink-secondary mt-0.5">
                    Registros fiscais e histórico de pedidos faturados serão arquivados pelo prazo legal de 5 anos (Marco Civil da Internet Art. 15 e Código Tributário Nacional).
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* 3. Formulário de Solicitação, Gate de Login ou Feedback de Sucesso */}
          {submitted ? (
            <div className="mb-4 sm:mb-8 p-4 sm:p-5 max-lg:rounded-[14px] lg:rounded-xl max-lg:bg-[#E3F3E8] lg:bg-emerald-50 border max-lg:border-transparent lg:border-emerald-200 max-lg:text-b-ink lg:text-emerald-950 text-xs sm:text-sm space-y-2">
              <div className="flex items-center gap-2 max-lg:font-black max-lg:text-b-green lg:font-bold lg:text-emerald-800 text-sm sm:text-base">
                <CheckCircle2 className="w-5 h-5 max-lg:text-b-green lg:text-emerald-600 shrink-0" />
                <span>Solicitação recebida com sucesso!</span>
              </div>
              <p className="max-lg:text-b-ink-secondary max-lg:font-semibold lg:text-emerald-900 leading-relaxed">
                Um protocolo de confirmação foi registrado sob o número: <strong className="font-mono bg-emerald-100 px-1.5 py-0.5 rounded text-emerald-900">{protocol}</strong>.
              </p>
              <p className="max-lg:text-b-ink-secondary max-lg:font-semibold lg:text-emerald-800">
                Sua sessão foi encerrada e o acesso à conta foi bloqueado. O prazo de anonimização e exclusão total dos dados é de até <strong>15 dias úteis</strong> conforme preconiza a LGPD.
              </p>
            </div>
          ) : authLoading ? (
            <div className="mb-4 sm:mb-8 p-4 sm:p-6 max-lg:rounded-[14px] lg:rounded-xl max-lg:bg-b-cream lg:bg-b-cream border max-lg:border-(--b-border) lg:border-(--b-border) flex items-center justify-center gap-2.5 text-sm font-medium max-lg:text-b-ink-secondary lg:text-b-ink-secondary">
              <Loader2 className="w-5 h-5 animate-spin max-lg:text-b-red lg:text-b-red" />
              <span>Verificando sua sessão...</span>
            </div>
          ) : !user ? (
            <div className="mb-4 sm:mb-8 p-4 sm:p-6 max-lg:rounded-[14px] lg:rounded-xl max-lg:bg-[#FFF0C2] lg:bg-[#FFF7E8] border max-lg:border-transparent lg:border-[#F3D8A8] space-y-3 sm:space-y-4">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-white max-lg:text-b-red max-lg:rounded-full max-lg:border-transparent lg:text-b-red lg:rounded-lg border lg:border-[#F3D8A8] shrink-0 mt-0.5">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h2 className="max-lg:font-b-display max-lg:text-[17px] max-lg:font-black max-lg:text-b-ink text-sm lg:text-base lg:font-extrabold lg:text-b-ink">
                    Confirmação de identidade obrigatória
                  </h2>
                  <p className="text-xs sm:text-sm max-lg:text-b-ink-secondary lg:text-b-ink-secondary leading-relaxed">
                    Por segurança e conformidade com a LGPD, você precisa estar conectado à sua conta para confirmar sua identidade antes de solicitar a exclusão e anonimização dos dados.
                  </p>
                </div>
              </div>
              <Link
                href="/login?returnUrl=/excluir-conta"
                className="w-full max-lg:min-h-[52px] py-3.5 px-6 max-lg:rounded-b-pill max-lg:bg-b-red max-lg:shadow-b-card lg:rounded-full lg:bg-b-red lg:hover:bg-b-red-dark text-white font-extrabold text-sm sm:text-base lg:shadow-md transition-all duration-200 flex items-center justify-center gap-2 active:scale-[0.99]"
              >
                <LogIn className="w-4 h-4" />
                <span>Entrar na minha conta</span>
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 mb-8 lg:mb-5 lg:rounded-[28px] lg:bg-white lg:p-7 lg:shadow-b-card">
              <div>
                <label htmlFor="identifier" className="block text-xs sm:text-sm font-bold max-lg:text-b-ink lg:text-b-ink mb-1.5">
                  E-mail ou WhatsApp cadastrado na conta
                </label>
                <input
                  type="text"
                  id="identifier"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  required
                  placeholder="exemplo@email.com ou (14) 99999-9999"
                  className="w-full px-4 py-3 max-lg:min-h-12 max-lg:rounded-[14px] max-lg:border-(--b-border) max-lg:text-b-ink max-lg:focus:ring-b-red/40 lg:rounded-xl border lg:border-(--b-border) lg:text-b-ink bg-white placeholder:text-gray-400 lg:placeholder:text-b-ink-muted focus:outline-none focus:ring-2 focus:ring-[#E3A008] lg:focus:ring-b-yellow focus:border-transparent transition-all text-sm font-medium"
                />
              </div>

              {/* Custom Select Bonito e Moderno */}
              <div className="relative" ref={selectRef}>
                <label className="block text-xs sm:text-sm font-bold max-lg:text-b-ink lg:text-b-ink mb-1.5">
                  Motivo da solicitação <span className="font-normal max-lg:text-b-ink-secondary lg:text-b-ink-secondary">(opcional)</span>
                </label>
                
                <button
                  type="button"
                  onClick={() => setIsOpenSelect(!isOpenSelect)}
                  className={`w-full px-4 py-3 max-lg:min-h-12 max-lg:rounded-[14px] lg:rounded-xl border bg-white text-left text-sm font-medium flex items-center justify-between transition-all cursor-pointer ${
                    isOpenSelect 
                      ? "max-lg:border-b-red max-lg:ring-b-red/15 lg:border-b-yellow ring-2 lg:ring-b-yellow/20 shadow-sm" 
                      : "max-lg:border-(--b-border) lg:border-(--b-border) lg:hover:border-gray-300"
                  }`}
                >
                  <span className={selectedReasonObj ? "max-lg:text-b-ink lg:text-b-ink font-semibold" : "text-gray-400 lg:text-b-ink-muted"}>
                    {selectedReasonObj ? selectedReasonObj.label : "Selecione um motivo..."}
                  </span>
                  <ChevronDown className={`w-4 h-4 max-lg:text-b-ink-secondary lg:text-b-ink-secondary transition-transform duration-200 ${isOpenSelect ? "rotate-180 max-lg:text-b-red lg:text-b-red" : ""}`} />
                </button>

                {/* Dropdown Menu Estilizado */}
                {isOpenSelect && (
                  <div className="absolute z-30 left-0 right-0 mt-2 bg-white border max-lg:border-(--b-border) lg:border-(--b-border) max-lg:rounded-[20px] lg:rounded-2xl shadow-xl overflow-hidden py-1.5 animate-in fade-in zoom-in-95 duration-150">
                    {REASON_OPTIONS.map((opt) => {
                      const isSelected = reason === opt.value
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => {
                            setReason(opt.value)
                            setIsOpenSelect(false)
                          }}
                          className={`w-full px-4 py-2.5 text-left text-xs sm:text-sm flex items-center justify-between transition-colors cursor-pointer ${
                            isSelected 
                              ? "max-lg:bg-[#FFF0C2] max-lg:text-b-red max-lg:font-extrabold lg:bg-[#FFF7E8] lg:text-b-red lg:font-bold" 
                              : "max-lg:text-b-ink lg:text-b-ink lg:hover:bg-b-cream"
                          }`}
                        >
                          <span>{opt.label}</span>
                          {isSelected && <Check className="w-4 h-4 max-lg:text-b-red lg:text-b-red shrink-0" />}
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>

              <div>
                <label htmlFor="confirm-delete" className="block text-xs sm:text-sm font-bold max-lg:text-b-ink lg:text-b-ink mb-1.5">
                  Digite <span className="max-lg:text-b-red lg:text-b-red font-black">EXCLUIR</span> para confirmar
                </label>
                <input
                  type="text"
                  id="confirm-delete"
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  required
                  placeholder="EXCLUIR"
                  autoComplete="off"
                  className="w-full px-4 py-3 max-lg:min-h-12 max-lg:rounded-[14px] max-lg:border-(--b-border) max-lg:text-b-ink max-lg:focus:ring-b-red/40 lg:rounded-xl border lg:border-(--b-border) lg:text-b-ink bg-white placeholder:text-gray-400 lg:placeholder:text-b-ink-muted focus:outline-none focus:ring-2 focus:ring-[#E3A008] lg:focus:ring-b-yellow focus:border-transparent transition-all text-sm font-bold uppercase tracking-wider"
                />
              </div>

              <div>
                <label htmlFor="confirm-password" className="block text-xs sm:text-sm font-medium max-lg:text-b-ink-secondary lg:text-b-ink-secondary mb-1.5">
                  Tem senha cadastrada? Digite para confirmar <span className="font-normal">(opcional)</span>
                </label>
                <input
                  type="password"
                  id="confirm-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  className="w-full px-4 py-3 min-h-11 max-lg:min-h-12 max-lg:rounded-[14px] max-lg:border-(--b-border) max-lg:text-b-ink max-lg:focus:ring-b-red/40 lg:rounded-xl border lg:border-(--b-border) lg:text-b-ink bg-white placeholder:text-gray-400 lg:placeholder:text-b-ink-muted focus:outline-none focus:ring-2 focus:ring-[#E3A008] lg:focus:ring-b-yellow focus:border-transparent transition-all text-sm font-medium"
                />
              </div>

              {errorMsg && (
                <div role="alert" className="p-3.5 max-lg:rounded-[14px] lg:rounded-xl max-lg:bg-[#FDE3E1] lg:bg-red-50 border max-lg:border-transparent lg:border-red-200 max-lg:text-b-ink max-lg:font-semibold lg:text-red-800 text-xs sm:text-sm font-medium space-y-3">
                  <p>{errorMsg}</p>
                  {needsReauth && (
                    <button
                      type="button"
                      onClick={handleReauth}
                      disabled={reauthLoading}
                      className="w-full min-h-11 py-2.5 px-4 max-lg:rounded-b-pill lg:rounded-full bg-white border max-lg:border-[1.5px] max-lg:border-b-red/40 max-lg:text-b-red lg:border-red-300 lg:text-red-800 font-extrabold text-sm flex items-center justify-center gap-2 disabled:opacity-60 active:scale-[0.99]"
                    >
                      {reauthLoading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Saindo...</span>
                        </>
                      ) : (
                        <>
                          <LogIn className="w-4 h-4" />
                          <span>Entrar novamente</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={loading || !isConfirmed || !identifier.trim()}
                className="w-full max-lg:min-h-[52px] py-3.5 px-6 max-lg:rounded-b-pill max-lg:bg-b-red max-lg:shadow-b-card lg:rounded-full lg:bg-b-red lg:hover:bg-b-red-dark text-white font-extrabold text-sm sm:text-base lg:shadow-md transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.99] mt-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Processando solicitação...</span>
                  </>
                ) : (
                  <span>Solicitar Exclusão de Conta</span>
                )}
              </button>
            </form>
          )}

          {/* 4. Instruções Alternativas / Suporte */}
          <section className="border-t max-lg:border-(--b-border) lg:border-0 lg:rounded-[24px] lg:bg-b-yellow lg:p-6 pt-6">
            <h2 className="text-[11px] font-bold uppercase tracking-wider max-lg:text-b-ink-secondary lg:text-sm lg:normal-case lg:tracking-normal lg:font-extrabold lg:text-b-ink mb-3">
              Outras formas de solicitar a exclusão
            </h2>
            <div className="space-y-2.5 text-xs sm:text-sm max-lg:text-b-ink-secondary lg:text-b-ink">
              <div className="flex items-center gap-2.5">
                <Smartphone className="w-4 h-4 max-lg:text-b-red lg:text-b-red shrink-0" />
                <span>
                  Diretamente no app: Menu <strong>Perfil &gt; Segurança &gt; Excluir Conta</strong>
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 max-lg:text-b-red lg:text-b-red shrink-0" />
                <span>
                  Via e-mail de suporte:{" "}
                  <a 
                    href="mailto:maraysis9010@gmail.com" 
                    className="max-lg:text-b-ink lg:text-b-ink font-bold underline lg:hover:text-b-red transition-colors"
                  >
                    maraysis9010@gmail.com
                  </a>
                </span>
              </div>
            </div>
          </section>

        </div>
      </main>

      {/* Redesign B desktop (>= 1024px): rodapé "queijo derretido" (mesmos links legais) */}
      <DesktopFooterB />

      {/* 5. Rodapé */}
      <footer className="text-center text-xs max-lg:font-semibold max-lg:text-b-ink-secondary lg:text-b-ink-secondary py-6 max-lg:px-5 space-y-2 max-w-xl mx-auto w-full lg:hidden">
        <div className="flex justify-center items-center gap-4 font-semibold">
          <Link href="/privacidade" className="hover:text-[#1F1B16] lg:hover:text-b-ink transition-colors">
            Política de Privacidade
          </Link>
          <span>•</span>
          <Link href="/termos" className="hover:text-[#1F1B16] lg:hover:text-b-ink transition-colors">
            Termos de Uso
          </Link>
        </div>
        <p>© {new Date().getFullYear()} Batata Top • Delivery de Batata Recheada • Iacanga - SP.</p>
        <p className="text-[10px] max-lg:text-b-ink-muted lg:text-b-ink-muted">Todos os direitos reservados.</p>
      </footer>
    </div>
  )
}
