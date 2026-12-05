"use client"

import { useEffect } from "react"

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error("[error]", error)
  }, [error])

  const content = (
    <main
      role="alert"
      /* Redesign B desktop (>= 1024px): classes "!" vencem o estilo inline; abaixo de 1024px nada muda */
      className="lg:bg-b-cream! lg:font-b-body! lg:gap-4!"
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 12,
        padding: 24,
        textAlign: "center",
        background: "#F7F4EF",
        color: "#1F1B16",
        fontFamily: "system-ui, sans-serif",
      }}
    >
      {/* Redesign B desktop (Figma 68:2502): conteúdo dentro de card branco; abaixo de 1024px o wrapper é "contents" */}
      <div className="contents lg:flex lg:w-full lg:max-w-[640px] lg:flex-col lg:items-center lg:gap-4 lg:rounded-[28px] lg:bg-white lg:px-12 lg:py-12 lg:shadow-b-card">
      <div aria-hidden="true" className="hidden lg:flex h-[72px] w-[72px] items-center justify-center rounded-full bg-b-red/10 font-b-display text-[40px] font-black leading-none text-b-red">!</div>
      <h1 className="lg:font-b-display! lg:text-[40px]! lg:leading-[48px]! lg:text-b-ink! lg:tracking-[-0.5px]" style={{ fontSize: 24, fontWeight: 900, margin: 0 }}>Algo deu errado</h1>
      <p className="lg:text-base! lg:font-semibold lg:text-b-ink-secondary!" style={{ fontSize: 14, color: "#6B6157", margin: 0 }}>
        Não foi possível carregar esta página. Tente novamente.
      </p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 12, justifyContent: "center", marginTop: 8 }}>
        <button
          type="button"
          onClick={() => reset()}
          className="lg:bg-b-red! lg:rounded-full! lg:shadow-b-card lg:hover:bg-b-red-dark!"
          style={{
            background: "#E3A008",
            color: "#fff",
            fontWeight: 800,
            border: 0,
            borderRadius: 12,
            padding: "14px 32px",
            cursor: "pointer",
          }}
        >
          Tentar novamente
        </button>
        <a
          href="/"
          className="lg:bg-white! lg:border-[1.5px]! lg:border-(--b-border)! lg:rounded-full! lg:text-b-ink!"
          style={{
            border: "1px solid #E3A008",
            color: "#1F1B16",
            fontWeight: 800,
            borderRadius: 12,
            padding: "14px 24px",
            textDecoration: "none",
          }}
        >
          Voltar ao início
        </a>
      </div>
      </div>
    </main>
  )

  return content
}
