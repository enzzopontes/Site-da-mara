import { Skeleton } from "@/components/ui/skeleton"
import { MeltDrips } from "@/components/melt-drips"
import { ProductCardSkeleton } from "./product-card-skeleton"

export function CardapioSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-live="polite"
      aria-label="Carregando cardápio"
      className="flex-1 bg-gray-50 max-lg:bg-b-cream pb-24 select-none min-h-screen"
    >
      {/* Redesign B (< 1024px): mesmas medidas do topo vermelho, busca, abas e cards em linha */}
      <div className="lg:hidden">
        <div className="bg-b-red">
          <div className="flex min-h-[62px] items-center gap-3 px-5 pt-2 pb-3.5">
            <div className="h-7 w-36 rounded-lg bg-white/20" />
            <div className="ml-auto h-10 w-10 rounded-full bg-white/16" />
          </div>
        </div>
        <MeltDrips band={8} variant="hero" />
        <div className="relative z-[1] -mt-2 px-5">
          <div className="h-12 w-full rounded-b-pill bg-white shadow-b-card" />
        </div>
        <div className="flex gap-2 overflow-hidden px-5 pt-4 pb-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="flex h-[38px] shrink-0 items-center gap-1.5 rounded-[19px] bg-white pl-1.5 pr-3.5 shadow-b-card">
              <Skeleton className="h-7 w-7 rounded-full" />
              <Skeleton className="h-3 w-14 rounded" />
            </div>
          ))}
        </div>
        <div className="flex flex-col gap-3 px-5 pt-6">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="flex items-center gap-3 rounded-[20px] bg-white py-3 pl-3.5 pr-3 shadow-b-card">
              <div className="flex flex-1 flex-col gap-[5px]">
                <Skeleton className="h-[17px] w-[65%] rounded-md" />
                <Skeleton className="h-3 w-[90%] rounded-md" />
                <Skeleton className="h-[11px] w-[40%] rounded-md" />
                <Skeleton className="h-4 w-[72px] rounded-md" />
              </div>
              <Skeleton className="h-24 w-24 shrink-0 rounded-[14px]" />
            </div>
          ))}
        </div>
      </div>

      <div className="max-lg:hidden">
      {/* Bloco Sticky Flush: Busca + Categorias */}
      <div className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#ECE7E0] shadow-xs">
        <div className="w-full pt-2 pb-2.5 flex flex-col items-center lg:h-16 lg:py-0 lg:justify-center">
          {/* Busca Skeleton (visível no mobile, oculta no desktop no topo) */}
          <div className="w-full max-w-2xl px-3 sm:px-6 mb-2 md:hidden">
            <Skeleton className="h-11 w-full rounded-xl" />
          </div>

          {/* Abas de Categorias Skeleton (Centralizadas no Desktop) */}
          <div className="w-full overflow-x-auto no-scrollbar py-0.5">
            <div className="flex items-center gap-2 sm:gap-2.5 w-max md:mx-auto px-3 sm:px-6">
              <div className="w-10 h-10 rounded-full border border-[#ECE7E0] bg-[#FDFBF7] flex items-center justify-center shrink-0">
                <Skeleton className="w-8 h-8 rounded-full" />
              </div>
              {[...Array(3)].map((_, i) => (
                <div
                  key={i}
                  className="h-9 md:h-9.5 pl-2 pr-3.5 md:pr-4 rounded-full border border-[#ECE7E0] bg-[#FDFBF7] flex items-center gap-2 shrink-0"
                >
                  <Skeleton className="w-7 h-7 rounded-full" />
                  <Skeleton className="w-14 h-3.5 rounded" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Grid de Produtos */}
      <div className="max-w-5xl mx-auto px-4 py-5 sm:py-7">
        <div className="flex items-center justify-between mb-4">
          <Skeleton className="h-7 w-48 rounded-md" />
          <Skeleton className="h-4 w-28 rounded" />
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
          {[...Array(8)].map((_, i) => (
            <ProductCardSkeleton key={i} />
          ))}
        </div>
      </div>
      </div>
    </div>
  )
}
