import { SortableTableHead, type SortDir } from "@/components/common/SortableTableHead"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { TableRowsSkeleton } from "@/components/ui/skeleton-patterns"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { EXPENSE_STATUS_LABEL, EXPENSE_STATUS_TONE } from "@/lib/expenseVoucher"
import { formatDateTime, formatVND } from "@/lib/format"
import { STATUS_TONE_CLASS } from "@/lib/statusStyles"
import type { ApiExpenseVoucher } from "@/types"

export type ExpenseSortField = "amount" | "createdAt"

interface ExpenseVoucherTableProps {
  /** The rows of the page on screen. */
  vouchers: ApiExpenseVoucher[]
  isLoading: boolean
  sortField: ExpenseSortField | null
  sortDir: SortDir
  onSort: (field: ExpenseSortField) => void
  onView: (voucher: ApiExpenseVoucher) => void
}

export function ExpenseVoucherTable({ vouchers, isLoading, sortField, sortDir, onSort, onView }: ExpenseVoucherTableProps) {
  return (
    <Card>
      <CardContent className="p-0">
        {!isLoading && vouchers.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-16 text-center">
            <p className="text-sm text-muted-foreground">Chưa có phiếu chi nào trong kỳ</p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mã PC</TableHead>
                <TableHead>Danh mục</TableHead>
                <SortableTableHead label="Số tiền" field="amount" sortField={sortField} sortDir={sortDir} onSort={onSort} className="text-right" />
                <TableHead>Mô tả</TableHead>
                <TableHead>TT</TableHead>
                <TableHead>Người tạo</TableHead>
                <SortableTableHead label="Ngày" field="createdAt" sortField={sortField} sortDir={sortDir} onSort={onSort} />
                <TableHead className="text-right"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={8} className="p-0">
                    <TableRowsSkeleton columns={["text", "badge", "text", "text", "badge", "text", "text", "actions"]} rows={4} />
                  </TableCell>
                </TableRow>
              ) : vouchers.map((voucher) => (
                  <TableRow key={voucher.id}>
                    <TableCell className="font-medium">{voucher.code}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{voucher.expenseCategoryName}</Badge>
                    </TableCell>
                    <TableCell className="text-right font-bold">{formatVND(voucher.amount)}</TableCell>
                    <TableCell className="max-w-48 truncate text-muted-foreground">{voucher.reason}</TableCell>
                    <TableCell>
                      <Badge className={STATUS_TONE_CLASS[EXPENSE_STATUS_TONE[voucher.status]]}>{EXPENSE_STATUS_LABEL[voucher.status]}</Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{voucher.createdBy.fullName ?? "—"}</TableCell>
                    <TableCell className="text-muted-foreground">{formatDateTime(voucher.createdAt)}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" onClick={() => onView(voucher)}>Xem</Button>
                    </TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  )
}
