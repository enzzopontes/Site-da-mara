import { Skeleton } from "@/components/ui/skeleton"
import { ProductCardSkeleton } from "./product-card-skeleton"

// Redesign B (< 1024px): mesmas medidas da Início final (sem layout shift).
function HomeSkeletonB() {
  return (
    <div className="lg:hidden min-h-screen bg-b-cream">
      <div className="sticky top-0 z-40 h-[68px] bg-b-red px-5 flex items-center gap-2.5">
        <div className="h-[38px] w-48 rounded-[19px] bg-white/16 mr-auto" />
        <div className="h-10 w-10 rounded-full bg-b-yellow" />
      </div>
      <div className="bg-b-red px-5 pt-1 pb-[22px]">
        <div className="h-9 w-48 rounded-lg bg-white/20 animate-pulse" />
        <div className="mt-4 h-12 rounded-b-pill bg-white" />
      </div>
      {/* Faixa amarela do queijo (gotas entram quando a página monta) */}
      <div className="h-3 bg-b-yellow -mt-px" />
      <div className="h-[45px]" />

      {/* Números da loja */}
      <div className="flex justify-between gap-2 px-5 pt-3.5">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="space-y-1">
            <Skeleton className="h-6 w-16 rounded-md" />
            <Skeleton className="h-3 w-12 rounded" />
          </div>
        ))}
      </div>

      {/* Círculos de categoria */}
      <div className="flex justify-center gap-[11px] px-5 pt-[26px]">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="flex w-[58px] flex-col items-center gap-2">
            <Skeleton variant="circle" className="h-[58px] w-[58px]" />
            <Skeleton className="h-3 w-12 rounded" />
          </div>
        ))}
      </div>

      {/* Banner */}
      <div className="px-5 pt-6">
        <Skeleton className="w-full rounded-b-pill" style={{ aspectRatio: "2.4" }} />
      </div>

      {/* Cartela de fidelidade */}
      <div className="px-5 pt-6">
        <Skeleton className="h-[76px] w-full rounded-[20px]" />
      </div>

      {/* Destaques */}
      <div className="flex flex-col gap-3.5 pt-7">
        <div className="flex items-center justify-between px-5">
          <Skeleton className="h-6 w-32 rounded-md" />
          <Skeleton className="h-4 w-16 rounded" />
        </div>
        <div className="flex gap-3 overflow-hidden px-5 py-1">
          {[0, 1, 2].map((i) => (
            <div key={i} className="w-[156px] shrink-0 rounded-[20px] border border-(--b-border) bg-white p-2 shadow-b-card">
              <Skeleton className="h-[104px] w-full rounded-[14px]" />
              <div className="flex flex-col gap-2 px-0.5 pt-2.5">
                <Skeleton className="h-3.5 w-4/5 rounded-md" />
                <div className="flex items-center justify-between">
                  <Skeleton className="h-4 w-16 rounded-md" />
                  <Skeleton variant="circle" className="h-8 w-8" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Lista por categoria */}
      <div className="flex flex-col gap-3 px-5 pt-7 pb-40">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex items-center gap-3 rounded-[20px] bg-white p-2.5 shadow-b-card">
            <Skeleton className="h-[76px] w-[76px] shrink-0 rounded-[14px]" />
            <div className="flex flex-1 flex-col gap-[5px]">
              <Skeleton className="h-[15px] w-[70%] rounded-md" />
              <Skeleton className="h-3 w-[90%] rounded-md" />
              <Skeleton className="h-[15px] w-[70px] rounded-md" />
            </div>
            <Skeleton variant="circle" className="h-9 w-9 shrink-0" />
          </div>
        ))}
      </div>
    </div>
  )
}

export function HomeSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-live="polite"
      aria-label="Carregando página inicial"
      className="min-h-screen flex flex-col bg-b-cream select-none"
    >
      <HomeSkeletonB />

      {/* Redesign B desktop (>= 1024px): header vermelho, capa e grade de cards (Figma 92:4202) */}
      <div className="max-lg:hidden sticky top-0 z-40">
        <div className="h-[100px] bg-b-red px-8 xl:px-20 flex items-center gap-6">
          <div className="h-14 w-48 rounded-2xl bg-white/16" />
          <div className="mx-auto flex gap-6">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-4 w-16 rounded-full bg-white/20" />
            ))}
          </div>
          <div className="h-11 w-44 rounded-full bg-white/16" />
          <div className="h-11 w-28 rounded-full bg-b-yellow" />
          <div className="h-11 w-11 rounded-full bg-b-yellow" />
        </div>
        <div className="h-3 bg-b-yellow" />
      </div>

      <main className="max-lg:hidden flex-1 bg-b-cream pb-24">
        <div className="mx-auto w-full max-w-[1440px] px-8 pt-10 xl:px-20">
          <Skeleton className="h-[250px] w-full rounded-[28px] bg-[#F1E6D2]" />
          <Skeleton className="mt-6 h-7 w-[300px] rounded-[10px] bg-[#F1E6D2]" />
          <div className="mt-5 grid grid-cols-4 gap-5">
            {[0, 1, 2, 3].map((i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        </div>
      </main>
    </div>
  )
}
