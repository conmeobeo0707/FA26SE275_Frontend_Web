import { DailyAreaChart } from "@/components/dashboard/DailyAreaChart"
import { DashboardCard } from "@/components/dashboard/DashboardCard"
import { BarChartSkeleton } from "@/components/ui/skeleton-patterns"
import { useDashboardQuery } from "@/hooks/useDashboardQuery"
import { fillRevenueDays, formatCompactVND } from "@/lib/dashboardRange"
import { formatVND } from "@/lib/format"
import { staffOrderService } from "@/services/staffOrderService"
import type { RevenueReportResponse } from "@/types"

const HEIGHT = 240

/** Revenue and order count on separate charts: their scales are too far apart for one axis. */
export function RevenueCharts({ range }: { range: { from: string; to: string } }) {
  // Same key as the summary cards, so the report is only fetched once.
  const revenue = useDashboardQuery(["revenue", range], () => staffOrderService.revenueReport({ type: "DAY", ...range }))
  const isEmpty = (report: RevenueReportResponse) => report.totalOrders === 0

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <DashboardCard
        title="Doanh thu theo ngày"
        description="Sau giảm giá, không gồm phí ship, tính theo ngày giao"
        query={revenue}
        skeleton={<BarChartSkeleton height={HEIGHT} />}
        isEmpty={isEmpty}
      >
        {(report) => (
          <DailyAreaChart
            data={fillRevenueDays(report.points, range.from, range.to)}
            dateKey="period"
            series={[{ key: "revenue", name: "Doanh thu", color: "var(--color-series-1)" }]}
            height={HEIGHT}
            formatValue={formatVND}
            formatTick={formatCompactVND}
          />
        )}
      </DashboardCard>
      <DashboardCard
        title="Đơn đã giao theo ngày"
        description="Không gồm đơn giao bù"
        query={revenue}
        skeleton={<BarChartSkeleton height={HEIGHT} />}
        isEmpty={isEmpty}
      >
        {(report) => (
          <DailyAreaChart
            data={fillRevenueDays(report.points, range.from, range.to)}
            dateKey="period"
            series={[{ key: "orderCount", name: "Đơn đã giao", color: "var(--color-series-3)" }]}
            height={HEIGHT}
          />
        )}
      </DashboardCard>
    </div>
  )
}
