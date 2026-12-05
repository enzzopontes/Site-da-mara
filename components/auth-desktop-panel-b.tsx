import Image from "next/image"
import Link from "next/link"

interface AuthDesktopPanelBProps {
  /** Borda do painel vermelho onde escorre o queijo. */
  cheese?: "top" | "bottom"
  className?: string
}

/**
 * Redesign B desktop (>= 1024px): painel vermelho das telas de login/cadastro, com logo,
 * frase da marca e foto redonda de uma Batata Recheada. Abaixo de 1024px não aparece.
 */
export function AuthDesktopPanelB({ cheese = "bottom", className = "" }: AuthDesktopPanelBProps) {
  return (
    <aside
      aria-hidden="true"
      className={`max-lg:hidden relative overflow-hidden bg-b-red font-b-body ${className}`.trim()}
    >
      <div className="sticky top-0 flex h-dvh flex-col items-center overflow-hidden">
        {cheese === "top" ? (
          <div
            className="absolute inset-x-0 top-0 h-[46px] bg-repeat-x"
            style={{
              backgroundImage: "url(/images/b-desktop/queijo-topo.svg)",
              backgroundSize: "1440px 46px",
              backgroundPosition: "left top",
            }}
          />
        ) : (
          /* Figma 61:373: faixa de queijo escorrendo na borda de baixo, abaixo da foto */
          <div
            className="absolute inset-x-0 bottom-0 h-[min(80px,8.4vh)] bg-repeat-x"
            style={{
              backgroundImage: "url(/images/b-desktop/queijo-rodape.svg)",
              backgroundSize: "auto 100%",
              backgroundPosition: "left top",
            }}
          />
        )}
        <div className="flex flex-col items-center gap-[min(28px,2.9vh)] px-10 pt-[11.5vh]">
          <Link href="/" tabIndex={-1} className="block">
            <Image
              src="/images/batata-top-estendida.png"
              alt=""
              width={1258}
              height={474}
              priority
              className="h-auto w-[min(480px,30vw,50vh)] object-contain"
            />
          </Link>
          <p className="max-w-[480px] text-center font-b-display text-[min(34px,3.5vh)] leading-[1.18] font-black text-white">
            As melhores batatas recheadas de Iacanga.
          </p>
        </div>
        <div className="relative mt-[6vh] aspect-square w-[min(380px,26vw,39.5vh)] shrink-0 overflow-hidden rounded-full border-[10px] border-b-yellow">
          <Image
            src="/products/calabresa-especial.jpg"
            alt=""
            fill
            sizes="420px"
            className="object-cover"
          />
        </div>
      </div>
    </aside>
  )
}
