"use client"

import React, { useState, useEffect, useRef } from "react"
import { useAuth } from "@/lib/auth-context"
import { useCart } from "@/lib/cart-context"
import { usePathname } from "next/navigation"
import { ChevronRight, User } from "lucide-react"

interface GuestTopbarProps {
  onOpenAuth?: () => void
  desktopOnly?: boolean
}

export function GuestTopbar({ onOpenAuth, desktopOnly = false }: GuestTopbarProps) {
  const { user, loading, openAuthModal } = useAuth()
  const { items } = useCart()
  const pathname = usePathname()
  const [isMapActive, setIsMapActive] = useState(false)
  const [isExiting, setIsExiting] = useState(false)
  const prevUserRef = useRef(user)

  // Monitora alterações do estado do mapa e modal de endereço
  useEffect(() => {
    const checkDataset = () => {
      const active =
        document.body.dataset.mapActive === "true" ||
        document.documentElement.dataset.mapActive === "true" ||
        document.body.dataset.addressModalOpen === "true"
      setIsMapActive(active)
    }

    const handleMapState = () => {
      checkDataset()
    }

    window.addEventListener("map-view-active", handleMapState)
    window.addEventListener("address-modal-state", handleMapState)

    const observer = new MutationObserver(checkDataset)
    observer.observe(document.body, {
      attributes: true,
      attributeFilter: ["data-map-active", "data-address-modal-open"],
    })
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-map-active", "data-address-modal-open"],
    })

    checkDataset()

    return () => {
      window.removeEventListener("map-view-active", handleMapState)
      window.removeEventListener("address-modal-state", handleMapState)
      observer.disconnect()
    }
  }, [])

  // Gerencia a animação elástica de saída ao autenticar (spring exit com antecipação)
  useEffect(() => {
    if (!prevUserRef.current && user) {
      setIsExiting(true)
      const timer = setTimeout(() => {
        setIsExiting(false)
      }, 450)
      prevUserRef.current = user
      return () => clearTimeout(timer)
    }
    prevUserRef.current = user
  }, [user])

  // Se carregando inicial ou se já logado (e não estiver no meio da saída elástica)
  if (loading || (user && !isExiting)) {
    return null
  }

  const handleAction = () => {
    if (onOpenAuth) {
      onOpenAuth()
    } else {
      openAuthModal()
    }
  }

  // 1. MODO DESKTOP TOPBAR (Renderizado no topo do Header caso desktopOnly=true)
  if (desktopOnly) {
    if (user) return null

    return (
      <aside
        aria-label="Aviso para clientes convidados"
        className="hidden lg:block w-full bg-[#1F1B16] text-[#F7F5F0] border-b border-[#2E2820] py-2 px-4 text-xs font-semibold relative z-30 transition-all duration-300"
      >
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <p className="truncate text-xs text-[#E8E2D9]">
            Explore mais com sua conta Batata Top.{" "}
            <button
              type="button"
              onClick={handleAction}
              className="text-[#E3A008] hover:text-[#C1440E] font-bold underline transition-colors cursor-pointer ml-1"
            >
              Entrar ou cadastrar-se
            </button>
          </p>

          <button
            type="button"
            onClick={handleAction}
            className="flex items-center gap-1.5 px-4 py-1.5 bg-[#E3A008] hover:bg-[#C1440E] active:scale-95 text-white text-xs font-black rounded-full shadow-sm transition-all duration-150 cursor-pointer"
          >
            <span>Entrar ou cadastrar-se</span>
          </button>
        </div>
      </aside>
    )
  }

  // 2. MODO BANNER FLUTUANTE INFERIOR (Idêntico ao App Móvel com Física Elástica)
  if (isMapActive) return null

  const isHiddenRoute =
    !pathname ||
    pathname === "/checkout" ||
    pathname.startsWith("/checkout") ||
    pathname === "/carrinho" ||
    pathname.startsWith("/auth") ||
    pathname.startsWith("/login") ||
    pathname.startsWith("/cadastro") ||
    pathname.startsWith("/enderecos") ||
    pathname.startsWith("/selecionar-endereco") ||
    pathname.startsWith("/cupons") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/payments") ||
    pathname.startsWith("/reset-password")

  if (isHiddenRoute) return null

  const totalCartItems = items.reduce((sum, item) => sum + item.quantity, 0)
  const hasCartItems = totalCartItems > 0

  // Posicionamento dinâmico (redesign B, < 1024px):
  // - Sem sacola: 15px acima da navbar flutuante (68px + respiro inferior), igual ao app.
  // - Com sacola: sobe acima da etiqueta inclinada da sacola para não sobrepor.
  const safeBottom = "max(env(safe-area-inset-bottom), 10px)"
  const bottomOffset = hasCartItems ? `calc(138px + ${safeBottom})` : `calc(91px + ${safeBottom})`

  const animationClass = isExiting ? "banner-elastic-exit" : "banner-elastic-enter"

  return (
    <aside
      aria-label="Aviso para clientes convidados"
      className="lg:hidden fixed left-4 right-4 z-40 transition-[bottom,transform] duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] pointer-events-auto select-none font-b-body"
      style={{ bottom: bottomOffset }}
    >
      <div className={animationClass}>
        <button
          type="button"
          onClick={handleAction}
          className="b-press w-full min-h-16 flex items-center gap-3 bg-white border border-(--b-border) rounded-[20px] py-3 px-4 shadow-b-navbar text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-b-red"
        >
          <span className="w-10 h-10 shrink-0 rounded-full bg-[#FFE7A1] flex items-center justify-center" aria-hidden="true">
            <User className="w-5 h-5 text-b-red" />
          </span>
          <span className="flex-1 min-w-0 flex flex-col">
            <span className="text-[13px] leading-[17px] font-semibold text-b-ink-secondary mb-px">
              Explore mais com sua conta Batata Top
            </span>
            <span className="text-base leading-[21px] font-black text-b-red">
              Entrar ou cadastrar-se
            </span>
          </span>
          <ChevronRight className="w-[18px] h-[18px] shrink-0 text-b-red" aria-hidden="true" />
        </button>
      </div>
    </aside>
  )
}
