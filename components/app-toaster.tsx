"use client"

import { usePathname } from "next/navigation"
import { Toaster } from "sonner"

export function AppToaster() {
  // O admin mantém o toast padrão com richColors; o redesign B vale só para a loja.
  const isAdmin = usePathname()?.startsWith("/admin")

  return (
    <Toaster
      position="top-right"
      richColors
      closeButton
      // Redesign B desktop (>= 1024px): card branco, texto escuro em negrito e ícone colorido (Figma 92:3408).
      toastOptions={
        isAdmin
          ? undefined
          : {
              classNames: {
                toast: "lg:!rounded-[20px] lg:!border-(--b-border) lg:!bg-white lg:!text-b-ink lg:!shadow-b-card lg:!font-b-body lg:!py-4 lg:!px-5",
                title: "lg:!text-sm lg:!font-extrabold lg:!text-b-ink",
                description: "lg:!text-b-ink-secondary",
              },
            }
      }
    />
  )
}
