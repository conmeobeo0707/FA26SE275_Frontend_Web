import { DailyAreaChart } from "@/components/dashboard/DailyAreaChart"
import { DashboardCard } from "@/components/dashboard/DashboardCard"
import { BarChartSkeleton } from "@/components/ui/skeleton-patterns"
import { useDashboardQuery } from "@/hooks/useDashboardQuery"
import { roleDashboardService } from "@/services/roleDashboardService"

const HEIGHT = 280

export function OrderFlowCard() {
  // Without a range the BE returns the last 14 days.
  const query = useDashboardQuery(["order-flow"], () => roleDashboardService.orderFlow())

  return (
    <DashboardCard
      title="Đơn vào và đơn được xác nhận"
      description="14 ngày gần nhất. Đơn vào nhiều hơn đơn xác nhận nghĩa là việc đang dồn"
      query={query}
      skeleton={<BarChartSkeleton height={HEIGHT} />}
      isEmpty={(data) => data.points.every((point) => point.incoming === 0 && point.confirmed === 0)}
    >
      {(data) => (
        <DailyAreaChart
          data={data.points}
          dateKey="date"
          series={[
            { key: "incoming", name: "Đơn vào", color: "var(--color-series-1)" },
            { key: "confirmed", name: "Đã xác nhận", color: "var(--color-series-3)" },
          ]}
          height={HEIGHT}
        />
      )}
    </DashboardCard>
  )
}
