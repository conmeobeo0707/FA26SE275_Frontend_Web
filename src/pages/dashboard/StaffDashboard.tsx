import { useEffect, useState } from "react"
import { Link } from "react-router-dom"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ROUTES } from "@/config/routes"
import { getApiErrorMessage } from "@/lib/apiError"
import { formatDate, formatDateTime, formatNumber } from "@/lib/format"
import { ORDER_STATUS_LABEL, ORDER_STATUS_TONE } from "@/lib/orderStatus"
import { STATUS_TONE_CLASS } from "@/lib/statusStyles"
import { inventoryService } from "@/services/inventoryService"
import { productApiService } from "@/services/productApiService"
import { staffOrderService } from "@/services/staffOrderService"
import type { ApiOrderSummary, ApiStockLot } from "@/types"
import { StaffDashboardSummaryCards } from "./StaffDashboardSummaryCards"
import { LinesSkeleton } from "@/components/ui/skeleton-patterns"

const LIST_SIZE = 5

type Loadable<T> = { data: T; error: string | null; loading: boolean }

function useRecentOrders(): Loadable<ApiOrderSummary[]> {
  const [state, setState] = useState<Loadable<ApiOrderSummary[]>>({ data: [], error: null, loading: true })
  useEffect(() => {
    let cancelled = false
    staffOrderService
      .list({ page: 0, size: LIST_SIZE })
      .then((page) => !cancelled && setState({ data: page.content, error: null, loading: false }))
      .catch((e) => !cancelled && setState({ data: [], error: getApiErrorMessage(e, "Không tải được đơn hàng."), loading: false }))
    return () => {
      cancelled = true
    }
  }, [])
  return state
}

interface ExpiringLotRow extends ApiStockLot {
  productName: string | null
}

/**
 * Lots expiring within the BE default window (30 days), soonest first. Lots carry only `productId`, so the
 * names of the (at most 5) distinct products shown are fetched one by one; a failed lookup just shows no name.
 */
function useExpiringLots(): Loadable<ExpiringLotRow[]> {
  const [state, setState] = useState<Loadable<ExpiringLotRow[]>>({ data: [], error: null, loading: true })
  useEffect(() => {
    let cancelled = false
    async function load() {
      const lots = await inventoryService.expiringLots()
      const shown = lots
        .filter((lot) => lot.expiryDate)
        .sort((a, b) => (a.expiryDate as string).localeCompare(b.expiryDate as string))
        .slice(0, LIST_SIZE)
      const productIds = [...new Set(shown.map((lot) => lot.productId))]
      const names = new Map<string, string>()
      await Promise.all(
        productIds.map((id) =>
          productApiService.get(id).then(
            (product) => names.set(id, product.name),
            () => undefined,
          ),
        ),
      )
      return shown.map((lot) => ({ ...lot, productName: names.get(lot.productId) ?? null }))
    }
    load()
      .then((data) => !cancelled && setState({ data, error: null, loading: false }))
      .catch((e) => !cancelled && setState({ data: [], error: getApiErrorMessage(e, "Không tải được lô sắp hết hạn."), loading: false }))
    return () => {
      cancelled = true
    }
  }, [])
  return state
}

function ListState({ loading, error, empty }: { loading: boolean; error: string | null; empty: string | null }) {
  if (loading) return <LinesSkeleton lines={3} />
  const text = error ?? empty
  return text ? <p className="text-sm text-muted-foreground">{text}</p> : null
}

export function StaffDashboard() {
  const orders = useRecentOrders()
  const lots = useExpiringLots()

  return (
    <div className="flex flex-col gap-6">
      <StaffDashboardSummaryCards />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-base">Đơn hàng gần đây</CardTitle>
            <Button asChild variant="link" size="sm" className="h-auto p-0">
              <Link to={ROUTES.STAFF.orders}>Xem tất cả</Link>
            </Button>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <ListState
              loading={orders.loading}
              error={orders.error}
              empty={orders.data.length === 0 ? "Chưa có đơn hàng." : null}
            />
            {orders.data.map((order) => (
              <div key={order.id} className="flex items-center justify-between gap-3 rounded-lg border p-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{order.code}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {order.receiverName} · {formatDateTime(order.createdAt)}
                  </p>
                </div>
                <Badge className={STATUS_TONE_CLASS[ORDER_STATUS_TONE[order.status]]}>
                  {ORDER_STATUS_LABEL[order.status] ?? order.status}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-base">Lô sắp hết hạn</CardTitle>
            <Button asChild variant="link" size="sm" className="h-auto p-0">
              <Link to={ROUTES.STAFF.batches}>Xem trang Lô hàng</Link>
            </Button>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <ListState
              loading={lots.loading}
              error={lots.error}
              empty={lots.data.length === 0 ? "Không có lô nào sắp hết hạn trong 30 ngày tới." : null}
            />
            {lots.data.map((lot) => (
              <div key={lot.lotId} className="flex items-center justify-between gap-3 rounded-lg border p-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{lot.productName ?? "Sản phẩm"}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    Lô <span className="font-mono">{lot.lotCode}</span> · Còn {formatNumber(lot.currentQuantity)}
                  </p>
                </div>
                <Badge className={STATUS_TONE_CLASS.warning}>HSD {formatDate(lot.expiryDate as string)}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
