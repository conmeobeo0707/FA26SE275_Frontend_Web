import { BarList } from "@/components/dashboard/BarList"
import { DailyAreaChart } from "@/components/dashboard/DailyAreaChart"
import { DashboardCard } from "@/components/dashboard/DashboardCard"
import { BarChartSkeleton, LinesSkeleton } from "@/components/ui/skeleton-patterns"
import { useDashboardQuery } from "@/hooks/useDashboardQuery"
import { formatRate } from "@/lib/dashboardRange"
import { formatNumber } from "@/lib/format"
import { roleDashboardService } from "@/services/roleDashboardService"
import type { CustomerFunnel, CustomerFunnelStep } from "@/types"

const HEIGHT = 280

const STEP_LABEL: Record<CustomerFunnelStep, string> = {
  REGISTERED: "Đăng ký",
  VERIFIED: "Xác minh email",
  ENGAGED: "Đã dùng thử",
  PURCHASED: "Đã mua",
  REPURCHASED: "Mua lại",
}

const registeredOf = (funnel: CustomerFunnel) => funnel.steps.find((step) => step.key === "REGISTERED")?.count ?? 0

export function FunnelCard({ range, className }: { range: { from: string; to: string }; className?: string }) {
  const funnel = useDashboardQuery(["customer-funnel", range], () => roleDashboardService.customerFunnel(range))

  return (
    <DashboardCard
      className={className}
      title="Phễu khách hàng"
      query={funnel}
      skeleton={<LinesSkeleton lines={5} className="h-10 w-full" />}
      isEmpty={(data) => registeredOf(data) === 0}
    >
      {(data) => {
        const registered = registeredOf(data)
        return (
          <BarList
            items={data.steps.map((step) => ({
              key: step.key,
              label: STEP_LABEL[step.key] ?? step.key,
              value: step.count,
              display: formatNumber(step.count),
              hint: step.key === "REGISTERED" ? undefined : `${formatRate((step.count / registered) * 100)} số khách đăng ký`,
            }))}
          />
        )
      }}
    </DashboardCard>
  )
}

export function CustomerActivityCard({ range, className }: { range: { from: string; to: string }; className?: string }) {
  const activity = useDashboardQuery(["customer-activity", range], () => roleDashboardService.customerActivity(range))

  return (
    <DashboardCard
      className={className}
      title="Khách mới và khách hoạt động"
      query={activity}
      skeleton={<BarChartSkeleton height={HEIGHT} />}
      isEmpty={(data) => data.points.every((point) => point.newCustomers === 0 && point.activeCustomers === 0)}
    >
      {(data) => (
        <DailyAreaChart
          data={data.points}
          dateKey="date"
          series={[
            { key: "activeCustomers", name: "Khách hoạt động", color: "var(--color-series-3)" },
            { key: "newCustomers", name: "Khách mới", color: "var(--color-series-1)" },
          ]}
          height={HEIGHT}
        />
      )}
    </DashboardCard>
  )
}
