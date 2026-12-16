import { useState } from "react"

import { ConfirmationDialog } from "@/components/common/ConfirmationDialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"

/** BE `RejectRequestQuoteRequest.reason`. */
const REASON_MAX = 500

interface RejectQuoteDialogProps {
  open: boolean
  isLoading: boolean
  onOpenChange: (open: boolean) => void
  /** Resolves to an error message to show here, or `null`. */
  onReject: (reason: string) => Promise<string | null>
}

/** Asks for the reason the customer will see. Give it a new `key` on every open so it starts empty. */
export function RejectQuoteDialog({ open, isLoading, onOpenChange, onReject }: RejectQuoteDialogProps) {
  const [reason, setReason] = useState("")
  const [error, setError] = useState<string | null>(null)

  async function confirm() {
    setError(null)
    setError(await onReject(reason.trim()))
  }

  return (
    <ConfirmationDialog
      open={open}
      title="Từ chối yêu cầu"
      description="Khách hàng sẽ nhận được thông báo kèm lý do này, nên viết ngắn gọn và lịch sự."
      confirmLabel="Từ chối"
      destructive
      isLoading={isLoading}
      confirmDisabled={!reason.trim()}
      error={error}
      onOpenChange={onOpenChange}
      onConfirm={confirm}
    >
      <div className="grid gap-2">
        <Label htmlFor="quote-reject-reason">Lý do từ chối *</Label>
        <Textarea
          id="quote-reject-reason"
          maxLength={REASON_MAX}
          placeholder="Ví dụ: Mã BM11 tạm hết hàng trong tháng 12"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
        <p className="text-right text-xs text-muted-foreground">
          {reason.length}/{REASON_MAX}
        </p>
      </div>
    </ConfirmationDialog>
  )
}
