import { useEffect, useState } from "react"
import { CheckCircle2, ClipboardList, Clock, Truck } from "lucide-react"

import { StatCard } from "@/components/common/StatCard"
import { StatCardSkeleton } from "@/components/ui/skeleton-patterns"
import { getApiErrorMessage } from "@/lib/apiError"
import { staffOrderService } from "@/services/staffOrderService"
import type { OrderStatusSummary } from "@/types"

/** Order status summary cards (`/api/v1/staff/orders/summary`), shared by the Manager and Staff order pages. Snapshot, no time filter. */
interface OrderSummaryCardsProps {
  /** Bump after an action that changes the numbers, so the snapshot is reloaded. */
  refreshKey?: number
}

export function OrderSummaryCards({ refreshKey = 0 }: OrderSummaryCardsProps) {
  const [summary, setSummary] = useState<OrderStatusSummary | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    setError(null)
    staffOrderService
      .summary()
      .then((data) => {
        if (!cancelled) setSummary(data)
      })
      .catch((e) => {
        if (!cancelled) setError(getApiErrorMessage(e, "Không tải được thống kê đơn hàng."))
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [refreshKey])

  return (
    <div className="flex flex-col gap-3">
      {error && <p className="text-sm text-destructive">{error}</p>}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {isLoading || !summary ? (
          Array.from({ length: 4 }).map((_, i) => <StatCardSkeleton key={i} />)
        ) : (
          <>
            <StatCard label="Tổng đơn hàng" value={summary.totalOrders} icon={ClipboardList} />
            <StatCard label="Đơn cần duyệt" value={summary.pendingApproval} icon={Clock} />
            <StatCard label="Đang giao" value={summary.shipping} icon={Truck} />
            <StatCard label="Đã hoàn thành" value={summary.completed} icon={CheckCircle2} />
          </>
        )}
      </div>
    </div>
  )
}
