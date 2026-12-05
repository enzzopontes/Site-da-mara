"use client"

import { Fragment, useEffect, useState, type ReactNode } from "react"

// Mesmo breakpoint do Tailwind `lg` (redesign B < 1024px).
const DESKTOP_QUERY = "(min-width: 1024px)"

interface ResponsiveBranchProps {
  /** Ramo >= 1024px (já deve vir com `max-lg:hidden`). */
  desktop: ReactNode
  /** Ramo < 1024px (já deve vir com `lg:hidden`). */
  mobile: ReactNode
}

/**
 * SSR e hidratação renderizam os dois ramos (alternados só por CSS, sem layout shift nem mismatch).
 * Depois de montar, mantém só o ramo do breakpoint atual: o oculto é desmontado, o que remove
 * ids duplicados (ex.: #cupons) e timers de autoplay rodando escondidos. Troca de breakpoint remonta o outro.
 */
export function ResponsiveBranch({ desktop, mobile }: ResponsiveBranchProps) {
  const [isDesktop, setIsDesktop] = useState<boolean | null>(null)

  useEffect(() => {
    const mq = window.matchMedia(DESKTOP_QUERY)
    const update = () => setIsDesktop(mq.matches)
    update()
    mq.addEventListener("change", update)
    return () => mq.removeEventListener("change", update)
  }, [])

  return (
    <>
      {/* Fragments com key: React não acusa "unique key" ao alternar os ramos */}
      {isDesktop !== false && <Fragment key="desktop">{desktop}</Fragment>}
      {isDesktop !== true && <Fragment key="mobile">{mobile}</Fragment>}
    </>
  )
}
