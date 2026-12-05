"use client"

import type React from "react"
import { useState, useEffect, useRef, Suspense } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { getSupabaseBrowserClient } from "@/lib/supabase/client"
import { validatePassword, sanitizeAuthErrorMessage } from "@/lib/security-auth"
import { appToast } from "@/lib/app-toast"
import { useKeyboardViewport } from "@/hooks/use-keyboard-viewport"
import { Eye, EyeOff, Lock, CheckCircle2, ChevronLeft, AlertCircle } from "lucide-react"
import { AuthSkeleton } from "@/components/skeletons/auth-skeleton"
import { AuthBHeader } from "@/components/auth-b-header"
import { AuthDesktopPanelB } from "@/components/auth-desktop-panel-b"

function ResetPasswordHeader({ onBack }: { onBack: () => void }) {
  return (
    <>
    {/* Redesign B (< 1024px): topo vermelho com logo (port de Batatop-app AuthBHeader) */}
    <AuthBHeader onBack={onBack} />
    {/* Redesign B desktop (>= 1024px): painel vermelho à esquerda, queijo na borda de baixo */}
    <AuthDesktopPanelB cheese="bottom" className="lg:col-start-1 lg:row-start-1 lg:row-span-3" />
    <header className="max-lg:hidden w-full max-w-xl mx-auto px-4 sm:px-6 pt-5 pb-2 flex items-center justify-between lg:col-start-2 lg:max-w-[480px] lg:px-0 lg:pt-[18vh] lg:pb-5">
      <button
        type="button"
        onClick={onBack}
        aria-label="Voltar"
        className="inline-flex items-center gap-1 -ml-1 text-[13px] font-extrabold text-b-red hover:underline active:scale-95 transition-all cursor-pointer"
      >
        <ChevronLeft className="h-4 w-4 stroke-[2.5]" />
        Voltar
      </button>
    </header>
    </>
  )
}

function ResetPasswordContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { keyboardOffset, isKeyboardOpen } = useKeyboardViewport()
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [passwordFocused, setPasswordFocused] = useState(false)
  const [confirmFocused, setConfirmFocused] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [sessionReady, setSessionReady] = useState(false)
  const [linkError, setLinkError] = useState(false)
  const passwordInputRef = useRef<HTMLInputElement | null>(null)
  const redirectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const isMountedRef = useRef(true)
  // FIX: ref para garantir que exchangeCodeForSession só é chamado uma vez
  // (evita double-invoke do React Strict Mode / hydration do Next.js)
  const exchangePromiseRef = useRef<{ code: string; promise: Promise<{ data: any; error: any }> } | null>(null)
  const supabase = getSupabaseBrowserClient()

  const passValidation = validatePassword(password)
  const passwordsMatch = password.length > 0 && password === confirmPassword
  const isFormValid = passValidation.isValid && passwordsMatch

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
    }
  }, [])

  useEffect(() => () => { if (redirectTimerRef.current) clearTimeout(redirectTimerRef.current) }, [])

  useEffect(() => {
    if (!sessionReady || success || linkError) return
    const timer = setTimeout(() => {
      passwordInputRef.current?.focus()
    }, 250)
    return () => clearTimeout(timer)
  }, [sessionReady, success, linkError])

  useEffect(() => {
    let active = true

    const init = async () => {
      try {
        // Já tem sessão ativa? (ex: usuário já autenticado)
        const { data: { session } } = await supabase.auth.getSession()
        if (!active || !isMountedRef.current) return
        if (session) {
          setSessionReady(true)
          return
        }

        // Fluxo PKCE: troca o "code" da URL por uma sessão
        const code = searchParams.get("code")
        if (code) {
          if (exchangePromiseRef.current?.code !== code) {
            exchangePromiseRef.current = {
              code,
              promise: supabase.auth.exchangeCodeForSession(code),
            }
          }
          const { data, error } = await exchangePromiseRef.current.promise
          if (!active || !isMountedRef.current) return
          if (error || !data?.session) {
            appToast.error("Este link de redefinição expirou ou é inválido.")
            setLinkError(true)
            return
          }
          setSessionReady(true)
          return
        }

        // Sem sessão e sem code: link inválido/expirado
        if (!active || !isMountedRef.current) return
        setLinkError(true)
      } catch {
        if (active && isMountedRef.current) {
          setLinkError(true)
        }
      }
    }

    init()
    // FIX: removido onAuthStateChange daqui — causava conflito com exchangeCodeForSession
    // e podia resultar em sessão sendo processada duas vezes
    return () => {
      active = false
    }
  }, [])

  const handleResetPassword = async (e?: React.FormEvent) => {
    e?.preventDefault()
    if (loading) return
    setError("")
    
    if (password !== confirmPassword) {
      const msg = "As senhas não coincidem"
      setError(msg)
      appToast.error(msg)
      return
    }

    const passCheck = validatePassword(password)
    if (!passCheck.isValid) {
      const msg = passCheck.error || "A senha deve conter no mínimo 8 caracteres, letra e número."
      setError(msg)
      appToast.error(msg)
      return
    }

    setLoading(true)

    try {
      const { error } = await supabase.auth.updateUser({
        password: password
      })
      if (!isMountedRef.current) return

      if (error) throw error
      
      setSuccess(true)
      appToast.success("Senha alterada com sucesso!")
      if (redirectTimerRef.current) clearTimeout(redirectTimerRef.current)
      redirectTimerRef.current = setTimeout(() => {
        router.push("/login")
      }, 3000)
    } catch (error: any) {
      if (!isMountedRef.current) return
      const msg = sanitizeAuthErrorMessage(error?.message)
      setError(msg)
      appToast.error(msg)
    } finally {
      if (isMountedRef.current) {
        setLoading(false)
      }
    }
  }

  if (success) {
    return (
      <div className="min-h-dvh w-full bg-white max-lg:bg-b-cream text-[#1F1B16] lg:text-b-ink max-lg:text-b-ink max-lg:font-b-body flex flex-col justify-between selection:bg-[#E3A008]/20 lg:selection:bg-b-yellow/20 lg:grid lg:grid-cols-[46%_minmax(0,1fr)] lg:grid-rows-[auto_auto_1fr] lg:bg-b-cream lg:font-b-body">
        <ResetPasswordHeader onBack={() => router.push("/login")} />
        <main className="w-full max-w-xl mx-auto px-6 sm:px-8 flex-1 flex flex-col items-center justify-center pb-16 max-lg:pt-6 lg:col-start-2 lg:row-start-2 lg:row-span-2 lg:justify-start lg:max-w-[480px] lg:px-0">
          <div className="w-full max-w-md text-center space-y-6 lg:max-w-none lg:text-left">
            <div className="flex justify-center lg:justify-start">
              <div className="w-20 h-20 bg-green-100 max-lg:bg-white max-lg:shadow-b-card rounded-full flex items-center justify-center">
                <CheckCircle2 className="w-10 h-10 text-green-600 max-lg:text-b-green" />
              </div>
            </div>
            <h1 className="text-[22px] font-bold text-[#1F1B16] lg:text-b-ink leading-[30px] lg:font-b-display lg:font-black lg:text-[40px] lg:leading-[48px] max-lg:font-b-display max-lg:font-black max-lg:text-[25px] max-lg:leading-8 max-lg:text-b-ink">
              Senha alterada!
            </h1>
            <p className="text-sm text-[#6B6157] lg:text-b-ink-secondary max-lg:font-semibold max-lg:leading-5 max-lg:text-b-ink-secondary">
              Sua senha foi atualizada com sucesso. Você será redirecionado para o login em instantes.
            </p>
            <button
              type="button"
              onClick={() => router.push("/login")}
              className="w-full bg-[#E3A008] lg:bg-b-red hover:bg-[#d09106] lg:hover:bg-b-red-dark active:scale-[0.99] text-[#1F1B16] lg:text-white lg:rounded-full lg:h-[60px] lg:font-extrabold font-bold text-base h-[52px] rounded-[10px] flex items-center justify-center transition-all cursor-pointer max-lg:bg-b-red max-lg:hover:bg-b-red-dark max-lg:text-white max-lg:rounded-full max-lg:font-extrabold max-lg:active:scale-[0.96]"
            >
              Ir para login
            </button>
          </div>
        </main>
      </div>
    )
  }

  if (linkError) {
    return (
      <div className="min-h-dvh w-full bg-white max-lg:bg-b-cream text-[#1F1B16] lg:text-b-ink max-lg:text-b-ink max-lg:font-b-body flex flex-col justify-between selection:bg-[#E3A008]/20 lg:selection:bg-b-yellow/20 lg:grid lg:grid-cols-[46%_minmax(0,1fr)] lg:grid-rows-[auto_auto_1fr] lg:bg-b-cream lg:font-b-body">
        <ResetPasswordHeader onBack={() => router.push("/login")} />
        <main className="w-full max-w-xl mx-auto px-6 sm:px-8 flex-1 flex flex-col items-center justify-center pb-16 max-lg:pt-6 lg:col-start-2 lg:row-start-2 lg:row-span-2 lg:justify-start lg:max-w-[480px] lg:px-0">
          <div className="w-full max-w-md text-center space-y-6 lg:max-w-none lg:text-left">
            <div className="flex justify-center lg:justify-start">
              <div className="w-20 h-20 bg-red-50 max-lg:bg-[#FDE3E1] rounded-full flex items-center justify-center">
                <Lock className="w-10 h-10 text-red-500 max-lg:text-b-red" />
              </div>
            </div>
            <h1 className="text-[22px] font-bold text-[#1F1B16] lg:text-b-ink leading-[30px] lg:font-b-display lg:font-black lg:text-[40px] lg:leading-[48px] max-lg:font-b-display max-lg:font-black max-lg:text-[25px] max-lg:leading-8 max-lg:text-b-ink">
              Link inválido ou expirado
            </h1>
            <p className="text-sm text-[#6B6157] lg:text-b-ink-secondary max-lg:font-semibold max-lg:leading-5 max-lg:text-b-ink-secondary">
              Este link de redefinição de senha não é mais válido. Solicite um novo link para continuar.
            </p>
            <button
              type="button"
              onClick={() => router.push("/login")}
              className="w-full bg-[#E3A008] lg:bg-b-red hover:bg-[#d09106] lg:hover:bg-b-red-dark active:scale-[0.99] text-[#1F1B16] lg:text-white lg:rounded-full lg:h-[60px] lg:font-extrabold font-bold text-base h-[52px] rounded-[10px] flex items-center justify-center transition-all cursor-pointer max-lg:bg-b-red max-lg:hover:bg-b-red-dark max-lg:text-white max-lg:rounded-full max-lg:font-extrabold max-lg:active:scale-[0.96]"
            >
              Voltar para login
            </button>
          </div>
        </main>
      </div>
    )
  }

  if (!sessionReady) {
    return <AuthSkeleton />
  }

  return (
    <div className="min-h-dvh w-full bg-white max-lg:bg-b-cream text-[#1F1B16] lg:text-b-ink max-lg:text-b-ink max-lg:font-b-body flex flex-col justify-between selection:bg-[#E3A008]/20 lg:selection:bg-b-yellow/20 lg:grid lg:grid-cols-[46%_minmax(0,1fr)] lg:grid-rows-[auto_auto_1fr] lg:bg-b-cream lg:font-b-body">
      <ResetPasswordHeader onBack={() => router.back()} />

      <main
        className="w-full max-w-xl mx-auto px-6 sm:px-8 flex-1 flex flex-col pt-4 max-lg:pt-3 overflow-y-auto lg:col-start-2 lg:row-start-2 lg:max-w-[480px] lg:px-0 lg:pt-0 lg:pb-5! lg:overflow-visible"
        style={{ paddingBottom: `${Math.max(168, keyboardOffset + 168)}px` }}
      >
        {error && (
          <div
            role="alert"
            className="mb-5 flex items-center gap-2 p-3.5 bg-red-50 border border-red-200 text-red-700 text-xs font-semibold rounded-xl animate-in fade-in max-lg:bg-[#FDE3E1] max-lg:border-b-red/30 max-lg:text-b-red-dark max-lg:rounded-[14px] max-lg:text-[13px] max-lg:font-bold"
          >
            <AlertCircle className="h-4 w-4 shrink-0 text-red-500 max-lg:text-b-red" />
            <span className="leading-tight">{error}</span>
          </div>
        )}

        <div className="flex flex-col animate-in fade-in duration-200">
          <h1 className="text-[22px] font-bold text-[#1F1B16] lg:text-b-ink leading-[30px] mb-1 lg:mb-2 lg:font-b-display lg:font-black lg:text-[40px] lg:leading-[48px] max-lg:mb-2 max-lg:font-b-display max-lg:font-black max-lg:text-[25px] max-lg:leading-8 max-lg:tracking-[-0.2px] max-lg:text-b-ink">
            Crie uma nova senha
          </h1>
          <p className="text-xs text-[#6B6157] lg:text-b-ink-secondary mb-6 max-lg:mb-[22px] max-lg:text-sm max-lg:leading-5 max-lg:font-semibold max-lg:text-b-ink-secondary">
            Digite e confirme sua nova senha para proteger sua conta.
          </p>

          <form onSubmit={handleResetPassword} className="space-y-4">
            <div>
              <div
                className={`relative h-[52px] border rounded-[10px] px-4 flex items-center scroll-mb-44 transition-all max-lg:h-auto max-lg:min-h-[58px] max-lg:bg-white max-lg:rounded-[14px] max-lg:border-[1.5px] max-lg:pt-6 max-lg:pb-[9px] ${
                  passwordFocused
                    ? "border-2 border-[#1F1B16] lg:border-b-ink max-lg:border-b-red"
                    : "border-[#ECE7E0] lg:border-(--b-border) max-lg:border-(--b-border)"
                }`}
              >
                <label
                  htmlFor="reset-password-input"
                  className="absolute -top-2 left-3 bg-white px-1 text-xs text-[#6B6157] lg:text-b-ink-secondary font-medium max-lg:top-[7px] max-lg:left-4 max-lg:bg-transparent max-lg:px-0 max-lg:text-[11.5px] max-lg:leading-[15px] max-lg:font-bold max-lg:text-b-ink-secondary"
                >
                  Nova senha
                </label>
                <input
                  ref={passwordInputRef}
                  id="reset-password-input"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Mínimo 8 caracteres"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onFocus={() => setPasswordFocused(true)}
                  onBlur={() => setPasswordFocused(false)}
                  required
                  className="w-full text-base text-[#1F1B16] lg:text-b-ink bg-transparent outline-none placeholder:text-[#999] lg:placeholder:text-b-ink-muted scroll-mb-44 max-lg:text-b-ink max-lg:font-semibold max-lg:placeholder:text-b-ink-muted max-lg:placeholder:font-semibold"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                  className="ml-2 text-[#9C9188] lg:text-b-ink-muted hover:text-[#1F1B16] lg:hover:text-b-ink max-lg:text-b-ink-muted max-lg:-my-2 max-lg:-mr-2 max-lg:p-2 transition-colors cursor-pointer shrink-0"
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
              {!passValidation.isValid && password.length > 0 && (
                <p className="text-xs text-red-600 lg:text-b-red mt-1.5 ml-1 max-lg:text-[12.5px] max-lg:font-bold max-lg:text-b-red">
                  {passValidation.error}
                </p>
              )}
            </div>

            <div>
              <div
                className={`relative h-[52px] border rounded-[10px] px-4 flex items-center scroll-mb-44 transition-all max-lg:h-auto max-lg:min-h-[58px] max-lg:bg-white max-lg:rounded-[14px] max-lg:border-[1.5px] max-lg:pt-6 max-lg:pb-[9px] ${
                  confirmFocused
                    ? "border-2 border-[#1F1B16] lg:border-b-ink max-lg:border-b-red"
                    : "border-[#ECE7E0] lg:border-(--b-border) max-lg:border-(--b-border)"
                }`}
              >
                <label
                  htmlFor="reset-confirm-password-input"
                  className="absolute -top-2 left-3 bg-white px-1 text-xs text-[#6B6157] lg:text-b-ink-secondary font-medium max-lg:top-[7px] max-lg:left-4 max-lg:bg-transparent max-lg:px-0 max-lg:text-[11.5px] max-lg:leading-[15px] max-lg:font-bold max-lg:text-b-ink-secondary"
                >
                  Confirmar senha
                </label>
                <input
                  id="reset-confirm-password-input"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Repita a nova senha"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  onFocus={() => setConfirmFocused(true)}
                  onBlur={() => setConfirmFocused(false)}
                  required
                  className="w-full text-base text-[#1F1B16] lg:text-b-ink bg-transparent outline-none placeholder:text-[#999] lg:placeholder:text-b-ink-muted scroll-mb-44 max-lg:text-b-ink max-lg:font-semibold max-lg:placeholder:text-b-ink-muted max-lg:placeholder:font-semibold"
                />
              </div>
              {confirmPassword.length > 0 && !passwordsMatch && (
                <p className="text-xs text-red-600 lg:text-b-red mt-1.5 ml-1 max-lg:text-[12.5px] max-lg:font-bold max-lg:text-b-red">
                  As senhas não coincidem.
                </p>
              )}
            </div>
            <button type="submit" className="sr-only" tabIndex={-1} aria-hidden="true" />
          </form>
        </div>
      </main>

      <footer
        className="fixed bottom-0 inset-x-0 z-20 bg-white border-t border-[#ECE7E0]/60 lg:border-0 lg:static lg:col-start-2 lg:row-start-3 lg:self-start lg:bg-transparent lg:px-0 lg:pt-0 max-lg:bg-b-cream max-lg:border-(--b-border) px-6 pt-3 will-change-transform transition-[padding] duration-150 ease-out"
        style={{
          transform: `translate3d(0, -${keyboardOffset}px, 0)`,
          paddingBottom: isKeyboardOpen
            ? "16px"
            : "max(24px, calc(env(safe-area-inset-bottom, 0px) + 16px))",
        }}
      >
        <div className="w-full max-w-xl mx-auto flex flex-col lg:max-w-[480px] lg:flex-col-reverse">
          <p className="text-xs text-[#9C9188] lg:text-b-ink-muted leading-[17px] mb-4 max-lg:mb-3.5 text-center sm:text-left max-lg:font-semibold max-lg:text-b-ink-muted">
            Sua nova senha deve conter no mínimo 8 caracteres, incluindo letras e números.
          </p>

          <button
            type="button"
            disabled={!isFormValid || loading}
            onClick={() => handleResetPassword()}
            className={`w-full h-[52px] rounded-[10px] font-bold text-base flex items-center justify-center transition-all max-lg:rounded-full max-lg:font-extrabold lg:h-[60px] lg:rounded-full lg:font-extrabold lg:mb-4 ${
              isFormValid && !loading
                ? "bg-[#E3A008] lg:bg-b-red text-[#1F1B16] lg:text-white lg:shadow-b-card hover:bg-[#d09106] lg:hover:bg-b-red-dark active:scale-[0.99] cursor-pointer max-lg:bg-b-red max-lg:text-white max-lg:hover:bg-b-red-dark max-lg:active:scale-[0.96]"
                : "bg-[#F7F4EF] lg:bg-b-border text-[#9C9188] lg:text-b-ink-muted cursor-not-allowed opacity-80 max-lg:bg-b-border max-lg:text-b-ink-muted max-lg:opacity-100"
            }`}
          >
            {loading ? "Salvando..." : "Continuar"}
          </button>
        </div>
      </footer>
    </div>
  )
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<AuthSkeleton />}>
      <ResetPasswordContent />
    </Suspense>
  )
}