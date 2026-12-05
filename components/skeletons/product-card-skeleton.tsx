import { Skeleton } from "@/components/ui/skeleton"

// Card de produto em carregamento (só desktop >= 1024px): mesmo card branco do redesign B (Figma 92:4202).
export function ProductCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex flex-col rounded-[20px] border border-(--b-border) bg-white p-3 shadow-b-card select-none"
    >
      <Skeleton className="h-[144px] w-full rounded-[14px] bg-[#F1E6D2]" />
      <div className="flex flex-col gap-2 px-0.5 pt-3">
        <Skeleton className="h-3.5 w-1/2 rounded-full bg-[#F1E6D2]" />
        <Skeleton className="h-3 w-1/3 rounded-full bg-[#F1E6D2]" />
        <div className="flex items-center justify-between pt-2">
          <Skeleton className="h-3.5 w-1/4 rounded-full bg-[#F1E6D2]" />
          <Skeleton variant="circle" className="h-9 w-9 bg-[#F1E6D2]" />
        </div>
      </div>
    </div>
  )
}
