import { BarList } from "@/components/dashboard/BarList"
import { DashboardCard } from "@/components/dashboard/DashboardCard"
import { LinesSkeleton, TableRowsSkeleton } from "@/components/ui/skeleton-patterns"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useDashboardQuery } from "@/hooks/useDashboardQuery"
import { formatRate } from "@/lib/dashboardRange"
import { formatNumber, formatVND } from "@/lib/format"
import { roleDashboardService } from "@/services/roleDashboardService"

export function DiscountCards({ range }: { range: { from: string; to: string } }) {
  const query = useDashboardQuery(["discounts", range], () => roleDashboardService.discounts(range))

  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <DashboardCard
        title="Voucher đã dùng"
        description="Doanh thu của các đơn có dùng voucher. Khách có thể vẫn mua khi không có voucher"
        query={query}
        skeleton={<TableRowsSkeleton columns={["text", "text", "text", "text"]} />}
        isEmpty={(data) => data.vouchers.length === 0}
        emptyText="Chưa có đơn nào dùng voucher trong khoảng này."
      >
        {(data) => (
          <div className="max-h-80 overflow-y-auto" tabIndex={0} role="region" aria-label="Danh sách voucher đã dùng">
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
                {data.vouchers.map((voucher) => (
                  <TableRow key={voucher.code}>
                    <TableCell className="font-mono font-medium">{voucher.code}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatNumber(voucher.orderCount)}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatVND(voucher.discount)}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatVND(voucher.revenue)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </DashboardCard>

      <DashboardCard
        title="Giảm giá tay theo nhân viên"
        description="Tiền giảm trên các đơn do nhân viên tạo"
        query={query}
        skeleton={<LinesSkeleton lines={5} className="h-8 w-full" />}
        isEmpty={(data) => data.manual.length === 0}
        emptyText="Nhân viên chưa tạo đơn nào trong khoảng này."
      >
        {(data) => (
          <BarList
            items={data.manual.map((staff) => ({
              key: staff.userId,
              label: staff.fullName,
              value: staff.discount,
              display: formatVND(staff.discount),
              hint: [
                `Giảm ${formatNumber(staff.discountedOrders)}/${formatNumber(staff.orderCount)} đơn`,
                staff.discountRate !== null && `${formatRate(staff.discountRate)} tiền hàng`,
              ]
                .filter(Boolean)
                .join(" · "),
            }))}
          />
        )}
      </DashboardCard>
    </div>
  )
}
