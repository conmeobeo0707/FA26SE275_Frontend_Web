import { Link } from "react-router-dom"

import { DashboardCard } from "@/components/dashboard/DashboardCard"
import { DASHBOARD_LIST_MIN_HEIGHT, DASHBOARD_LIST_ROWS } from "@/components/dashboard/listProps"
import { Button } from "@/components/ui/button"
import { ListItemCardSkeleton } from "@/components/ui/skeleton-patterns"
import { ROUTES } from "@/config/routes"
import { useDashboardQuery } from "@/hooks/useDashboardQuery"
import { formatDateTime, formatVND } from "@/lib/format"
import { staffOrderService } from "@/services/staffOrderService"
import type { ApiOrderSummary } from "@/types"

const PENDING_ORDERS = `${ROUTES.STAFF.orders}?status=PENDING`

async function fetchOldestPending(): Promise<ApiOrderSummary[]> {
  const page = await staffOrderService.list({
    status: "PENDING",
    page: 0,
    size: DASHBOARD_LIST_ROWS,
    sort: "createdAt,asc",
  })
  return page.content
}

export function OldestOrdersCard({ className }: { className?: string }) {
  const query = useDashboardQuery(["oldest-pending-orders"], fetchOldestPending)

  return (
    <DashboardCard
      className={className}
      title="Đơn chờ xác nhận lâu nhất"
      action={
        <Button asChild variant="link" size="sm" className="h-auto p-0">
          <Link to={PENDING_ORDERS}>Xem tất cả</Link>
        </Button>
      }
      reserveClassName={DASHBOARD_LIST_MIN_HEIGHT}
      query={query}
      skeleton={<ListItemCardSkeleton items={DASHBOARD_LIST_ROWS} />}
      isEmpty={(orders) => orders.length === 0}
      emptyText="Chưa có dữ liệu."
    >
      {(orders) => (
        <ul className="flex flex-col gap-3">
          {orders.map((order) => (
            <li key={order.id}>
              <Link
                to={`${PENDING_ORDERS}&order=${order.id}`}
                className="flex items-center justify-between gap-3 rounded-lg border p-3 transition-colors hover:bg-muted"
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">{order.code}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {order.receiverName} · {formatDateTime(order.createdAt)}
                  </span>
                </span>
                <span className="shrink-0 text-sm font-medium tabular-nums">{formatVND(order.total)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </DashboardCard>
  )
}
