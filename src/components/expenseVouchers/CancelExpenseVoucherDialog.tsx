import { useState } from "react"

import { ConfirmationDialog } from "@/components/common/ConfirmationDialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { expenseVoucherService } from "@/services/expenseVoucherService"
import type { ApiExpenseVoucher } from "@/types"

const CANCEL_REASON_MAX = 500

interface CancelExpenseVoucherDialogProps {
  /** `null` closes the dialog. */
  voucher: ApiExpenseVoucher | null
  onClose: () => void
  onCancelled: () => Promise<void>
  /** Errors are shown on the page, above the list. */
  onError: (message: string | null) => void
}

export function CancelExpenseVoucherDialog({ voucher, onClose, onCancelled, onError }: CancelExpenseVoucherDialogProps) {
  const [reason, setReason] = useState("")

  function close() {
    setReason("")
    onClose()
  }

  async function confirm() {
    if (!voucher) return
    onError(null)
    try {
      const cancelReason = reason.trim()
      await expenseVoucherService.cancel(voucher.id, cancelReason ? { cancelReason } : undefined)
      close()
      await onCancelled()
    } catch {
      onError("Không thể hủy phiếu chi. Vui lòng thử lại.")
    }
  }

  return (
    <ConfirmationDialog
      open={!!voucher}
      onOpenChange={(open) => !open && close()}
      title={`Hủy phiếu chi ${voucher?.code ?? ""}?`}
      description="Phiếu chi sẽ chuyển sang trạng thái đã hủy. Lý do hủy là tùy chọn."
      confirmLabel="Xác nhận hủy"
      cancelLabel="Đóng"
      destructive
      onConfirm={() => void confirm()}
    >
      <div className="grid gap-2">
        <Label htmlFor="expense-cancel-reason">Lý do hủy (không bắt buộc)</Label>
        <Textarea
          id="expense-cancel-reason"
          placeholder="Tối đa 500 ký tự"
          maxLength={CANCEL_REASON_MAX}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </div>
      <p className="text-right text-xs text-muted-foreground">
        {reason.length}/{CANCEL_REASON_MAX}
      </p>
    </ConfirmationDialog>
  )
}
