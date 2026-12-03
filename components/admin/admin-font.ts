import { Plus_Jakarta_Sans } from "next/font/google"

// Fonte do painel admin no estilo "vidro claro" (aplicada só abaixo de 1024px).
// Declara apenas a variável CSS --font-admin; quem usa decide onde aplicar.
export const adminFont = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-admin",
  display: "swap",
})
