import { VoucherCard } from "@/components/dashboard/manager/DiscountCards"
import { InventoryValueCard, SlowItemsCard } from "@/components/dashboard/manager/InventoryCards"
import { OrderOutcomeCard, SupportRequestsCard } from "@/components/dashboard/manager/OrderIssueCards"
import { NetProfitCard, ProfitWaterfallCard } from "@/components/dashboard/manager/ProfitCards"
import { RevenueCard } from "@/components/dashboard/manager/RevenueCard"
import { TopProductsCard } from "@/components/dashboard/manager/TopProductsCard"
import { RangeFilter } from "@/components/dashboard/RangeFilter"
import { useDashboardRange } from "@/hooks/useDashboardRange"
import { ManagerDashboardSummaryCards } from "./ManagerDashboardSummaryCards"

/**
 * Manager dashboard. The range filter sits on "Tổng quan" because it drives the revenue KPIs and every card under
 * "Chi tiết theo kỳ". Cards under "Kho và lợi nhuận" ignore it and carry a "Theo tháng" or "Hiện tại" badge.
 *
 * Below the KPI row is a 12-column bento grid that alternates wide and narrow cards; cards in a row stretch to
 * the same height. One column below `lg`.
 */
export function ManagerDashboard() {
  const { days, setDays, range, previous } = useDashboardRange()

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-medium text-muted-foreground">Tổng quan</h2>
          <RangeFilter value={days} onChange={setDays} />
        </div>
        <ManagerDashboardSummaryCards range={range} previous={previous} />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium text-muted-foreground">Chi tiết theo kỳ</h2>
        <div className="grid gap-4 lg:grid-cols-12">
          <RevenueCard range={range} className="lg:col-span-8" />
          <OrderOutcomeCard range={range} previous={previous} className="lg:col-span-4" />

          <SupportRequestsCard range={range} className="lg:col-span-4" />
          <TopProductsCard range={range} className="lg:col-span-8" />

          <VoucherCard range={range} className="lg:col-span-12" />
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium text-muted-foreground">Kho và lợi nhuận</h2>
        <div className="grid gap-4 lg:grid-cols-12">
          <NetProfitCard className="lg:col-span-4" />
          <ProfitWaterfallCard className="lg:col-span-8" />

          <SlowItemsCard className="lg:col-span-8" />
          <InventoryValueCard className="lg:col-span-4" />
        </div>
      </section>
    </div>
  )
}
