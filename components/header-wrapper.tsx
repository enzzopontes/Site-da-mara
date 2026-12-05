"use client"

import { Suspense } from "react"
import { usePathname } from "next/navigation"
import { Header } from "./header"

interface HeaderProps {
  variant?: "default" | "simple"
}

function HeaderFallback({ variant = "default" }: HeaderProps) {
  const pathname = usePathname()
  const isPerfil = pathname === "/perfil" || pathname?.startsWith("/perfil") || pathname === "/meus-dados"
  if (variant === "simple") {
    return (
      <header className="w-full bg-[#FFFFFF] border-b border-[#ECE7E0] h-16 sticky top-0 z-40 flex items-center">
        <div className="container mx-auto px-4 flex justify-center">
          <div className="w-11 h-11 bg-[#F3F0EB] rounded-full animate-pulse" />
        </div>
      </header>
    )
  }

  const isHome = pathname === "/"
  const isCardapio = pathname === "/cardapio"
  // Redesign B (< 1024px): estas telas desenham o próprio topo vermelho.
  const hasOwnBTop =
    pathname === "/pedidos" || pathname?.startsWith("/pedidos/") || pathname === "/notificacoes" || pathname === "/excluir-conta" ||
    pathname === "/cupons" || pathname === "/termos" || pathname === "/privacidade" || pathname === "/reembolso"

  return (
    <>
    {isHome && (
      /* Redesign B (< 1024px): mesmo vermelho e altura do header da Início */
      <header aria-hidden="true" className="lg:hidden sticky top-0 z-40 w-full h-[68px] bg-b-red px-5 flex items-center gap-2.5">
        <div className="h-[38px] w-48 rounded-[19px] bg-white/16 mr-auto" />
        <div className="h-10 w-10 rounded-full bg-b-yellow" />
      </header>
    )}
    {/* Redesign B (>= 1024px): mesma faixa vermelha e altura do header desktop */}
    <div aria-hidden="true" className="max-lg:hidden sticky top-0 z-40 w-full pointer-events-none">
      <div className="h-[111px] bg-b-red" />
      <div
        className="h-[46px] w-full bg-repeat-x"
        style={{ backgroundImage: "url(/images/b-desktop/queijo-topo.svg)", backgroundSize: "1440px 46px", backgroundPosition: "center top" }}
      />
    </div>
    <header className={`${isPerfil ? "hidden" : "lg:hidden"} ${isHome || isCardapio || hasOwnBTop ? "max-lg:hidden" : ""} sticky top-0 z-40 w-full h-16 bg-[#FFFFFF] border-b border-[#ECE7E0]`}>
      <div className="max-w-7xl mx-auto h-16 px-4 sm:px-8 flex items-center justify-between gap-3">
        <div className="flex flex-col gap-1.5 py-0.5">
          <div className="h-3 w-24 bg-[#F3F0EB] rounded animate-pulse" />
          <div className="h-4 w-36 sm:w-44 bg-[#F3F0EB] rounded animate-pulse" />
        </div>
        <div className="h-5 w-16 bg-[#F3F0EB] rounded-full animate-pulse" />
        <div className="w-10 h-10 bg-[#F3F0EB] rounded-full animate-pulse" />
      </div>
    </header>
    </>
  )
}

export function HeaderWrapper(props: HeaderProps) {
  const pathname = usePathname()

  if (pathname?.startsWith("/admin")) {
    return null
  }

  return (
    <Suspense fallback={<HeaderFallback {...props} />}>
      <Header {...props} />
    </Suspense>
  )
}
