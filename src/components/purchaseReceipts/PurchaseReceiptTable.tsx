import { SortableTableHead, type SortDir } from "@/components/common/SortableTableHead";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { TableRowsSkeleton } from "@/components/ui/skeleton-patterns";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDateTime, formatVND } from "@/lib/format";
import { STATUS_TONE_CLASS } from "@/lib/statusStyles";
import { NOTE_STATUS_TONE, STOCK_IN_STATUS_LABEL } from "@/lib/stockNoteStatus";
import type { ApiStockInNote } from "@/types";

export type ReceiptSortField = "totalAmount" | "paidAmount" | "debtAmount" | "receiptDate";

interface PurchaseReceiptTableProps {
  notes: ApiStockInNote[];
  isLoading: boolean;
  supplierNames: Map<string, string>;
  sortField: ReceiptSortField | null;
  sortDir: SortDir;
  onSort: (field: ReceiptSortField) => void;
  onView: (note: ApiStockInNote) => void;
}

/** One page of purchase receipts; sorting is done by the BE. */
export function PurchaseReceiptTable({ notes, isLoading, supplierNames, sortField, sortDir, onSort, onView }: PurchaseReceiptTableProps) {
  return (
    <Card>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Mã phiếu</TableHead>
              <TableHead>Nhà cung cấp</TableHead>
              <SortableTableHead
                label="Tổng tiền"
                field="totalAmount"
                sortField={sortField}
                sortDir={sortDir}
                onSort={onSort}
                className="text-right"
              />
              <SortableTableHead
                label="Đã trả"
                field="paidAmount"
                sortField={sortField}
                sortDir={sortDir}
                onSort={onSort}
                className="text-right"
              />
              <SortableTableHead
                label="Còn nợ"
                field="debtAmount"
                sortField={sortField}
                sortDir={sortDir}
                onSort={onSort}
                className="text-right"
              />
              <TableHead>Trạng thái</TableHead>
              <SortableTableHead
                label="Ngày nhập"
                field="receiptDate"
                sortField={sortField}
                sortDir={sortDir}
                onSort={onSort}
              />
              <TableHead className="text-right"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={8} className="p-0">
                  <TableRowsSkeleton columns={["text", "text", "text", "text", "text", "badge", "text", "actions"]} />
                </TableCell>
              </TableRow>
            ) : notes.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={8}
                  className="py-12 text-center text-muted-foreground"
                >
                  Chưa có phiếu nhập
                </TableCell>
              </TableRow>
            ) : (
              notes.map((stockInNote) => (
                <TableRow key={stockInNote.noteId}>
                  <TableCell className="font-medium">
                    {stockInNote.code}
                  </TableCell>
                  <TableCell>
                    {supplierNames.get(stockInNote.supplierId) ?? "Không rõ nhà cung cấp"}
                  </TableCell>
                  <TableCell className="text-right">
                    {formatVND(stockInNote.totalAmount)}
                  </TableCell>
                  <TableCell className="text-right">{formatVND(stockInNote.paidAmount)}</TableCell>
                  <TableCell className="text-right">{formatVND(stockInNote.debtAmount)}</TableCell>
                  <TableCell>
                    <Badge className={STATUS_TONE_CLASS[NOTE_STATUS_TONE[stockInNote.status]]}>
                      {STOCK_IN_STATUS_LABEL[stockInNote.status]}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {formatDateTime(stockInNote.receiptDate)}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onView(stockInNote)}
                    >
                      Xem
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
