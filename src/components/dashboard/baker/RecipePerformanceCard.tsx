import { Link } from "react-router-dom"

import { DashboardCard } from "@/components/dashboard/DashboardCard"
import { DASHBOARD_LIST_MIN_HEIGHT, DASHBOARD_LIST_ROWS } from "@/components/dashboard/listProps"
import { Button } from "@/components/ui/button"
import { TableRowsSkeleton } from "@/components/ui/skeleton-patterns"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ROUTES } from "@/config/routes"
import { useDashboardQuery } from "@/hooks/useDashboardQuery"
import { formatRate } from "@/lib/dashboardRange"
import { formatNumber } from "@/lib/format"
import { roleDashboardService } from "@/services/roleDashboardService"
import type { RecipeDashboardScope } from "@/types"

interface RecipePerformanceCardProps {
  scope: RecipeDashboardScope
  range: { from: string; to: string }
  className?: string
}

export function RecipePerformanceCard({ scope, range, className }: RecipePerformanceCardProps) {
  const query = useDashboardQuery(["recipe-performance", scope, range], () =>
    roleDashboardService.recipePerformance(scope, { ...range, limit: DASHBOARD_LIST_ROWS }),
  )

  return (
    <DashboardCard
      className={className}
      title="Hiệu quả công thức"
      info={`${DASHBOARD_LIST_ROWS} công thức có nhiều khách xem nhất. Nhiều người xem mà ít người lưu thì nên xem lại nội dung, ảnh. Tỷ lệ lưu chỉ hiện khi có từ 10 khách xem; đánh giá là điểm hiện tại, không theo kỳ.`}
      action={
        <Button asChild variant="link" size="sm" className="h-auto p-0">
          <Link to={ROUTES.BAKERSTAFF.recipes}>Xem tất cả công thức</Link>
        </Button>
      }
      reserveClassName={DASHBOARD_LIST_MIN_HEIGHT}
      query={query}
      skeleton={<TableRowsSkeleton columns={["text", "text", "text", "text", "text"]} />}
      isEmpty={(data) => data.items.length === 0}
    >
      {(data) => (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Công thức</TableHead>
              <TableHead className="text-right">Khách xem</TableHead>
              <TableHead className="text-right">Khách lưu</TableHead>
              <TableHead className="text-right">Tỷ lệ lưu</TableHead>
              <TableHead className="text-right">Đánh giá</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.items.map((item) => (
              <TableRow key={item.recipeId}>
                <TableCell className="max-w-72 truncate font-medium" title={item.title}>
                  <Link to={ROUTES.BAKERSTAFF.recipeDetail(item.recipeId)} className="hover:underline">
                    {item.title}
                  </Link>
                </TableCell>
                <TableCell className="text-right tabular-nums">{formatNumber(item.viewers)}</TableCell>
                <TableCell className="text-right tabular-nums">{formatNumber(item.savers)}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {item.saveRate === null ? (
                    <span className="text-muted-foreground">—</span>
                  ) : (
                    formatRate(item.saveRate)
                  )}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {item.ratingCount === 0 ? (
                    <span className="text-muted-foreground">—</span>
                  ) : (
                    `${formatNumber(item.averageRating)} (${formatNumber(item.ratingCount)})`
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
