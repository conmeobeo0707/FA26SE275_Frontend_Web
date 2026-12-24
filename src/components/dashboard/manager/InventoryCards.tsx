import { Link } from "react-router-dom"

import { DashboardCard } from "@/components/dashboard/DashboardCard"
import { DASHBOARD_LIST_MIN_HEIGHT, DASHBOARD_LIST_ROWS } from "@/components/dashboard/listProps"
import { DonutChart, DonutChartSkeleton } from "@/components/dashboard/DonutChart"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { TableRowsSkeleton } from "@/components/ui/skeleton-patterns"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ROUTES } from "@/config/routes"
import { useDashboardQuery } from "@/hooks/useDashboardQuery"
import { formatCompactVND } from "@/lib/dashboardRange"
import { formatDate, formatNumber, formatVND } from "@/lib/format"
import { roleDashboardService } from "@/services/roleDashboardService"

const CURRENT_BADGE = <Badge variant="outline">Hiện tại</Badge>
const EMPTY_TEXT = "Chưa có dữ liệu."

/** Same key as the summary cards (low stock KPI), so inventory health is fetched once for the page. */
const useInventoryHealth = () => useDashboardQuery(["inventory-health"], roleDashboardService.inventoryHealth)

/**
 * Stock value at cost, split by expiry. "Còn hạn" is the BE total minus its two expiry totals (lots without an
 * expiry date fall there too). Expired uses `--chart-5`, the error red, on purpose: stock past its date is the one
 * part that needs action (rule M4: borrowed token, check the dark theme when changing it).
 */
export function InventoryValueCard({ className }: { className?: string }) {
  const query = useInventoryHealth()

  return (
    <DashboardCard
      className={className}
      contentClassName="flex flex-1 flex-col justify-center"
      title="Vốn trong kho"
      info="Tính theo giá nhập, gồm cả hàng đã hết hạn nhưng chưa hủy."
      action={CURRENT_BADGE}
      query={query}
      skeleton={<DonutChartSkeleton />}
      isEmpty={(data) => data.stockValue === 0}
      emptyText={EMPTY_TEXT}
    >
      {(data) => (
        <DonutChart
          label={`Vốn trong kho ${formatVND(data.stockValue)}`}
          center={formatCompactVND(data.stockValue)}
          centerLabel="vốn tồn"
          formatValue={formatVND}
          segments={[
            {
              key: "fresh",
              label: "Còn hạn",
              value: Math.max(0, data.stockValue - data.expiringValue - data.expiredValue),
              color: "var(--color-chart-3)",
            },
            { key: "expiring", label: "Sắp hết hạn", value: data.expiringValue, color: "var(--color-series-2)" },
            { key: "expired", label: "Đã hết hạn", value: data.expiredValue, color: "var(--color-chart-5)" },
          ]}
        />
      )}
    </DashboardCard>
  )
}

export function SlowItemsCard({ className }: { className?: string }) {
  const query = useInventoryHealth()

  return (
    <DashboardCard
      className={className}
      title="Hàng bán chậm"
      action={
        <div className="flex items-center gap-3">
          {CURRENT_BADGE}
          <Button asChild variant="link" size="sm" className="h-auto p-0">
            <Link to={ROUTES.MANAGER.inventory}>Xem kho</Link>
          </Button>
        </div>
      }
      reserveClassName={DASHBOARD_LIST_MIN_HEIGHT}
      query={query}
      skeleton={<TableRowsSkeleton columns={["text", "text", "text", "text", "text"]} />}
      isEmpty={(data) => data.slowItems.length === 0}
      emptyText={EMPTY_TEXT}
    >
      {(data) => (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Sản phẩm</TableHead>
              <TableHead className="text-right">Tồn</TableHead>
              <TableHead className="text-right">Vốn tồn</TableHead>
              <TableHead>Hạn gần nhất</TableHead>
              <TableHead>Bán lần cuối</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.slowItems.slice(0, DASHBOARD_LIST_ROWS).map((item) => (
              <TableRow key={item.productId}>
                <TableCell className="max-w-56 truncate font-medium" title={item.name}>
                  {item.name}
                </TableCell>
                <TableCell className="text-right tabular-nums">{formatNumber(item.quantity)}</TableCell>
                <TableCell className="text-right tabular-nums">{formatVND(item.stockValue)}</TableCell>
                <TableCell>{item.nearestExpiry ? formatDate(item.nearestExpiry) : "—"}</TableCell>
                <TableCell>{item.lastSoldAt ? formatDate(item.lastSoldAt) : "Chưa bán lần nào"}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </DashboardCard>
  )
}
