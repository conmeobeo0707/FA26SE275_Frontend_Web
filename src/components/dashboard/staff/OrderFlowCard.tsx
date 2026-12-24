import { DailyAreaChart } from "@/components/dashboard/DailyAreaChart"
import { DashboardCard } from "@/components/dashboard/DashboardCard"
import { Badge } from "@/components/ui/badge"
import { BarChartSkeleton } from "@/components/ui/skeleton-patterns"
import { useDashboardQuery } from "@/hooks/useDashboardQuery"
import { roleDashboardService } from "@/services/roleDashboardService"

const HEIGHT = 280

/** Orders that came in vs orders confirmed per day. The only card on the page that covers a period. */
export function OrderFlowCard({ className }: { className?: string }) {
  // Without a range the BE returns the last 14 days.
  const query = useDashboardQuery(["order-flow"], () => roleDashboardService.orderFlow())

  return (
    <DashboardCard
      className={className}
      title="Luồng đơn hàng"
      action={<Badge variant="outline">14 ngày</Badge>}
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
