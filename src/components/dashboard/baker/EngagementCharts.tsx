import { DailyAreaChart } from "@/components/dashboard/DailyAreaChart"
import { DashboardCard } from "@/components/dashboard/DashboardCard"
import { BarChartSkeleton } from "@/components/ui/skeleton-patterns"
import { useDashboardQuery } from "@/hooks/useDashboardQuery"
import { roleDashboardService } from "@/services/roleDashboardService"
import type { RecipeDashboardScope } from "@/types"

const HEIGHT = 220

interface EngagementChartsProps {
  scope: RecipeDashboardScope
  range: { from: string; to: string }
}

/** Views and bookmarks on separate charts: there are far more views, so one axis would flatten the bookmarks. */
export function EngagementCharts({ scope, range }: EngagementChartsProps) {
  const query = useDashboardQuery(["engagement", scope, range], () => roleDashboardService.engagement(scope, range))

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <DashboardCard
        title="Lượt xem theo ngày"
        description="Gộp các lần xem lại trong 30 phút, nên khác lượt xem trên từng công thức"
        query={query}
        skeleton={<BarChartSkeleton height={HEIGHT} />}
        isEmpty={(data) => data.totals.views === 0}
        emptyText="Chưa có lượt xem nào trong khoảng này."
      >
        {(data) => (
          <DailyAreaChart
            data={data.points}
            dateKey="date"
            series={[{ key: "views", name: "Lượt xem", color: "var(--color-series-1)" }]}
            height={HEIGHT}
          />
        )}
      </DashboardCard>
      <DashboardCard
        title="Lượt lưu theo ngày"
        description="Gồm cả những lần khách đã bỏ lưu sau đó"
        query={query}
        skeleton={<BarChartSkeleton height={HEIGHT} />}
        isEmpty={(data) => data.totals.bookmarks === 0}
        emptyText="Chưa có lượt lưu nào trong khoảng này."
      >
        {(data) => (
          <DailyAreaChart
            data={data.points}
            dateKey="date"
            series={[{ key: "bookmarks", name: "Lượt lưu", color: "var(--color-series-3)" }]}
            height={HEIGHT}
          />
        )}
      </DashboardCard>
    </div>
  )
}
