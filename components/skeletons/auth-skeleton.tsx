import { Skeleton } from "@/components/ui/skeleton"
import { MeltDrips } from "@/components/melt-drips"

export function AuthSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-live="polite"
      aria-label="Carregando autenticação"
      className="min-h-dvh w-full bg-white max-lg:bg-b-cream text-[#1F1B16] flex flex-col select-none"
    >
      {/* Redesign B (< 1024px): mesmas medidas do topo vermelho com logo (AuthBHeader) */}
      <div className="lg:hidden">
        <div
          className="flex items-center justify-between bg-b-red px-4 pb-2.5"
          style={{ paddingTop: "calc(env(safe-area-inset-top, 0px) + 8px)" }}
        >
          <div className="h-11 w-11 rounded-full bg-white/16" />
          <div className="h-24 w-24 rounded-full bg-white/12" />
          <div className="h-11 w-11" />
        </div>
        <div className="bg-b-cream">
          <MeltDrips band={8} variant="hero" />
        </div>
      </div>
      <div className="w-full max-w-md mx-auto px-5 pt-6 pb-10 flex-1 flex flex-col max-lg:px-6 max-lg:pt-3">
        <div className="mb-8 max-lg:hidden">
          <Skeleton className="w-10 h-10 rounded-full" />
        </div>

        <div className="space-y-3 mb-8">
          <Skeleton className="h-7 w-56 rounded-lg" />
          <Skeleton className="h-4 w-72 rounded" />
        </div>

        <div className="space-y-4">
          <Skeleton className="h-14 w-full rounded-2xl max-lg:h-[58px] max-lg:rounded-[14px]" />
          <Skeleton className="h-14 w-full rounded-2xl max-lg:h-[52px] max-lg:rounded-full" />
        </div>

        <div className="mt-auto pt-8">
          <Skeleton className="h-14 w-full rounded-2xl max-lg:h-[52px] max-lg:rounded-full" />
        </div>
      </div>
    </div>
  )
}
