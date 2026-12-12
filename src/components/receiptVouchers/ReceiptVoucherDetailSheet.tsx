import { Badge } from "@/components/ui/badge"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { formatDateTime, formatVND } from "@/lib/format"
import { RECEIPT_CATEGORY_TYPE_LABEL, receiptCreatorName } from "@/lib/receiptVoucher"
import type { ApiReceiptVoucher } from "@/types"

interface ReceiptVoucherDetailSheetProps {
  /** `null` closes the sheet. */
  voucher: ApiReceiptVoucher | null
  onClose: () => void
}

/** Read-only: receipt vouchers can't be edited or cancelled. */
export function ReceiptVoucherDetailSheet({ voucher, onClose }: ReceiptVoucherDetailSheetProps) {
  return (
    <Sheet open={!!voucher} onOpenChange={(open) => !open && onClose()}>
      <SheetContent>
        {voucher && (
          <>
            <SheetHeader>
              <SheetTitle>{voucher.code}</SheetTitle>
              <SheetDescription>{formatDateTime(voucher.createdAt)}</SheetDescription>
            </SheetHeader>
            <div className="flex flex-col gap-3 px-4 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Danh mục</span>
                <span className="flex items-center gap-2">
                  {voucher.receiptCategoryName}
                  <Badge variant="outline">{RECEIPT_CATEGORY_TYPE_LABEL[voucher.receiptCategoryType]}</Badge>
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Số tiền</span>
                <span className="font-bold text-success">+{formatVND(voucher.amount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Người tạo</span>
                <span>{receiptCreatorName(voucher)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Nguồn</span>
                <span>{voucher.paymentId ? "Từ thanh toán khách hàng" : "Thủ công"}</span>
              </div>
              <p className="text-muted-foreground">{voucher.note ?? "—"}</p>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
