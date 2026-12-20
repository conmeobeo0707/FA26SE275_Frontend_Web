import { DiscountCards } from "@/components/dashboard/manager/DiscountCards"
import { InventoryHealthCard } from "@/components/dashboard/manager/InventoryHealthCard"
import { OrderIssuesCard } from "@/components/dashboard/manager/OrderIssuesCard"
import { ProfitCharts } from "@/components/dashboard/manager/ProfitCharts"
import { RecentOrdersCard } from "@/components/dashboard/manager/RecentOrdersCard"
import { RevenueCharts } from "@/components/dashboard/manager/RevenueCharts"
import { TopProductsCard } from "@/components/dashboard/manager/TopProductsCard"
import { RangeFilter } from "@/components/dashboard/RangeFilter"
import { useDashboardRange } from "@/hooks/useDashboardRange"
import { ManagerDashboardSummaryCards } from "./ManagerDashboardSummaryCards"

export function ManagerDashboard() {
  const { days, setDays, range, previous } = useDashboardRange()

  return (
    <div className="flex flex-col gap-6">
      <div className="flex justify-end">
        <RangeFilter value={days} onChange={setDays} />
      </div>
      <ManagerDashboardSummaryCards range={range} previous={previous} />
      <RevenueCharts range={range} />
      <ProfitCharts />
      <div className="grid items-start gap-4 xl:grid-cols-5">
        <TopProductsCard range={range} className="xl:col-span-3" />
        <RecentOrdersCard className="xl:col-span-2" />
      </div>
      <div className="grid items-start gap-4 xl:grid-cols-2">
        <InventoryHealthCard />
        <OrderIssuesCard range={range} previous={previous} />
      </div>
      <DiscountCards range={range} />
    </div>
  )
}
