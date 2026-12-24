import { Wallet } from "lucide-react"

import { TableEmptyRow } from "@/components/common/EmptyState"
import { TableErrorRow } from "@/components/common/ErrorState"
import { SortableTableHead, type SortDir } from "@/components/common/SortableTableHead"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { TableRowsSkeleton } from "@/components/ui/skeleton-patterns"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { EXPENSE_STATUS_LABEL, EXPENSE_STATUS_TONE } from "@/lib/expenseVoucher"
import { formatDateTime, formatVND } from "@/lib/format"
import { STATUS_TONE_CLASS } from "@/lib/statusStyles"
import { cn } from "@/lib/utils"
import type { ApiExpenseVoucher } from "@/types"

interface ExpenseVoucherTableProps {
  /** The rows of the page on screen. */
  vouchers: ApiExpenseVoucher[]
  isLoading: boolean
  /** Load error message, if any; shown in the table with a retry button. */
  error: string | null
  onRetry: () => void
  onView: (voucher: ApiExpenseVoucher) => void
  /**
   * Server-side sort, only where the BE takes a `sort` param (the "all time" list). Leave out to
   * show plain headers (the monthly list, which the BE always returns newest first).
   */
  sort?: { field: ExpenseSortField; dir: SortDir; onSort: (field: ExpenseSortField) => void }
}

export type ExpenseSortField = "createdAt" | "amount"

const COLUMN_COUNT = 8

/** Same column order as the receipt table, plus a status column like the voucher table. One line per row; rows in BE order. */
export function ExpenseVoucherTable({ vouchers, isLoading, error, onRetry, onView, sort }: ExpenseVoucherTableProps) {
  return (
    <Card>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mã phiếu</TableHead>
                {sort ? (
                  <SortableTableHead
                    label="Ngày tạo"
                    field="createdAt"
                    sortField={sort.field}
                    sortDir={sort.dir}
                    onSort={sort.onSort}
                  />
                ) : (
                  <TableHead>Ngày tạo</TableHead>
                )}
                <TableHead>Danh mục</TableHead>
                <TableHead>Mô tả</TableHead>
                <TableHead>Người tạo</TableHead>
                {sort ? (
                  <SortableTableHead
                    label="Số tiền"
                    field="amount"
                    sortField={sort.field}
                    sortDir={sort.dir}
                    onSort={sort.onSort}
                    className="text-right"
                  />
                ) : (
                  <TableHead className="text-right">Số tiền</TableHead>
                )}
                <TableHead>Trạng thái</TableHead>
                <TableHead className="text-right">
                  <span className="sr-only">Thao tác</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={COLUMN_COUNT} className="p-0">
                    <TableRowsSkeleton columns={["text", "text", "badge", "text", "text", "text", "badge", "actions"]} rows={4} />
                  </TableCell>
                </TableRow>
              ) : error ? (
                <TableErrorRow colSpan={COLUMN_COUNT} message={error} onRetry={onRetry} />
              ) : vouchers.length === 0 ? (
                <TableEmptyRow colSpan={COLUMN_COUNT} icon={Wallet} title="Chưa có phiếu chi nào trong kỳ" />
              ) : (
                vouchers.map((voucher) => {
                  const isCancelled = voucher.status === "CANCELLED"
                  return (
                    <TableRow key={voucher.id}>
                      <TableCell className="whitespace-nowrap">
                        <button type="button" className="font-semibold hover:underline" onClick={() => onView(voucher)}>
                          {voucher.code}
                        </button>
                      </TableCell>
                      <TableCell className="whitespace-nowrap tabular-nums text-muted-foreground">
                        {formatDateTime(voucher.createdAt)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <Badge variant="outline">{voucher.expenseCategoryName}</Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {/* Width on the inner block: auto-layout tables ignore max-width on <td>. */}
                        <p className="max-w-48 truncate xl:max-w-72" title={voucher.reason ?? undefined}>
                          {voucher.reason || "—"}
                        </p>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">{voucher.createdBy?.fullName ?? "—"}</TableCell>
                      <TableCell
                        className={cn(
                          "whitespace-nowrap text-right font-semibold tabular-nums",
                          isCancelled ? "text-muted-foreground line-through" : "text-destructive",
                        )}
                      >
                        −{formatVND(voucher.amount)}
                      </TableCell>
                      <TableCell>
                        <Badge className={STATUS_TONE_CLASS[EXPENSE_STATUS_TONE[voucher.status]]}>
                          {EXPENSE_STATUS_LABEL[voucher.status]}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm" onClick={() => onView(voucher)}>
                          Xem
                        </Button>
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  )
}
