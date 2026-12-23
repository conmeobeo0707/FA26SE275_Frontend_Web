
import { DashboardCard } from "@/components/dashboard/DashboardCard"
import { Badge } from "@/components/ui/badge"
import { TableRowsSkeleton } from "@/components/ui/skeleton-patterns"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useDashboardQuery } from "@/hooks/useDashboardQuery"
import { formatNumber, formatVND } from "@/lib/format"
import { roleDashboardService } from "@/services/roleDashboardService"
import { ProductThumbnail } from "@/components/common/ProductThumbnail"

const LIMIT = 10

interface TopProductsCardProps {
  range: { from: string; to: string }
  className?: string
}

export function TopProductsCard({ range, className }: TopProductsCardProps) {
  const query = useDashboardQuery(["top-products", range], () =>
    roleDashboardService.topProducts({ ...range, limit: LIMIT }),
  )

  return (
    <DashboardCard
      className={className}
      title="Sản phẩm bán chạy"
      description="Xếp theo doanh thu trước giảm giá, nên tổng có thể lớn hơn doanh thu ở trên"
      query={query}
      skeleton={<TableRowsSkeleton columns={["avatar", "text", "badge", "text", "text"]} />}
      isEmpty={(data) => data.items.length === 0}
      emptyText="Chưa bán sản phẩm nào trong khoảng này."
    >
      {(data) => (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-8 text-center">#</TableHead>
              <TableHead>Sản phẩm</TableHead>
              <TableHead>Danh mục</TableHead>
              <TableHead className="text-right">Đã bán</TableHead>
              <TableHead className="text-right">Doanh thu</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.items.map((item, index) => (
              <TableRow key={item.productId}>
                <TableCell className="text-center text-muted-foreground">{index + 1}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <ProductThumbnail src={item.imageUrl} alt="" className="size-8 rounded" />
                    <span className="max-w-56 truncate font-medium" title={item.name}>
                      {item.name}
                    </span>
                  </div>
                </TableCell>
                <TableCell>{item.categoryName ? <Badge variant="outline">{item.categoryName}</Badge> : "—"}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatNumber(item.baseQuantity)} {item.baseUnitName}
                </TableCell>
                <TableCell className="text-right tabular-nums">{formatVND(item.revenue)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </DashboardCard>
  )
}
