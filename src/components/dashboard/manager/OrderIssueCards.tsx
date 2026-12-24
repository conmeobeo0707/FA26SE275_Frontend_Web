import { Link } from "react-router-dom"

import { BarList } from "@/components/dashboard/BarList"
import { DashboardCard } from "@/components/dashboard/DashboardCard"
import { DASHBOARD_LIST_MIN_HEIGHT, DASHBOARD_LIST_ROWS } from "@/components/dashboard/listProps"
import { DonutChart, DonutChartSkeleton } from "@/components/dashboard/DonutChart"
import { Button } from "@/components/ui/button"
import { LinesSkeleton } from "@/components/ui/skeleton-patterns"
import { ROUTES } from "@/config/routes"
import { useDashboardQuery } from "@/hooks/useDashboardQuery"
import { compareWithPrevious, formatRate } from "@/lib/dashboardRange"
import { formatNumber, formatVND } from "@/lib/format"
import { REPLACEMENT_CAUSE_LABEL, SUPPORT_REASON_LABEL } from "@/lib/supportRequestStatus"
import { roleDashboardService } from "@/services/roleDashboardService"
import { ApiSupportRequestReason, type OrderIssues } from "@/types"

type Range = { from: string; to: string }
type RequestGroup = OrderIssues["requests"][number]

/** Both cards read the same report (same key), so it is fetched once per range. */
const useOrderIssues = (range: Range) =>
  useDashboardQuery(["order-issues", range], () => roleDashboardService.orderIssues(range))

interface OrderOutcomeCardProps {
  range: Range
  previous: Range
  className?: string
}

/**
 * Orders created in the range, split into cancelled, returned and the rest. Cancelled shares the amber of the
 * other "lost" parts on the page; returned uses `--chart-5` (error red), since it also costs the return shipping
 * (rule M4: borrowed token, check the dark theme when changing it).
 */
export function OrderOutcomeCard({ range, previous, className }: OrderOutcomeCardProps) {
  const query = useOrderIssues(range)
  const before = useOrderIssues(previous)

  return (
    <DashboardCard
      className={className}
      contentClassName="flex flex-1 flex-col justify-center"
      title="Đơn hủy và hoàn"
      info="Tính trên đơn tạo trong kỳ. Kỳ gần nhất có thể thấp hơn thực tế vì còn đơn đang giao."
      query={query}
      skeleton={<DonutChartSkeleton />}
      isEmpty={(data) => data.createdOrders === 0}
    >
      {(data) => {
        const trend = compareWithPrevious(data.failureRate, before.data?.failureRate, {
          unit: "points",
          upIsGood: false,
        })
        const meta = [
          data.returned > 0 && `Phí ship đơn hoàn ${formatVND(data.returnedShippingFee)}`,
          trend?.value,
        ].filter(Boolean)
        return (
          <div className="flex flex-col gap-3">
            <DonutChart
              label={`${formatRate(data.failureRate)} đơn hủy và hoàn trên ${formatNumber(data.createdOrders)} đơn`}
              center={formatRate(data.failureRate)}
              centerLabel="hủy và hoàn"
              formatValue={(value) => `${formatNumber(value)} đơn`}
              segments={[
                { key: "cancelled", label: "Hủy", value: data.cancelled, color: "var(--color-series-2)" },
                { key: "returned", label: "Hoàn", value: data.returned, color: "var(--color-chart-5)" },
                {
                  key: "rest",
                  label: "Bình thường",
                  value: Math.max(0, data.createdOrders - data.cancelled - data.returned),
                  color: "var(--color-muted-foreground)",
                },
              ]}
            />
            {meta.length > 0 && <p className="text-xs text-muted-foreground">{meta.join(" · ")}</p>}
          </div>
        )
      }}
    </DashboardCard>
  )
}

function requestLabel({ reason, cause }: RequestGroup): string {
  if (cause) return `${SUPPORT_REASON_LABEL[reason]} · ${REPLACEMENT_CAUSE_LABEL[cause]}`
  // Only missing items get a cause, once the replacement order is created.
  if (reason === ApiSupportRequestReason.MissingItem) return `${SUPPORT_REASON_LABEL[reason]} · Chưa xác định`
  return SUPPORT_REASON_LABEL[reason]
}

function requestHint({ open, medianHours }: RequestGroup): string {
  const status = open > 0 ? `${formatNumber(open)} chưa xong` : "Đã xong hết"
  return medianHours === null ? status : `${status} · Thường xử lý trong ${formatNumber(medianHours)} giờ`
}

/** Support requests created in the range, by reason. */
export function SupportRequestsCard({ range, className }: { range: Range; className?: string }) {
  const query = useOrderIssues(range)

  return (
    <DashboardCard
      className={className}
      title="Yêu cầu hỗ trợ"
      action={
        <Button asChild variant="link" size="sm" className="h-auto p-0">
          <Link to={ROUTES.MANAGER.supportRequests}>Xem yêu cầu</Link>
        </Button>
      }
      reserveClassName={DASHBOARD_LIST_MIN_HEIGHT}
      query={query}
      skeleton={<LinesSkeleton lines={DASHBOARD_LIST_ROWS} className="h-8 w-full" />}
      isEmpty={(data) => data.requests.length === 0}
    >
      {(data) => (
        <BarList
          items={[...data.requests]
            .sort((a, b) => b.count - a.count)
            .slice(0, DASHBOARD_LIST_ROWS)
            .map((request) => ({
              key: `${request.reason}-${request.cause}`,
              label: requestLabel(request),
              value: request.count,
              display: formatNumber(request.count),
              hint: requestHint(request),
            }))}
        />
      )}
    </DashboardCard>
  )
}
