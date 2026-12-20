import { Link } from "react-router-dom"

import { BarList } from "@/components/dashboard/BarList"
import { DashboardCard } from "@/components/dashboard/DashboardCard"
import { Figure } from "@/components/dashboard/Figure"
import { Button } from "@/components/ui/button"
import { LinesSkeleton } from "@/components/ui/skeleton-patterns"
import { ROUTES } from "@/config/routes"
import { useDashboardQuery } from "@/hooks/useDashboardQuery"
import { compareWithPrevious, formatRate } from "@/lib/dashboardRange"
import { formatNumber, formatVND } from "@/lib/format"
import { REPLACEMENT_CAUSE_LABEL, SUPPORT_REASON_LABEL } from "@/lib/supportRequestStatus"
import { roleDashboardService } from "@/services/roleDashboardService"
import { ApiSupportRequestReason, type OrderIssues } from "@/types"

type RequestGroup = OrderIssues["requests"][number]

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

interface OrderIssuesCardProps {
  range: { from: string; to: string }
  previous: { from: string; to: string }
}

export function OrderIssuesCard({ range, previous }: OrderIssuesCardProps) {
  const query = useDashboardQuery(["order-issues", range], () => roleDashboardService.orderIssues(range))
  const before = useDashboardQuery(["order-issues", previous], () => roleDashboardService.orderIssues(previous))

  return (
    <DashboardCard
      title="Đơn hủy, hoàn và khiếu nại"
      description="Đơn tạo trong kỳ. Kỳ gần nhất có thể thấp vì đơn còn đang giao"
      action={
        <Button asChild variant="link" size="sm" className="h-auto p-0">
          <Link to={ROUTES.MANAGER.supportRequests}>Xem yêu cầu</Link>
        </Button>
      }
      query={query}
      skeleton={<LinesSkeleton lines={5} className="h-8 w-full" />}
      isEmpty={(data) => data.createdOrders === 0 && data.requests.length === 0}
    >
      {(data) => (
        <div className="flex flex-col gap-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <Figure
              label="Tỷ lệ hủy, hoàn"
              value={formatRate(data.failureRate)}
              note={compareWithPrevious(data.failureRate, before.data?.failureRate, { unit: "points" })?.value}
            />
            <Figure
              label="Đơn hủy / đơn hoàn"
              value={`${formatNumber(data.cancelled)} / ${formatNumber(data.returned)}`}
              note={`Trên ${formatNumber(data.createdOrders)} đơn`}
            />
            <Figure
              label="Phí ship đơn hoàn"
              value={formatVND(data.returnedShippingFee)}
              note="Báo cáo tài chính chưa tính"
            />
          </div>
          <div>
            <h3 className="mb-2 text-sm font-medium">Yêu cầu hỗ trợ</h3>
            {data.requests.length === 0 ? (
              <p className="text-sm text-muted-foreground">Không có yêu cầu nào trong khoảng này.</p>
            ) : (
              <BarList
                items={[...data.requests].sort((a, b) => b.count - a.count).map((request) => ({
                  key: `${request.reason}-${request.cause}`,
                  label: requestLabel(request),
                  value: request.count,
                  display: formatNumber(request.count),
                  hint: requestHint(request),
                }))}
              />
            )}
          </div>
        </div>
      )}
    </DashboardCard>
  )
}
