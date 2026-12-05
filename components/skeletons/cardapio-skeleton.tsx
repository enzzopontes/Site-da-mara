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
      className="flex-1 bg-b-cream pb-24 select-none min-h-screen"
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

      {/* Redesign B desktop (>= 1024px): categorias à esquerda, busca e grade de 3 colunas (Figma 92:4202) */}
      <div className="max-lg:hidden mx-auto grid w-full max-w-[1440px] grid-cols-[240px_minmax(0,1fr)] gap-x-8 px-8 pt-10 xl:px-20">
        <div className="flex flex-col gap-3">
          <Skeleton className="mb-1 h-5 w-[174px] rounded-[10px] bg-[#F1E6D2]" />
          {[0, 1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-9 w-[212px] rounded-[12px] bg-[#F1E6D2]" />
          ))}
        </div>
        <div>
          <Skeleton className="h-12 w-full rounded-full bg-[#F1E6D2]" />
          <div className="mt-4 grid grid-cols-2 gap-4 xl:grid-cols-3">
            {[...Array(6)].map((_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
