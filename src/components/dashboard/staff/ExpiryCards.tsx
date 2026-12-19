import { Link } from "react-router-dom"

import { BarList } from "@/components/dashboard/BarList"
import { DashboardCard } from "@/components/dashboard/DashboardCard"
import { Figure } from "@/components/dashboard/Figure"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { LinesSkeleton, ListItemCardSkeleton } from "@/components/ui/skeleton-patterns"
import { ROUTES } from "@/config/routes"
import { useDashboardQuery } from "@/hooks/useDashboardQuery"
import { formatDate, formatNumber } from "@/lib/format"
import { STATUS_TONE_CLASS } from "@/lib/statusStyles"
import { inventoryService } from "@/services/inventoryService"
import { productApiService } from "@/services/productApiService"
import { roleDashboardService } from "@/services/roleDashboardService"

const LIMIT = 5

/** Lots grouped by how soon they expire. The BE decides the day groups, so labels are built from its numbers. */
export function ExpirySummaryCard() {
  const query = useDashboardQuery(["expiry-summary"], roleDashboardService.expirySummary)

  return (
    <DashboardCard
      title="Lô hàng theo hạn dùng"
      description="Số lô còn hàng tại thời điểm này"
      action={
        <Button asChild variant="link" size="sm" className="h-auto p-0">
          <Link to={ROUTES.STAFF.batches}>Xem lô hàng</Link>
        </Button>
      }
      query={query}
      skeleton={<LinesSkeleton lines={5} className="h-8 w-full" />}
    >
      {(data) => (
        <div className="flex flex-col gap-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Figure
              label="Hết hạn, chưa có phiếu hủy"
              value={`${formatNumber(data.expiredWithoutDisposal)} lô`}
              note={data.expiredWithoutDisposal > 0 ? "Cần tạo phiếu hủy" : undefined}
            />
            <Figure label="Hết hạn, đang chờ hủy" value={`${formatNumber(data.expiredPendingDisposal)} lô`} />
          </div>
          <div>
            <h3 className="mb-2 text-sm font-medium">Sắp hết hạn</h3>
            <BarList
              items={data.upcoming.map((bucket) => ({
                key: String(bucket.fromDay),
                label: `Còn ${bucket.fromDay}–${bucket.toDay} ngày`,
                value: bucket.lotCount,
                display: `${formatNumber(bucket.lotCount)} lô`,
              }))}
            />
          </div>
        </div>
      )}
    </DashboardCard>
  )
}

/**
 * The lots expiring soonest. Lots only carry `productId`, so the names of the few products shown are fetched
 * one by one; a failed lookup just shows no name.
 */
async function fetchSoonestLots() {
  const lots = (await inventoryService.expiringLots())
    .flatMap((lot) => (lot.expiryDate ? [{ ...lot, expiryDate: lot.expiryDate }] : []))
    .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate))
    .slice(0, LIMIT)
  const names = new Map<string, string>()
  await Promise.all(
    [...new Set(lots.map((lot) => lot.productId))].map((id) =>
      productApiService.get(id).then(
        (product) => names.set(id, product.name),
        () => undefined,
      ),
    ),
  )
  return lots.map((lot) => ({ ...lot, productName: names.get(lot.productId) }))
}

export function SoonestLotsCard() {
  const query = useDashboardQuery(["soonest-lots"], fetchSoonestLots)

  return (
    <DashboardCard
      title="Lô gần hết hạn nhất"
      description="Nên bán trước"
      query={query}
      skeleton={<ListItemCardSkeleton items={LIMIT} />}
      isEmpty={(lots) => lots.length === 0}
      emptyText="Không có lô nào sắp hết hạn."
    >
      {(lots) => (
        <ul className="flex flex-col gap-3">
          {lots.map((lot) => (
            <li key={lot.lotId} className="flex items-center justify-between gap-3 rounded-lg border p-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{lot.productName ?? "Sản phẩm"}</p>
                <p className="truncate text-xs text-muted-foreground">
                  Lô <span className="font-mono">{lot.lotCode}</span> · Còn {formatNumber(lot.currentQuantity)}
                </p>
              </div>
              <Badge className={STATUS_TONE_CLASS.warning}>HSD {formatDate(lot.expiryDate)}</Badge>
            </li>
          ))}
        </ul>
      )}
    </DashboardCard>
  )
}
