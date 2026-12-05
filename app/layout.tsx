import type React from "react"
import type { Metadata, Viewport } from "next"
import { headers } from "next/headers"
import { Geist, Fraunces, Nunito } from "next/font/google"
import { ThemedAlertHost } from "@/components/notifications/themed-alert-host"
import { Toaster } from "sonner"
import { CartProvider } from "@/lib/cart-context"
import { AuthProvider } from "@/lib/auth-context"
import { OfflineDetector } from "@/components/offline-detector"
import { MobileNavbar } from "@/components/mobile-navbar"
import { CartBar } from "@/components/cart-bar"
import { GuestTopbar } from "@/components/guest-topbar"
import { AuthModal } from "@/components/auth-modal"
import { CookieConsent } from "@/components/cookie-consent"
import { MetaPixel } from "@/components/meta-pixel"
import "./globals.css"

const geist = Geist({ subsets: ["latin"] })

// Redesign B (mobile < 1024px): só expõe variáveis CSS; o desktop segue em Geist.
const fraunces = Fraunces({
  subsets: ["latin"],
  weight: ["900"],
  variable: "--font-fraunces",
  display: "swap",
})
const nunito = Nunito({
  subsets: ["latin"],
  weight: ["600", "700", "800", "900"],
  variable: "--font-nunito",
  display: "swap",
})

// viewportFit cover: libera env(safe-area-inset-*) no iOS (barra inferior do admin)
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
}

export const metadata: Metadata = {
  title: "batata top - Batatas Recheadas Delivery",
  description: "As melhores batatas recheadas da cidade! Peça agora pelo delivery.",
  generator: "Enzzo Baraldo",
  manifest: "/site.webmanifest",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/android-chrome-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/android-chrome-512x512.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: "/favicon.ico",
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const nonce = (await headers()).get("x-nonce") ?? undefined

  return (
    <html lang="pt-BR" className={`${fraunces.variable} ${nunito.variable}`}>
      <body className={`${geist.className} font-sans antialiased`}>
        <MetaPixel nonce={nonce} />
        <AuthProvider>
          <CartProvider>
            <OfflineDetector>
              {children}
              <CartBar />
              <GuestTopbar />
              <MobileNavbar />
              <AuthModal />
              <CookieConsent />
            </OfflineDetector>
            <ThemedAlertHost />
            <Toaster
              position="top-right"
              richColors
              closeButton
              // Redesign B desktop (>= 1024px): card branco, texto escuro em negrito e ícone colorido (Figma 92:3408).
              toastOptions={{
                classNames: {
                  toast: "lg:!rounded-[20px] lg:!border-(--b-border) lg:!bg-white lg:!text-b-ink lg:!shadow-b-card lg:!font-b-body lg:!py-4 lg:!px-5",
                  title: "lg:!text-sm lg:!font-extrabold lg:!text-b-ink",
                  description: "lg:!text-b-ink-secondary",
                },
              }}
            />
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  )
}
