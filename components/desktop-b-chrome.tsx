"use client"

import { HeaderWrapper } from "@/components/header-wrapper"
import { FooterDesktopB } from "@/components/footer-desktop-b"
import { ResponsiveBranch } from "@/components/responsive-branch"

/**
 * Redesign B desktop (>= 1024px): header e rodapé "queijo derretido" para telas que, no mobile,
 * desenham o próprio topo e não usam o header/rodapé globais. Abaixo de 1024px não monta nada,
 * então o layout mobile dessas telas fica idêntico.
 */
export function DesktopHeaderB() {
  // SSR renderiza o ramo desktop também em telas < 1024px até hidratar: o wrapper oculta o header
  // global (que tem partes mobile) nesse intervalo. "contents" no desktop preserva o sticky do header.
  return (
    <ResponsiveBranch
      desktop={
        <div className="max-lg:hidden lg:contents">
          <HeaderWrapper />
        </div>
      }
      mobile={null}
    />
  )
}

export function DesktopFooterB() {
  return (
    <ResponsiveBranch
      desktop={
        <footer role="contentinfo" aria-label="Rodapé do site" className="max-lg:hidden">
          <FooterDesktopB />
        </footer>
      }
      mobile={null}
    />
  )
}
