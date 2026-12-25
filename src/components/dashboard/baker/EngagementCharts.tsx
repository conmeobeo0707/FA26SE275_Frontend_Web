import { DailyAreaChart } from "@/components/dashboard/DailyAreaChart"
import { DashboardCard } from "@/components/dashboard/DashboardCard"
import { BarChartSkeleton } from "@/components/ui/skeleton-patterns"
import { useDashboardQuery } from "@/hooks/useDashboardQuery"
import { roleDashboardService } from "@/services/roleDashboardService"
import type { RecipeDashboardScope } from "@/types"

interface EngagementChartProps {
  scope: RecipeDashboardScope
  range: { from: string; to: string }
  className?: string
  height?: number
}

/** Daily views. Bookmarks have no chart: the total is a KPI and each recipe's saves are in the performance table. */
export function ViewsChartCard({ scope, range, className, height = 280 }: EngagementChartProps) {
  // Same key as the summary cards, so the engagement endpoint is fetched once for the page.
  const query = useDashboardQuery(["engagement", scope, range], () => roleDashboardService.engagement(scope, range))

  return (
    <DashboardCard
      className={className}
      contentClassName="flex flex-1 flex-col justify-center"
      title="Lượt xem theo ngày"
      info="Các lần xem lại trong 30 phút được gộp thành một, nên có thể khác lượt xem trên từng công thức."
      query={query}
      skeleton={<BarChartSkeleton height={height} />}
      isEmpty={(data) => data.totals.views === 0}
    >
      {(data) => (
        <DailyAreaChart
          data={data.points}
          dateKey="date"
          series={[{ key: "views", name: "Lượt xem", color: "var(--color-series-1)" }]}
          height={height}
        />
      )}
    </DashboardCard>
  )
}
