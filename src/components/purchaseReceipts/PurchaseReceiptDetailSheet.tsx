import { formatVnDateTime } from "@/lib/vnTime";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatVND } from "@/lib/format";
import { STATUS_TONE_CLASS } from "@/lib/statusStyles";
import { NOTE_STATUS_TONE, STOCK_IN_STATUS_LABEL } from "@/lib/stockNoteStatus";
import type { ApiProduct, ApiStockInDetail } from "@/types";

interface PurchaseReceiptDetailSheetProps {
  /** `null` closes the sheet. */
  detail: ApiStockInDetail | null;
  supplierName: string | undefined;
  productById: Map<string, ApiProduct>;
  onClose: () => void;
  /** The actions below are offered for PENDING receipts only. */
  onEdit: () => void;
  onComplete: () => void;
  onCancel: () => void;
}

export function PurchaseReceiptDetailSheet({
  detail,
  supplierName,
  productById,
  onClose,
  onEdit,
  onComplete,
  onCancel,
}: PurchaseReceiptDetailSheetProps) {
  function productName(productId: string) {
    return productById.get(productId)?.name ?? "Không rõ sản phẩm";
  }
  function unitName(productId: string, unitId: string) {
    return productById.get(productId)?.units.find((unit) => unit.unitId === unitId)?.unitName ?? "—";
  }

  return (
    <Sheet open={!!detail} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="sm:max-w-2xl overflow-y-auto">
        {detail && (
          <>
            <SheetHeader>
              <SheetTitle className="pr-8">{detail.note.code}</SheetTitle>
              <SheetDescription>
                {supplierName ?? "Không rõ nhà cung cấp"}{" "}
                · {formatVnDateTime(detail.note.receiptDate)}
              </SheetDescription>
              <Badge className={`w-fit ${STATUS_TONE_CLASS[NOTE_STATUS_TONE[detail.note.status]]}`}>
                {STOCK_IN_STATUS_LABEL[detail.note.status]}
              </Badge>
            </SheetHeader>
            <div className="px-4">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Sản phẩm</TableHead>
                    <TableHead className="text-right">Số lượng</TableHead>
                    <TableHead>Đơn vị</TableHead>
                    <TableHead className="text-right">Đơn giá</TableHead>
                    <TableHead>Hạn sử dụng</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {detail.items.map((item) => (
                    <TableRow key={item.itemId}>
                      <TableCell>{productName(item.productId)}</TableCell>
                      <TableCell className="text-right">{item.quantity}</TableCell>
                      <TableCell>
                        {unitName(item.productId, item.unitId)}
                      </TableCell>
                      <TableCell className="text-right">{formatVND(item.unitPrice)}</TableCell>
                      <TableCell>{item.expiryDate ?? "—"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <div className="mt-4 grid gap-1 border-t pt-3 text-sm">
                <p>
                  Tổng tiền:{" "}
                  <strong>{formatVND(detail.note.totalAmount)}</strong>
                </p>
                <p>
                  Đã thanh toán: {formatVND(detail.note.paidAmount)} · Còn nợ:{" "}
                  {formatVND(detail.note.debtAmount)}
                </p>
                {detail.note.note && (
                  <p className="text-muted-foreground">
                    Ghi chú: {detail.note.note}
                  </p>
                )}
              </div>
            </div>
            {detail.note.status === "PENDING" && (
              <SheetFooter className="flex-row items-center justify-between gap-2 border-t">
                <Button
                  variant="outline"
                  className="border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
                  onClick={onCancel}
                >
                  Hủy phiếu
                </Button>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    onClick={onEdit}
                  >
                    Sửa phiếu
                  </Button>
                  <Button
                    onClick={onComplete}
                  >
                    Hoàn tất
                  </Button>
                </div>
              </SheetFooter>
            )}
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
