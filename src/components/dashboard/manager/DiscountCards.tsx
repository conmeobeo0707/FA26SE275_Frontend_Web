import { Link } from "react-router-dom"

import { DashboardCard } from "@/components/dashboard/DashboardCard"
import { DASHBOARD_LIST_MIN_HEIGHT, DASHBOARD_LIST_ROWS } from "@/components/dashboard/listProps"
import { Button } from "@/components/ui/button"
import { TableRowsSkeleton } from "@/components/ui/skeleton-patterns"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ROUTES } from "@/config/routes"
import { useDashboardQuery } from "@/hooks/useDashboardQuery"
import { formatNumber, formatVND } from "@/lib/format"
import { roleDashboardService } from "@/services/roleDashboardService"

type Range = { from: string; to: string }

interface DiscountCardProps {
  range: Range
  className?: string
}

export function VoucherCard({ range, className }: DiscountCardProps) {
  const query = useDashboardQuery(["discounts", range], () => roleDashboardService.discounts(range))

  return (
    <DashboardCard
      className={className}
      title="Voucher đã dùng"
      info="Doanh thu là của các đơn có dùng voucher. Khách có thể vẫn mua khi không có voucher."
      action={
        <Button asChild variant="link" size="sm" className="h-auto p-0">
          <Link to={ROUTES.MANAGER.vouchers}>Xem voucher</Link>
        </Button>
      }
      reserveClassName={DASHBOARD_LIST_MIN_HEIGHT}
      query={query}
      skeleton={<TableRowsSkeleton columns={["text", "text", "text", "text"]} />}
      isEmpty={(data) => data.vouchers.length === 0}
    >
      {(data) => (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Mã</TableHead>
              <TableHead className="text-right">Số đơn</TableHead>
              <TableHead className="text-right">Tiền giảm</TableHead>
              <TableHead className="text-right">Doanh thu</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.vouchers.slice(0, DASHBOARD_LIST_ROWS).map((voucher) => (
              <TableRow key={voucher.code}>
                <TableCell className="font-mono font-medium">{voucher.code}</TableCell>
                <TableCell className="text-right tabular-nums">{formatNumber(voucher.orderCount)}</TableCell>
                <TableCell className="text-right tabular-nums">{formatVND(voucher.discount)}</TableCell>
                <TableCell className="text-right tabular-nums">{formatVND(voucher.revenue)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </DashboardCard>
  )
}
