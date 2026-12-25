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

/** Same key as the summary cards, so the engagement endpoint is fetched once for the page. */
function useEngagement(scope: RecipeDashboardScope, range: { from: string; to: string }) {
  return useDashboardQuery(["engagement", scope, range], () => roleDashboardService.engagement(scope, range))
}

/** Views and bookmarks stay on separate charts: there are far more views, so one axis would flatten the bookmarks. */
export function ViewsChartCard({ scope, range, className, height = 280 }: EngagementChartProps) {
  const query = useEngagement(scope, range)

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

export function BookmarksChartCard({ scope, range, className, height = 240 }: EngagementChartProps) {
  const query = useEngagement(scope, range)

  return (
    <DashboardCard
      className={className}
      contentClassName="flex flex-1 flex-col justify-center"
      title="Lượt lưu theo ngày"
      info="Gồm cả những lần khách đã bỏ lưu sau đó."
      query={query}
      skeleton={<BarChartSkeleton height={height} />}
      isEmpty={(data) => data.totals.bookmarks === 0}
    >
      {(data) => (
        <DailyAreaChart
          data={data.points}
          dateKey="date"
          series={[{ key: "bookmarks", name: "Lượt lưu", color: "var(--color-series-3)" }]}
          height={height}
        />
      )}
    </DashboardCard>
  )
}
