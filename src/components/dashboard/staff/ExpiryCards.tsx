import { Link } from "react-router-dom"

import { BarList } from "@/components/dashboard/BarList"
import { DashboardCard } from "@/components/dashboard/DashboardCard"
import { DASHBOARD_LIST_MIN_HEIGHT, DASHBOARD_LIST_ROWS } from "@/components/dashboard/listProps"
import { Figure } from "@/components/dashboard/Figure"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { LinesSkeleton, TableRowsSkeleton } from "@/components/ui/skeleton-patterns"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ROUTES } from "@/config/routes"
import { useDashboardQuery } from "@/hooks/useDashboardQuery"
import { formatDate, formatNumber } from "@/lib/format"
import { STATUS_TONE_CLASS } from "@/lib/statusStyles"
import { inventoryService } from "@/services/inventoryService"
import { roleDashboardService } from "@/services/roleDashboardService"

/**
 * Lots in stock grouped by expiry, now. The BE decides the day groups, so labels are built from its numbers.
 * Bars use series-2 because series-1 is "Đơn vào" in the order-flow chart on the same page.
 */
export function ExpirySummaryCard({ className }: { className?: string }) {
  const query = useDashboardQuery(["expiry-summary"], roleDashboardService.expirySummary)

  return (
    <DashboardCard
      className={className}
      contentClassName="flex flex-1 flex-col justify-center"
      title="Lô hàng theo hạn dùng"
      query={query}
      skeleton={<LinesSkeleton lines={5} className="h-8 w-full" />}
    >
      {(data) => (
        <div className="flex flex-col gap-5">
          <div>
            <h3 className="mb-2 text-sm font-medium">Đã hết hạn</h3>
            <div className="grid grid-cols-2 gap-4">
              <Figure label="Chưa có phiếu xuất hủy" value={`${formatNumber(data.expiredWithoutDisposal)} lô`} />
              <Figure label="Đang chờ hủy" value={`${formatNumber(data.expiredPendingDisposal)} lô`} />
            </div>
          </div>
          <div>
            <h3 className="mb-2 text-sm font-medium">Sắp hết hạn</h3>
            <BarList
              color="var(--color-series-2)"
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

/** The lots expiring soonest, in the BE's order (expiryDate ascending). */
async function fetchSoonestLots() {
  return inventoryService.expiringLots(undefined, DASHBOARD_LIST_ROWS)
}

export function SoonestLotsCard({ className }: { className?: string }) {
  const query = useDashboardQuery(["soonest-lots"], fetchSoonestLots)

  return (
    <DashboardCard
      className={className}
      title="Lô gần hết hạn nhất"
      action={
        <Button asChild variant="link" size="sm" className="h-auto p-0">
          <Link to={`${ROUTES.STAFF.batches}?expiry=EXPIRING`}>Xem lô hàng</Link>
        </Button>
      }
      reserveClassName={DASHBOARD_LIST_MIN_HEIGHT}
      query={query}
      skeleton={<TableRowsSkeleton columns={["text", "text", "text", "text"]} rows={DASHBOARD_LIST_ROWS} />}
      isEmpty={(lots) => lots.length === 0}
      emptyText="Chưa có dữ liệu."
    >
      {(lots) => (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Sản phẩm</TableHead>
              <TableHead>Lô</TableHead>
              <TableHead className="text-right">Còn lại</TableHead>
              <TableHead className="text-right">Hạn dùng</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {lots.map((lot) => (
              <TableRow key={lot.lotId}>
                <TableCell className="max-w-64 truncate font-medium" title={lot.productName ?? undefined}>
                  {lot.productName ?? "—"}
                </TableCell>
                <TableCell className="font-mono text-xs">{lot.lotCode}</TableCell>
                <TableCell className="text-right tabular-nums">{formatNumber(lot.currentQuantity)}</TableCell>
                <TableCell className="text-right">
                  <Badge className={STATUS_TONE_CLASS.warning}>{lot.expiryDate ? formatDate(lot.expiryDate) : "—"}</Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </DashboardCard>
  )
}
