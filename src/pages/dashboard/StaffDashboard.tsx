import { ExpirySummaryCard, SoonestLotsCard } from "@/components/dashboard/staff/ExpiryCards"
import { OldestOrdersCard } from "@/components/dashboard/staff/OldestOrdersCard"
import { OrderFlowCard } from "@/components/dashboard/staff/OrderFlowCard"
import { RestockCard } from "@/components/dashboard/staff/RestockCard"
import { WorkQueueCard } from "@/components/dashboard/staff/WorkQueueCard"

/** Work first: the queue says what to do now, the rest only supports it. */
export function StaffDashboard() {
  return (
    <div className="flex flex-col gap-6">
      <WorkQueueCard />
      <div className="grid items-start gap-4 xl:grid-cols-2">
        <OldestOrdersCard />
        <OrderFlowCard />
      </div>
      <div className="grid items-start gap-4 xl:grid-cols-2">
        <ExpirySummaryCard />
        <SoonestLotsCard />
      </div>
      <RestockCard />
    </div>
  )
}
