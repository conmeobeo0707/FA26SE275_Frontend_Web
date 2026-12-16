import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { EXPENSE_STATUS_LABEL, EXPENSE_STATUS_TONE } from "@/lib/expenseVoucher"
import { formatDateTime, formatVND } from "@/lib/format"
import { STATUS_TONE_CLASS } from "@/lib/statusStyles"
import type { ApiExpenseVoucher } from "@/types"

interface ExpenseVoucherDetailSheetProps {
  /** `null` closes the sheet. */
  voucher: ApiExpenseVoucher | null
  canEdit: boolean
  onClose: () => void
  /** Both actions are offered for ACTIVE vouchers only. */
  onEdit: (voucher: ApiExpenseVoucher) => void
  onCancel: (voucher: ApiExpenseVoucher) => void
}

export function ExpenseVoucherDetailSheet({ voucher, canEdit, onClose, onEdit, onCancel }: ExpenseVoucherDetailSheetProps) {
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
              <div className="flex justify-between"><span className="text-muted-foreground">Danh mục</span><Badge variant="outline">{voucher.expenseCategoryName}</Badge></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Số tiền</span><span className="font-bold">{formatVND(voucher.amount)}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Trạng thái</span><Badge className={STATUS_TONE_CLASS[EXPENSE_STATUS_TONE[voucher.status]]}>{EXPENSE_STATUS_LABEL[voucher.status]}</Badge></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Người tạo</span><span>{voucher.createdBy.fullName ?? "—"}</span></div>
              <p className="text-muted-foreground">{voucher.reason}</p>
            </div>
            {voucher.status === "ACTIVE" && (
              <SheetFooter className="flex-row flex-wrap justify-end gap-2">
                {canEdit && <Button variant="outline" size="sm" onClick={() => onEdit(voucher)}>Sửa</Button>}
                <Button variant="destructive" size="sm" onClick={() => onCancel(voucher)}>Hủy</Button>
              </SheetFooter>
            )}
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
