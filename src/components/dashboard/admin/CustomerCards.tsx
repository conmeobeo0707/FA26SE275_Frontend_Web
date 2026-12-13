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

export function CustomerCards({ range }: { range: { from: string; to: string } }) {
  const funnel = useDashboardQuery(["customer-funnel", range], () => roleDashboardService.customerFunnel(range))
  // Same key as the insight cards, so it is only fetched once.
  const activity = useDashboardQuery(["customer-activity", range], () => roleDashboardService.customerActivity(range))

  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <DashboardCard
        title="Từ đăng ký đến mua lại"
        description="Khách đăng ký trong kỳ đã đi tới bước nào"
        query={funnel}
        skeleton={<LinesSkeleton lines={5} className="h-10 w-full" />}
        isEmpty={(data) => registeredOf(data) === 0}
        emptyText="Chưa có khách nào đăng ký trong khoảng này."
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

      <DashboardCard
        title="Khách mới và khách hoạt động"
        description="Hoạt động là có đăng nhập, mở lại ứng dụng hoặc dùng AI. Một khách có thể hoạt động nhiều ngày"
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
    </div>
  )
}
