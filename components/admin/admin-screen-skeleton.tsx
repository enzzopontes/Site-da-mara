import { AdminTableSkeleton } from "@/components/skeletons/admin-skeleton"
import { AdminScreen, AdminSkeleton } from "@/components/admin/admin-kit"

/** Skeleton das telas com cabeçalho próprio: kit abaixo de 1024px, o antigo no desktop. */
export function AdminScreenSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <>
      <div role="status" aria-label="Carregando" className="lg:hidden">
        <AdminScreen>
          <AdminSkeleton className="h-3 w-24" />
          <AdminSkeleton className="h-8 w-36" />
          <AdminSkeleton className="h-9 w-full rounded-full" />
          <AdminListSkeleton />
        </AdminScreen>
      </div>
      <div className="hidden lg:block">
        <AdminTableSkeleton rows={rows} />
      </div>
    </>
  )
}

export function AdminListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <AdminSkeleton key={i} className="h-[132px] w-full rounded-[22px]" />
      ))}
    </>
  )
}
