import { AdminMarketingSkeleton } from "@/components/admin/marketing-mobile-kit"
import { DesktopMarketingSkeleton } from "@/components/admin/marketing-desktop-kit"

export default function Loading() {
  return (
    <>
      <div className="lg:hidden">
        <AdminMarketingSkeleton />
      </div>
      <div className="hidden lg:block">
        <DesktopMarketingSkeleton stats={4} />
      </div>
    </>
  )
}
