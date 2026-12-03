import { AdminHomeMobileSkeleton } from "@/components/admin/admin-home-mobile"
import { AdminHomeDesktopSkeleton } from "@/components/admin/admin-home-desktop"

export default function Loading() {
  return (
    <>
      {/* Abaixo de 1024px: skeleton no estilo "vidro claro" */}
      <div className="lg:hidden">
        <AdminHomeMobileSkeleton />
      </div>
      <div className="hidden lg:block">
        <AdminHomeDesktopSkeleton />
      </div>
    </>
  )
}
