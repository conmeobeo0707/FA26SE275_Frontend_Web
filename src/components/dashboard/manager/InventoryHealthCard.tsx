import { Link } from "react-router-dom"

import { DashboardCard } from "@/components/dashboard/DashboardCard"
import { Figure } from "@/components/dashboard/Figure"
import { Button } from "@/components/ui/button"
import { TableRowsSkeleton } from "@/components/ui/skeleton-patterns"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ROUTES } from "@/config/routes"
import { useDashboardQuery } from "@/hooks/useDashboardQuery"
import { formatDate, formatNumber, formatVND } from "@/lib/format"
import { roleDashboardService } from "@/services/roleDashboardService"

export function InventoryHealthCard() {
  // Same key as the summary cards, so it is only fetched once.
  const query = useDashboardQuery(["inventory-health"], roleDashboardService.inventoryHealth)

  return (
    <DashboardCard
      title="Vốn trong kho"
      description="Tại thời điểm này, tính theo giá nhập"
      action={
        <Button asChild variant="link" size="sm" className="h-auto p-0">
          <Link to={ROUTES.MANAGER.inventory}>Xem kho</Link>
        </Button>
      }
      query={query}
      skeleton={<TableRowsSkeleton columns={["text", "text", "text", "text", "text"]} />}
    >
      {(data) => (
        <div className="flex flex-col gap-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <Figure label="Tổng vốn tồn" value={formatVND(data.stockValue)} note="Gồm cả hàng hết hạn chưa hủy" />
            <Figure label="Đã hết hạn" value={formatVND(data.expiredValue)} />
            <Figure label="Sắp hết hạn" value={formatVND(data.expiringValue)} />
          </div>
          <div>
            <h3 className="mb-2 text-sm font-medium">Hàng bán chậm</h3>
            {data.slowItems.length === 0 ? (
              <p className="py-4 text-sm text-muted-foreground">Không có sản phẩm nào bán chậm.</p>
            ) : (
              <div className="max-h-80 overflow-y-auto" tabIndex={0} role="region" aria-label="Danh sách hàng bán chậm">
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
                    {data.slowItems.map((item) => (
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
              </div>
            )}
          </div>
        </div>
      )}
    </DashboardCard>
  )
}
