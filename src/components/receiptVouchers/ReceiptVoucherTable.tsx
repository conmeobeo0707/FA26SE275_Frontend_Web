import { SortableTableHead, type SortDir } from "@/components/common/SortableTableHead"
import { EmptyState } from "@/components/common/EmptyState"
import { Receipt } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { TableRowsSkeleton } from "@/components/ui/skeleton-patterns"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { formatDateTime, formatVND } from "@/lib/format"
import { RECEIPT_CATEGORY_TYPE_LABEL, receiptCreatorName } from "@/lib/receiptVoucher"
import type { ApiReceiptVoucher } from "@/types"

export type ReceiptSortField = "createdAt" | "amount"

interface ReceiptVoucherTableProps {
  vouchers: ApiReceiptVoucher[]
  isLoading: boolean
  sortField: ReceiptSortField | null
  sortDir: SortDir
  onSort: (field: ReceiptSortField) => void
  onView: (voucher: ApiReceiptVoucher) => void
}

export function ReceiptVoucherTable({ vouchers, isLoading, sortField, sortDir, onSort, onView }: ReceiptVoucherTableProps) {
  return (
    <Card>
      <CardContent className="p-0">
        {!isLoading && vouchers.length === 0 ? (
          <EmptyState icon={Receipt} title="Chưa có phiếu thu nào" />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mã phiếu</TableHead>
                <TableHead>Danh mục</TableHead>
                <TableHead>Ghi chú</TableHead>
                <TableHead>Người tạo</TableHead>
                <SortableTableHead label="Ngày tạo" field="createdAt" sortField={sortField} sortDir={sortDir} onSort={onSort} />
                <SortableTableHead
                  label="Số tiền"
                  field="amount"
                  sortField={sortField}
                  sortDir={sortDir}
                  onSort={onSort}
                  className="text-right"
                />
                <TableHead className="text-right"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={7} className="p-0">
                    <TableRowsSkeleton columns={["text", "text", "text", "text", "text", "text", "actions"]} />
                  </TableCell>
                </TableRow>
              ) : vouchers.map((v) => (
                <TableRow key={v.id}>
                  <TableCell className="font-medium">{v.code}</TableCell>
                  <TableCell>
                    {v.receiptCategoryName}{" "}
                    <Badge variant="outline">{RECEIPT_CATEGORY_TYPE_LABEL[v.receiptCategoryType]}</Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{v.note ?? "—"}</TableCell>
                  <TableCell className="text-muted-foreground">{receiptCreatorName(v)}</TableCell>
                  <TableCell className="text-muted-foreground">{formatDateTime(v.createdAt)}</TableCell>
                  <TableCell className="text-right font-medium text-success">+{formatVND(v.amount)}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="sm" onClick={() => onView(v)}>Xem</Button>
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
