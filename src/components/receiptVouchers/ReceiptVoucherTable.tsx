import { Receipt } from "lucide-react"

import { TableEmptyRow } from "@/components/common/EmptyState"
import { TableErrorRow } from "@/components/common/ErrorState"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { TableRowsSkeleton } from "@/components/ui/skeleton-patterns"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { formatDateTime, formatVND } from "@/lib/format"
import { isAutoReceipt } from "@/lib/receiptVoucher"
import type { ApiReceiptVoucher } from "@/types"

interface ReceiptVoucherTableProps {
  vouchers: ApiReceiptVoucher[]
  isLoading: boolean
  /** Load error message, if any; shown in the table with a retry button. */
  error: string | null
  onRetry: () => void
  onView: (voucher: ApiReceiptVoucher) => void
}

const COLUMN_COUNT = 7

/** One line per row; the category type and the full note are in the detail sheet. */
export function ReceiptVoucherTable({ vouchers, isLoading, error, onRetry, onView }: ReceiptVoucherTableProps) {
  return (
    <Card>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mã phiếu</TableHead>
                <TableHead>Ngày tạo</TableHead>
                <TableHead>Danh mục</TableHead>
                <TableHead>Ghi chú</TableHead>
                <TableHead>Người tạo</TableHead>
                <TableHead className="text-right">Số tiền</TableHead>
                <TableHead className="text-right">
                  <span className="sr-only">Thao tác</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={COLUMN_COUNT} className="p-0">
                    <TableRowsSkeleton columns={["text", "text", "badge", "text", "text", "text", "actions"]} />
                  </TableCell>
                </TableRow>
              ) : error ? (
                <TableErrorRow colSpan={COLUMN_COUNT} message={error} onRetry={onRetry} />
              ) : vouchers.length === 0 ? (
                <TableEmptyRow colSpan={COLUMN_COUNT} icon={Receipt} title="Chưa có phiếu thu nào" />
              ) : (
                vouchers.map((v) => (
                  <TableRow key={v.id}>
                    <TableCell className="whitespace-nowrap">
                      <button type="button" className="font-semibold hover:underline" onClick={() => onView(v)}>
                        {v.code}
                      </button>
                    </TableCell>
                    <TableCell className="whitespace-nowrap tabular-nums text-muted-foreground">
                      {formatDateTime(v.createdAt)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <Badge variant="outline">{v.receiptCategoryName}</Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {/* Width on the inner block: auto-layout tables ignore max-width on <td>. */}
                      <p className="max-w-48 truncate xl:max-w-72" title={v.note ?? undefined}>
                        {v.note ?? "—"}
                      </p>
                    </TableCell>
                    {/* Plain text for both, like "Hệ thống" elsewhere; the Tự động/Thủ công badge is in the sheet. */}
                    <TableCell className="whitespace-nowrap">
                      {isAutoReceipt(v) ? (
                        <span className="text-muted-foreground">Hệ thống</span>
                      ) : (
                        v.createdBy?.fullName ?? "—"
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right font-semibold tabular-nums text-success">
                      +{formatVND(v.amount)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" onClick={() => onView(v)}>
                        Xem
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  )
}
