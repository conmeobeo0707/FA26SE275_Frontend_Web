import { Link } from "react-router-dom"

import { DashboardCard } from "@/components/dashboard/DashboardCard"
import { Button } from "@/components/ui/button"
import { ListItemCardSkeleton } from "@/components/ui/skeleton-patterns"
import { ROUTES } from "@/config/routes"
import { useDashboardQuery } from "@/hooks/useDashboardQuery"
import { formatDateTime, formatVND } from "@/lib/format"
import { staffOrderService } from "@/services/staffOrderService"
import type { ApiOrderSummary } from "@/types"

const LIMIT = 5
const PENDING_ORDERS = `${ROUTES.STAFF.orders}?status=PENDING`

/**
 * The order list is always newest first and takes no `sort`, so the oldest orders are at its end. The last
 * page can be short, then it is topped up from the page before.
 */
async function fetchOldestPending(): Promise<ApiOrderSummary[]> {
  const fetchPage = (page: number) => staffOrderService.list({ status: "PENDING", page, size: LIMIT })
  const first = await fetchPage(0)
  const lastIndex = first.totalPages - 1
  if (lastIndex <= 0) return [...first.content].reverse()
  const last = await fetchPage(lastIndex)
  if (last.content.length >= LIMIT) return [...last.content].reverse()
  const before = lastIndex === 1 ? first : await fetchPage(lastIndex - 1)
  return [...before.content, ...last.content].slice(-LIMIT).reverse()
}

export function OldestOrdersCard() {
  const query = useDashboardQuery(["oldest-pending-orders"], fetchOldestPending)

  return (
    <DashboardCard
      title="Đơn chờ xác nhận lâu nhất"
      description="Đơn đặt sớm nhất ở trên cùng"
      action={
        <Button asChild variant="link" size="sm" className="h-auto p-0">
          <Link to={PENDING_ORDERS}>Xem tất cả</Link>
        </Button>
      }
      query={query}
      skeleton={<ListItemCardSkeleton items={LIMIT} />}
      isEmpty={(orders) => orders.length === 0}
      emptyText="Không có đơn nào đang chờ xác nhận."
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
