import { AlertTriangle, Package, ShoppingCart, TrendingUp } from "lucide-react"
import { Link } from "react-router-dom"

import { ErrorState } from "@/components/common/ErrorState"
import { StatCard } from "@/components/common/StatCard"
import { StatCardSkeleton } from "@/components/ui/skeleton-patterns"
import { ROUTES } from "@/config/routes"
import { useDashboardQuery } from "@/hooks/useDashboardQuery"
import { compareWithPrevious } from "@/lib/dashboardRange"
import { formatNumber, formatVND } from "@/lib/format"
import { roleDashboardService } from "@/services/roleDashboardService"
import { staffOrderService } from "@/services/staffOrderService"

const UNAVAILABLE = "Không tải được số liệu"

interface ManagerDashboardSummaryCardsProps {
  range: { from: string; to: string }
  previous: { from: string; to: string }
}

/** MANAGER stat cards. Every number comes from the BE; a failed source shows "—" on its own card only. */
export function ManagerDashboardSummaryCards({ range, previous }: ManagerDashboardSummaryCardsProps) {
  const revenue = useDashboardQuery(["revenue", range], () => staffOrderService.revenueReport({ type: "DAY", ...range }))
  const before = useDashboardQuery(["revenue", previous], () =>
    staffOrderService.revenueReport({ type: "DAY", ...previous }),
  )
  const pending = useDashboardQuery(["pending-orders"], () =>
    staffOrderService.list({ status: "PENDING", page: 0, size: 1 }),
  )
  const inventory = useDashboardQuery(["inventory-health"], roleDashboardService.inventoryHealth)

  const anyError = revenue.isError || pending.isError || inventory.isError
  const isRetrying = revenue.isFetching || pending.isFetching || inventory.isFetching
  const retryAll = () => {
    void revenue.refetch()
    void before.refetch()
    void pending.refetch()
    void inventory.refetch()
  }

  return (
    <div className="space-y-3">
      {anyError && (
        <ErrorState
          inline
          message="Một số số liệu tổng quan chưa tải được."
          onRetry={retryAll}
          isRetrying={isRetrying}
        />
      )}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {revenue.isPending ? (
        <>
          <StatCardSkeleton />
          <StatCardSkeleton />
        </>
      ) : (
        <>
          <StatCard
            label="Doanh thu"
            value={revenue.data ? formatVND(revenue.data.totalRevenue) : "—"}
            icon={TrendingUp}
            description={revenue.data ? undefined : UNAVAILABLE}
            trend={compareWithPrevious(revenue.data?.totalRevenue, before.data?.totalRevenue)}
          />
          <StatCard
            label="Đơn đã giao"
            value={revenue.data ? formatNumber(revenue.data.totalOrders) : "—"}
            icon={ShoppingCart}
            description={revenue.data ? undefined : UNAVAILABLE}
            trend={compareWithPrevious(revenue.data?.totalOrders, before.data?.totalOrders)}
          />
        </>
      )}
      {pending.isPending ? (
        <StatCardSkeleton />
      ) : (
        <Link to={`${ROUTES.MANAGER.orders}?status=PENDING`} className="rounded-xl">
          <StatCard
            label="Đơn chờ xác nhận"
            value={pending.data ? formatNumber(pending.data.totalElements) : "—"}
            icon={Package}
            description={pending.data ? "Hiện tại" : UNAVAILABLE}
          />
        </Link>
      )}
      {inventory.isPending ? (
        <StatCardSkeleton />
      ) : (
        <Link to={`${ROUTES.MANAGER.inventory}?tab=overview`} className="rounded-xl">
          <StatCard
            label="Sắp hết hàng"
            value={inventory.data ? formatNumber(inventory.data.lowStockCount) : "—"}
            icon={AlertTriangle}
            description={inventory.data ? "Hiện tại" : UNAVAILABLE}
          />
        </Link>
      )}
      </div>
    </div>
  )
}
