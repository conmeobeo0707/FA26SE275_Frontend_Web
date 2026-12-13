import { Link } from "react-router-dom"

import { DashboardCard } from "@/components/dashboard/DashboardCard"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ListItemCardSkeleton } from "@/components/ui/skeleton-patterns"
import { ROUTES } from "@/config/routes"
import { useDashboardQuery } from "@/hooks/useDashboardQuery"
import { formatDateTime, formatVND } from "@/lib/format"
import { ORDER_STATUS_LABEL, ORDER_STATUS_TONE } from "@/lib/orderStatus"
import { STATUS_TONE_CLASS } from "@/lib/statusStyles"
import { staffOrderService } from "@/services/staffOrderService"

const LIMIT = 5

export function RecentOrdersCard({ className }: { className?: string }) {
  const query = useDashboardQuery(["recent-orders"], () => staffOrderService.list({ page: 0, size: LIMIT }))

  return (
    <DashboardCard
      className={className}
      title="Đơn hàng gần đây"
      action={
        <Button asChild variant="link" size="sm" className="h-auto p-0">
          <Link to={ROUTES.MANAGER.orders}>Xem tất cả</Link>
        </Button>
      }
      query={query}
      skeleton={<ListItemCardSkeleton items={LIMIT} />}
      isEmpty={(page) => page.content.length === 0}
      emptyText="Chưa có đơn hàng."
    >
      {(page) => (
        <div className="flex flex-col gap-3">
          {page.content.map((order) => (
            <div key={order.id} className="flex items-center justify-between gap-3 rounded-lg border p-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{order.code}</p>
                <p className="truncate text-xs text-muted-foreground">{order.receiverName}</p>
                <p className="text-xs text-muted-foreground">{formatDateTime(order.createdAt)}</p>
              </div>
              <div className="flex flex-col items-end gap-1">
                <span className="text-sm font-medium">{formatVND(order.total)}</span>
                <Badge className={STATUS_TONE_CLASS[ORDER_STATUS_TONE[order.status]]}>
                  {ORDER_STATUS_LABEL[order.status]}
                </Badge>
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardCard>
  )
}
