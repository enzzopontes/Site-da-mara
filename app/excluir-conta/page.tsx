"use client"

import { useState, useEffect, useRef } from "react"
import Link from "next/link"
import Image from "next/image"
import { useAuth } from "@/lib/auth-context"
import { appToast } from "@/lib/app-toast"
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
    <div className="min-h-screen bg-[#F7F4EF] text-[#1F1B16] flex flex-col justify-between py-3 pb-44 sm:py-8 px-4 sm:px-6 lg:px-8 antialiased selection:bg-[#E3A008] selection:text-white">
      {/* Botão de Retorno */}
      <div className="max-w-xl w-full mx-auto mb-2 sm:mb-4">
        <Link 
          href="/" 
          className="inline-flex items-center gap-2 text-sm font-bold text-[#6B635B] hover:text-[#1F1B16] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Voltar para o Início
        </Link>
      </div>

      <main className="w-full max-w-xl mx-auto my-auto">
        <div className="bg-white rounded-2xl shadow-lg border border-[#E8E2D9] p-4 sm:p-10 transition-all">
          
          {/* 1. Cabeçalho */}
          <header className="text-center mb-4 sm:mb-8">
            <Link href="/" className="inline-block relative w-11 h-11 sm:w-20 sm:h-20 mx-auto mb-1.5 sm:mb-3">
              <Image
                src="/brand/logo.png"
                alt="Batata Top Delivery"
                fill
                className="object-contain"
                priority
              />
            </Link>
            <h1 className="text-xl sm:text-3xl font-extrabold text-[#1F1B16] tracking-tight">
              Batata Top
            </h1>
            <p className="text-xs font-bold text-[#E3A008] uppercase tracking-wider mt-0.5 sm:mt-1">
              Iacanga - SP
            </p>
            <p className="text-xs sm:text-base text-[#6B635B] mt-1 sm:mt-2 font-medium">
              Central de Privacidade e Exclusão de Dados
            </p>
          </header>

          {/* 2. Explicação Transparente (LGPD / Google Play) */}
          <section className="space-y-2 sm:space-y-3 mb-4 sm:mb-8">
            <div className="p-3 sm:p-4 rounded-xl bg-[#FAFAF8] border border-[#E8E2D9] text-xs sm:text-sm leading-snug sm:leading-relaxed space-y-2 sm:space-y-3">
              <div className="flex items-start gap-2.5 sm:gap-3">
                <div className="p-1.5 bg-red-50 text-red-600 rounded-lg shrink-0 mt-0.5">
                  <Trash2 className="w-4 h-4" />
                </div>
                <div>
                  <strong className="font-bold text-[#1F1B16] block">
                    O que será permanentemente excluído:
                  </strong>
                  <p className="text-[#6B635B] mt-0.5">
                    Seus dados de perfil (nome, e-mail, telefone), histórico de endereços cadastrados, preferências de entrega e tokens de pagamento salvos.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5 sm:gap-3 pt-2 sm:pt-3 border-t border-[#E8E2D9]">
                <div className="p-1.5 bg-amber-50 text-[#C1440E] rounded-lg shrink-0 mt-0.5">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <strong className="font-bold text-[#1F1B16] block">
                    Retenção obrigatória por lei:
                  </strong>
                  <p className="text-[#6B635B] mt-0.5">
                    Registros fiscais e histórico de pedidos faturados serão arquivados pelo prazo legal de 5 anos (Marco Civil da Internet Art. 15 e Código Tributário Nacional).
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* 3. Formulário de Solicitação, Gate de Login ou Feedback de Sucesso */}
          {submitted ? (
            <div className="mb-4 sm:mb-8 p-4 sm:p-5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 text-xs sm:text-sm space-y-2">
              <div className="flex items-center gap-2 font-bold text-emerald-800 text-sm sm:text-base">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>Solicitação recebida com sucesso!</span>
              </div>
              <p className="text-emerald-900 leading-relaxed">
                Um protocolo de confirmação foi registrado sob o número: <strong className="font-mono bg-emerald-100 px-1.5 py-0.5 rounded text-emerald-900">{protocol}</strong>.
              </p>
              <p className="text-emerald-800">
                Sua sessão foi encerrada e o acesso à conta foi bloqueado. O prazo de anonimização e exclusão total dos dados é de até <strong>15 dias úteis</strong> conforme preconiza a LGPD.
              </p>
            </div>
          ) : authLoading ? (
            <div className="mb-4 sm:mb-8 p-4 sm:p-6 rounded-xl bg-[#FAFAF8] border border-[#E8E2D9] flex items-center justify-center gap-2.5 text-sm font-medium text-[#6B635B]">
              <Loader2 className="w-5 h-5 animate-spin text-[#E3A008]" />
              <span>Verificando sua sessão...</span>
            </div>
          ) : !user ? (
            <div className="mb-4 sm:mb-8 p-4 sm:p-6 rounded-xl bg-[#FFF7E8] border border-[#F3D8A8] space-y-3 sm:space-y-4">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-white text-[#C1440E] rounded-lg border border-[#F3D8A8] shrink-0 mt-0.5">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-sm sm:text-base font-extrabold text-[#1F1B16]">
                    Confirmação de identidade obrigatória
                  </h2>
                  <p className="text-xs sm:text-sm text-[#6B635B] leading-relaxed">
                    Por segurança e conformidade com a LGPD, você precisa estar conectado à sua conta para confirmar sua identidade antes de solicitar a exclusão e anonimização dos dados.
                  </p>
                </div>
              </div>
              <Link
                href="/login?returnUrl=/excluir-conta"
                className="w-full py-3.5 px-6 rounded-xl bg-[#E3A008] hover:bg-[#C1440E] text-white font-extrabold text-sm sm:text-base shadow-md transition-all duration-200 flex items-center justify-center gap-2 active:scale-[0.99]"
              >
                <LogIn className="w-4 h-4" />
                <span>Entrar na minha conta</span>
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 mb-8">
              <div>
                <label htmlFor="identifier" className="block text-xs sm:text-sm font-bold text-[#1F1B16] mb-1.5">
                  E-mail ou WhatsApp cadastrado na conta
                </label>
                <input
                  type="text"
                  id="identifier"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  required
                  placeholder="exemplo@email.com ou (14) 99999-9999"
                  className="w-full px-4 py-3 rounded-xl border border-[#E8E2D9] text-[#1F1B16] bg-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#E3A008] focus:border-transparent transition-all text-sm font-medium"
                />
              </div>

              {/* Custom Select Bonito e Moderno */}
              <div className="relative" ref={selectRef}>
                <label className="block text-xs sm:text-sm font-bold text-[#1F1B16] mb-1.5">
                  Motivo da solicitação <span className="font-normal text-[#6B635B]">(opcional)</span>
                </label>
                
                <button
                  type="button"
                  onClick={() => setIsOpenSelect(!isOpenSelect)}
                  className={`w-full px-4 py-3 rounded-xl border bg-white text-left text-sm font-medium flex items-center justify-between transition-all cursor-pointer ${
                    isOpenSelect 
                      ? "border-[#E3A008] ring-2 ring-[#E3A008]/20 shadow-sm" 
                      : "border-[#E8E2D9] hover:border-gray-300"
                  }`}
                >
                  <span className={selectedReasonObj ? "text-[#1F1B16] font-semibold" : "text-gray-400"}>
                    {selectedReasonObj ? selectedReasonObj.label : "Selecione um motivo..."}
                  </span>
                  <ChevronDown className={`w-4 h-4 text-[#6B635B] transition-transform duration-200 ${isOpenSelect ? "rotate-180 text-[#E3A008]" : ""}`} />
                </button>

                {/* Dropdown Menu Estilizado */}
                {isOpenSelect && (
                  <div className="absolute z-30 left-0 right-0 mt-2 bg-white border border-[#E8E2D9] rounded-2xl shadow-xl overflow-hidden py-1.5 animate-in fade-in zoom-in-95 duration-150">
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
                              ? "bg-[#FFF7E8] text-[#C1440E] font-bold" 
                              : "text-[#1F1B16] hover:bg-[#F7F4EF]"
                          }`}
                        >
                          <span>{opt.label}</span>
                          {isSelected && <Check className="w-4 h-4 text-[#C1440E] shrink-0" />}
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>

              <div>
                <label htmlFor="confirm-delete" className="block text-xs sm:text-sm font-bold text-[#1F1B16] mb-1.5">
                  Digite <span className="text-red-600 font-black">EXCLUIR</span> para confirmar
                </label>
                <input
                  type="text"
                  id="confirm-delete"
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  required
                  placeholder="EXCLUIR"
                  autoComplete="off"
                  className="w-full px-4 py-3 rounded-xl border border-[#E8E2D9] text-[#1F1B16] bg-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#E3A008] focus:border-transparent transition-all text-sm font-bold uppercase tracking-wider"
                />
              </div>

              <div>
                <label htmlFor="confirm-password" className="block text-xs sm:text-sm font-medium text-[#6B635B] mb-1.5">
                  Tem senha cadastrada? Digite para confirmar <span className="font-normal">(opcional)</span>
                </label>
                <input
                  type="password"
                  id="confirm-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  className="w-full px-4 py-3 min-h-11 rounded-xl border border-[#E8E2D9] text-[#1F1B16] bg-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#E3A008] focus:border-transparent transition-all text-sm font-medium"
                />
              </div>

              {errorMsg && (
                <div role="alert" className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs sm:text-sm font-medium space-y-3">
                  <p>{errorMsg}</p>
                  {needsReauth && (
                    <button
                      type="button"
                      onClick={handleReauth}
                      disabled={reauthLoading}
                      className="w-full min-h-11 py-2.5 px-4 rounded-xl bg-white border border-red-300 text-red-800 font-extrabold text-sm flex items-center justify-center gap-2 disabled:opacity-60 active:scale-[0.99]"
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
                className="w-full py-3.5 px-6 rounded-xl bg-[#E3A008] hover:bg-[#C1440E] text-white font-extrabold text-sm sm:text-base shadow-md transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.99] mt-2"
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
          <section className="border-t border-[#E8E2D9] pt-6">
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-[#6B635B] mb-3">
              Outras formas de solicitar a exclusão
            </h2>
            <div className="space-y-2.5 text-xs sm:text-sm text-[#6B635B]">
              <div className="flex items-center gap-2.5">
                <Smartphone className="w-4 h-4 text-[#E3A008] shrink-0" />
                <span>
                  Diretamente no app: Menu <strong>Perfil &gt; Segurança &gt; Excluir Conta</strong>
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#E3A008] shrink-0" />
                <span>
                  Via e-mail de suporte:{" "}
                  <a 
                    href="mailto:maraysis9010@gmail.com" 
                    className="text-[#1F1B16] font-bold underline hover:text-[#C1440E] transition-colors"
                  >
                    maraysis9010@gmail.com
                  </a>
                </span>
              </div>
            </div>
          </section>

        </div>
      </main>

      {/* 5. Rodapé */}
      <footer className="text-center text-xs text-[#6B635B] py-6 space-y-2 max-w-xl mx-auto w-full">
        <div className="flex justify-center items-center gap-4 font-semibold">
          <Link href="/privacidade" className="hover:text-[#1F1B16] transition-colors">
            Política de Privacidade
          </Link>
          <span>•</span>
          <Link href="/termos" className="hover:text-[#1F1B16] transition-colors">
            Termos de Uso
          </Link>
        </div>
        <p>© {new Date().getFullYear()} Batata Top • Delivery de Batata Recheada • Iacanga - SP.</p>
        <p className="text-[10px] text-gray-400">Todos os direitos reservados.</p>
      </footer>
    </div>
  )
}
