import { Link } from "react-router-dom"

import { DashboardCard } from "@/components/dashboard/DashboardCard"
import { Button } from "@/components/ui/button"
import { TableRowsSkeleton } from "@/components/ui/skeleton-patterns"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ROUTES } from "@/config/routes"
import { useDashboardQuery } from "@/hooks/useDashboardQuery"
import { formatNumber } from "@/lib/format"
import { roleDashboardService } from "@/services/roleDashboardService"

const LIMIT = 10

export function RestockCard() {
  const query = useDashboardQuery(["restock-list"], () => roleDashboardService.restockList(LIMIT))

  return (
    <DashboardCard
      title="Hàng cần nhập thêm"
      description={`Tối đa ${LIMIT} sản phẩm, sắp hết trước xếp trên`}
      action={
        <Button asChild variant="link" size="sm" className="h-auto p-0">
          <Link to={ROUTES.STAFF.purchaseReceipts}>Phiếu nhập</Link>
        </Button>
      }
      query={query}
      skeleton={<TableRowsSkeleton columns={["text", "text", "text", "text", "text"]} />}
      isEmpty={(data) => data.items.length === 0}
      emptyText="Chưa có sản phẩm nào cần nhập thêm."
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
                <TableCell className="text-right tabular-nums">{formatNumber(item.minStock)}</TableCell>
                <TableCell className="text-right tabular-nums">{formatNumber(item.dailySales)}</TableCell>
                <TableCell>
                  {item.daysLeft === null ? (
                    <span className="text-muted-foreground">30 ngày qua không bán</span>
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
