import { ExpirySummaryCard, SoonestLotsCard } from "@/components/dashboard/staff/ExpiryCards"
import { OldestOrdersCard } from "@/components/dashboard/staff/OldestOrdersCard"
import { OrderFlowCard } from "@/components/dashboard/staff/OrderFlowCard"
import { RestockCard } from "@/components/dashboard/staff/RestockCard"
import { WorkQueueCard } from "@/components/dashboard/staff/WorkQueueCard"
import { StaffDashboardSummaryCards } from "./StaffDashboardSummaryCards"

/**
 * Staff dashboard. The KPI row and the work-queue card share `GET /api/v1/staff/dashboard/work-queue`. Every
 * card shows current numbers except "Luồng đơn hàng" (fixed 14 days, labelled on the card), so there is no range
 * filter.
 *
 * Below the KPI row is a 12-column bento grid that alternates wide and narrow cards (8/4, 4/8, 8/4). Cards in a
 * row stretch to the same height.
 */
export function StaffDashboard() {
  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium text-muted-foreground">Tổng quan</h2>
        <StaffDashboardSummaryCards />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium text-muted-foreground">Chi tiết</h2>
        <div className="grid gap-4 lg:grid-cols-12">
          <OrderFlowCard className="lg:col-span-8" />
          <WorkQueueCard className="lg:col-span-4" />

          <OldestOrdersCard className="lg:col-span-4" />
          <RestockCard className="lg:col-span-8" />

          <SoonestLotsCard className="lg:col-span-8" />
          <ExpirySummaryCard className="lg:col-span-4" />
        </div>
      </section>
    </div>
  )
}
