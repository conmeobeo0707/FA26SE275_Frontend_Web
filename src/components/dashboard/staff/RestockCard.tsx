import { Link } from "react-router-dom"

import { DashboardCard } from "@/components/dashboard/DashboardCard"
import { DASHBOARD_LIST_MIN_HEIGHT, DASHBOARD_LIST_ROWS } from "@/components/dashboard/listProps"
import { Button } from "@/components/ui/button"
import { TableRowsSkeleton } from "@/components/ui/skeleton-patterns"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ROUTES } from "@/config/routes"
import { useDashboardQuery } from "@/hooks/useDashboardQuery"
import { formatNumber } from "@/lib/format"
import { roleDashboardService } from "@/services/roleDashboardService"

/** Products to restock, soonest to run out first. Daily sales are averaged over the last 30 days by the BE. */
export function RestockCard({ className }: { className?: string }) {
  const query = useDashboardQuery(["restock-list"], () => roleDashboardService.restockList(DASHBOARD_LIST_ROWS))

  return (
    <DashboardCard
      className={className}
      title="Hàng cần nhập thêm"
      info="Bán mỗi ngày tính trung bình 30 ngày gần nhất."
      action={
        <Button asChild variant="link" size="sm" className="h-auto p-0">
          <Link to={ROUTES.STAFF.purchaseReceipts}>Phiếu nhập</Link>
        </Button>
      }
      reserveClassName={DASHBOARD_LIST_MIN_HEIGHT}
      query={query}
      skeleton={<TableRowsSkeleton columns={["text", "text", "text", "text", "text"]} />}
      isEmpty={(data) => data.items.length === 0}
      emptyText="Chưa có dữ liệu."
    >
      {(data) => (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Sản phẩm</TableHead>
              <TableHead className="text-right">Còn lại</TableHead>
              <TableHead className="text-right">Tối thiểu</TableHead>
              <TableHead className="text-right">Bán mỗi ngày</TableHead>
              <TableHead>Đủ bán trong</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.items.map((item) => (
              <TableRow key={item.productId}>
                <TableCell className="max-w-64 truncate font-medium" title={item.name}>
                  {item.name}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatNumber(item.stock)} {item.unitName}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatNumber(item.minStock)} {item.unitName}
                </TableCell>
                <TableCell className="text-right tabular-nums">{formatNumber(item.dailySales)}</TableCell>
                <TableCell>
                  {item.daysLeft === null ? (
                    <span className="text-muted-foreground">Không bán</span>
                  ) : (
                    `${formatNumber(item.daysLeft)} ngày`
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </DashboardCard>
  )
}
