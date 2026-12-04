import { Skeleton } from "@/components/ui/skeleton"
import { MeltDrips } from "@/components/melt-drips"

export function PerfilSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-live="polite"
      aria-label="Carregando perfil"
      className="min-h-screen flex flex-col max-lg:bg-b-cream lg:bg-[#F7F5F0] antialiased select-none pb-24 lg:pb-12"
    >
      {/* Header bar */}
      <header className="hidden md:flex sticky top-0 z-40 bg-white border-b border-[#ECE7E0] h-14 sm:h-16 px-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Skeleton className="w-8 h-8 rounded-full" />
          <Skeleton className="w-24 h-5 rounded-md" />
        </div>
      </header>

      <main className="flex-1 max-w-2xl mx-auto w-full lg:py-8 lg:px-4">
        <div className="lg:bg-white lg:rounded-2xl lg:shadow-sm lg:border lg:border-[#ECE7E0] lg:overflow-hidden px-5 max-lg:pt-0 max-lg:pb-6 lg:py-6 space-y-6 max-lg:space-y-4">
          {/* Header Profile Info (redesign B < 1024px: faixa vermelha + queijo) */}
          <div>
          <div className="flex items-center gap-4 max-lg:-mx-5 max-lg:px-5 max-lg:pt-4 max-lg:pb-6 max-lg:bg-b-red">
            <Skeleton className="max-lg:h-[72px] max-lg:w-[72px] max-lg:bg-white/28 lg:h-16 lg:w-16 rounded-full shrink-0" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-5 w-44 rounded-md max-lg:bg-white/28" />
              <Skeleton className="h-3.5 w-52 rounded max-lg:bg-white/28" />
              <Skeleton className="h-5 w-36 rounded-full max-lg:bg-white/28" />
            </div>
          </div>
          <MeltDrips band={10} variant="hero" className="lg:hidden -mx-5" style={{ width: "calc(100% + 2.5rem)" }} />
          </div>

          {/* Card de Cupons de Destaque */}
          <div className="h-24 w-full max-lg:rounded-[20px] lg:rounded-2xl max-lg:bg-[#FFE7A1] max-lg:shadow-b-card lg:bg-[#F7F5F0] lg:border lg:border-[#ECE7E0] p-4 flex items-center justify-between">
            <div className="space-y-2">
              <Skeleton className="h-4 w-32 rounded" />
              <Skeleton className="h-3 w-44 rounded" />
            </div>
            <Skeleton className="h-8 w-16 rounded-full" />
          </div>

          {/* Linhas de Acordeão */}
          <div className="space-y-4 pt-2 max-lg:space-y-0 max-lg:pt-1 max-lg:pb-1 max-lg:px-4 max-lg:bg-white max-lg:rounded-[20px] max-lg:shadow-b-card">
            {[...Array(4)].map((_, i) => (
              <div
                key={i}
                className="py-3 max-lg:min-h-16 border-b max-lg:border-(--b-border) max-lg:last:border-b-0 lg:border-[#ECE7E0]/70 flex items-center justify-between"
              >
                <div className="flex items-center gap-3.5">
                  <Skeleton className="max-lg:h-10 max-lg:w-10 max-lg:rounded-full lg:h-6 lg:w-6 lg:rounded-md" />
                  <div className="space-y-1.5">
                    <Skeleton className="h-4 w-36 rounded" />
                    <Skeleton className="h-3 w-48 rounded" />
                  </div>
                </div>
                <Skeleton className="h-4 w-4 rounded" />
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  )
}
