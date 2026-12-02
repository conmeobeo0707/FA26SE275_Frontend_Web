import { useEffect, useState } from "react"
import { ClipboardList, FileQuestion, Truck, PackageOpen } from "lucide-react"

import { StatCard } from "@/components/common/StatCard"
import { StatCardSkeleton } from "@/components/ui/skeleton-patterns"
import { formatNumber } from "@/lib/format"
import { requestQuoteService } from "@/services/requestQuoteService"
import { staffOrderService } from "@/services/staffOrderService"
import { stockInService, type StockInStatusSummary } from "@/services/stockInService"
import type { ApiRequestQuoteStaffSummary, OrderStatusSummary } from "@/types"

const UNAVAILABLE = "Không tải được số liệu"

/**
 * STAFF dashboard stat cards. Every number comes from a BE `/summary` endpoint (orders, stock-in,
 * request quotes) — nothing is counted client-side. Each source fails independently: a failed one shows "—".
 */
export function StaffDashboardSummaryCards() {
  const [orders, setOrders] = useState<OrderStatusSummary | null>(null)
  const [stockIn, setStockIn] = useState<StockInStatusSummary | null>(null)
  const [quotes, setQuotes] = useState<ApiRequestQuoteStaffSummary | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    const keep = <T,>(set: (value: T) => void) => (value: T) => {
      if (!cancelled) set(value)
    }
    Promise.allSettled([
      staffOrderService.summary().then(keep(setOrders)),
      stockInService.summary().then(keep(setStockIn)),
      requestQuoteService.summary().then(keep(setQuotes)),
    ]).finally(() => {
      if (!cancelled) setIsLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [])

  if (isLoading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <StatCardSkeleton key={i} />
        ))}
      </div>
    )
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        label="Đơn chờ xác nhận"
        value={orders ? formatNumber(orders.pendingApproval) : "—"}
        icon={ClipboardList}
        description={orders ? "Chờ thanh toán hoặc chờ xác nhận" : UNAVAILABLE}
      />
      <StatCard
        label="Đơn chờ giao / đang giao"
        value={orders ? formatNumber(orders.shipping) : "—"}
        icon={Truck}
        description={orders ? "Sẵn sàng giao hoặc đang vận chuyển" : UNAVAILABLE}
      />
      <StatCard
        label="Phiếu nhập chờ xử lý"
        value={stockIn ? formatNumber(stockIn.pending) : "—"}
        icon={PackageOpen}
        description={stockIn ? "Chưa hoàn tất nhập kho" : UNAVAILABLE}
      />
      <StatCard
        label="Yêu cầu đặt sỉ chờ nhận"
        value={quotes ? formatNumber(quotes.waitingClaim) : "—"}
        icon={FileQuestion}
        description={quotes ? "Chưa có nhân viên nhận" : UNAVAILABLE}
      />
    </div>
  )
}
