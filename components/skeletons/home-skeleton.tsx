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
      className="min-h-screen flex flex-col bg-[#F7F5F0] max-lg:bg-b-cream select-none"
    >
      <HomeSkeletonB />

      {/* Header Skeleton */}
      <header className="max-lg:hidden sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#ECE7E0] h-14 sm:h-16 px-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Skeleton className="w-8 h-8 sm:w-10 sm:h-10 rounded-full" />
          <div className="space-y-1">
            <Skeleton className="w-24 sm:w-32 h-3.5 rounded" />
            <Skeleton className="w-16 sm:w-20 h-2.5 rounded" />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="w-9 h-9 rounded-full" />
          <Skeleton className="w-9 h-9 rounded-full" />
        </div>
      </header>

      <main className="max-lg:hidden flex-1 pb-20">
        {/* Hero Capa */}
        <div className="w-full h-32 sm:h-52 md:h-64 relative bg-[#EAE5DF]">
          <Skeleton className="w-full h-full rounded-none" />
        </div>

        {/* Card Sobreposto do Restaurante */}
        <div className="container mx-auto px-4 max-w-5xl">
          <div className="-mt-8 sm:-mt-16 relative z-10 bg-white rounded-2xl sm:rounded-3xl border border-[#ECE7E0] p-4 sm:p-6 shadow-sm mb-6 sm:mb-8">
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4">
              <Skeleton className="w-16 h-16 sm:w-20 sm:h-20 rounded-full ring-4 ring-white shadow-md shrink-0" />
              <div className="flex-1 text-center sm:text-left space-y-2 w-full">
                <div className="flex flex-col sm:flex-row items-center sm:items-center gap-2 justify-center sm:justify-start">
                  <Skeleton className="h-6 w-36 sm:w-48 rounded-lg" />
                  <Skeleton className="h-5 w-24 rounded-full" />
                </div>
                <Skeleton className="h-3.5 w-44 sm:w-64 rounded mx-auto sm:mx-0" />
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                  <Skeleton className="h-6 w-20 rounded-full" />
                  <Skeleton className="h-6 w-28 rounded-full" />
                  <Skeleton className="h-6 w-24 rounded-full" />
                </div>
              </div>
            </div>
          </div>

          {/* Grid de Categorias */}
          <section className="mb-6 sm:mb-8">
            <div className="flex items-center justify-between mb-3">
              <Skeleton className="h-5 w-28 rounded-md" />
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5 sm:gap-4">
              {[...Array(6)].map((_, i) => (
                <div
                  key={i}
                  className="bg-white rounded-2xl p-3 border border-[#ECE7E0] flex flex-col items-center gap-2"
                >
                  <Skeleton className="w-10 h-10 sm:w-12 sm:h-12 rounded-full" />
                  <Skeleton className="h-3 w-14 rounded" />
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Seção Destaques */}
        <section className="bg-white pt-6 pb-8 sm:pt-8 sm:pb-10">
          <div className="container mx-auto px-4 max-w-5xl">
            <div className="flex items-center justify-between mb-4 sm:mb-6 pb-3 border-b border-[#ECE7E0]">
              <Skeleton className="h-6 w-40 rounded-lg" />
              <Skeleton className="h-4 w-24 rounded" />
            </div>
            <div className="flex gap-3 sm:gap-4 overflow-hidden pb-2">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="w-[230px] sm:w-[260px] shrink-0">
                  <ProductCardSkeleton />
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Banners de Cupons */}
        <section className="bg-[#F7F4EF] border-y border-[#ECE7E0] py-5">
          <div className="container mx-auto px-4 max-w-5xl">
            <div className="flex items-center justify-between mb-3.5 px-1">
              <Skeleton className="h-4 w-36 rounded" />
              <Skeleton className="h-3.5 w-20 rounded" />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <div className="h-24 sm:h-28 rounded-2xl bg-white border border-[#ECE7E0] p-4 flex items-center justify-between">
                <div className="space-y-2">
                  <Skeleton className="h-4 w-32 rounded" />
                  <Skeleton className="h-3 w-48 rounded" />
                </div>
                <Skeleton className="h-8 w-20 rounded-xl" />
              </div>
              <div className="h-24 sm:h-28 rounded-2xl bg-white border border-[#ECE7E0] p-4 hidden md:flex items-center justify-between">
                <div className="space-y-2">
                  <Skeleton className="h-4 w-28 rounded" />
                  <Skeleton className="h-3 w-40 rounded" />
                </div>
                <Skeleton className="h-8 w-20 rounded-xl" />
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}
