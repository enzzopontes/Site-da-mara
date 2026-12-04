import { Skeleton } from "@/components/ui/skeleton"
import { BAccountHeaderSkeleton } from "@/components/b-account-header"

export function PedidosSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-live="polite"
      aria-label="Carregando pedidos"
      className="min-h-screen flex flex-col max-lg:bg-b-cream lg:bg-gray-50 select-none pb-24 lg:pb-8"
    >
      {/* Top Bar Mobile (redesign B: topo vermelho com queijo) */}
      <BAccountHeaderSkeleton />

      {/* Título Desktop */}
      <div className="hidden lg:block container mx-auto px-4 py-8 max-w-2xl">
        <Skeleton className="h-8 w-48 rounded-lg mb-2" />
        <Skeleton className="h-4 w-64 rounded" />
      </div>

      {/* Lista de Pedidos */}
      <main className="container mx-auto px-4 max-w-2xl space-y-4 max-lg:space-y-3.5 pt-2 lg:pt-0">
        {[...Array(3)].map((_, i) => (
          <div
            key={i}
            className="bg-white max-lg:rounded-[20px] lg:rounded-2xl border max-lg:border-(--b-border) lg:border-[#ECE7E0] p-4 lg:p-5 max-lg:shadow-b-card lg:shadow-2xs space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Skeleton className="w-[52px] h-[52px] lg:w-10 lg:h-10 rounded-xl" />
                <div className="space-y-1">
                  <Skeleton className="h-4 w-24 rounded" />
                  <Skeleton className="h-3 w-32 rounded" />
                </div>
              </div>
              <Skeleton className="h-6 w-24 rounded-full" />
            </div>

            <div className="py-2 border-y max-lg:border-(--b-border) lg:border-[#ECE7E0]/70 space-y-1.5">
              <Skeleton className="h-3.5 w-4/5 rounded" />
              <Skeleton className="h-3.5 w-3/5 rounded" />
            </div>

            <div className="flex items-center justify-between pt-1">
              <div className="space-y-1">
                <Skeleton className="h-3 w-12 rounded" />
                <Skeleton className="h-5 w-20 rounded" />
              </div>
              <div className="flex gap-2">
                <Skeleton className="max-lg:h-11 max-lg:rounded-b-pill lg:h-9 w-24 lg:rounded-xl" />
                <Skeleton className="max-lg:h-11 max-lg:rounded-b-pill lg:h-9 w-28 lg:rounded-xl" />
              </div>
            </div>
          </div>
        ))}
      </main>
    </div>
  )
}
