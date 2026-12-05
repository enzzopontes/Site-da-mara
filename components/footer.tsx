"use client"

import { usePathname } from "next/navigation"
import { FooterMobileB } from "@/components/footer-mobile-b"
import { FooterDesktopB } from "@/components/footer-desktop-b"
import { shouldShowMobileTabBar } from "@/lib/mobile-tab-routes"
import { useAuth } from "@/lib/auth-context"

export function Footer() {
  const pathname = usePathname()
  const { user } = useAuth()
  return (
    // Rodapé "queijo derretido" do redesign B: versão mobile (< 1024px) e desktop (>= 1024px).
    <footer role="contentinfo" aria-label="Rodapé do site">
      {/* Convidado vê o aviso flutuante mesmo sem navbar: precisa da mesma folga. */}
      <FooterMobileB withTabBar={shouldShowMobileTabBar(pathname) || !user} />
      {/* >= 1024px: rodapé "queijo derretido" do redesign B desktop (mesmos links e dados legais). */}
      <FooterDesktopB />
    </footer>
  )
}
