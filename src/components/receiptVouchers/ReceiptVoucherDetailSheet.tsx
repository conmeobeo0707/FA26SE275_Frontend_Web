import { useState, type ReactNode } from "react"
import { Check, Copy } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { copyToClipboard } from "@/lib/clipboard"
import { formatDateTime, formatVND } from "@/lib/format"
import { isAutoReceipt, RECEIPT_CATEGORY_TYPE_LABEL, receiptCreatorName } from "@/lib/receiptVoucher"
import { STATUS_TONE_CLASS } from "@/lib/statusStyles"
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
      <SheetContent className="overflow-y-auto sm:max-w-lg">
        {voucher && (
          <>
            <SheetHeader className="pr-12">
              <div className="flex flex-wrap items-center gap-2">
                <SheetTitle className="text-xl">{voucher.code}</SheetTitle>
                <Badge className={STATUS_TONE_CLASS[isAutoReceipt(voucher) ? "neutral" : "info"]}>
                  {isAutoReceipt(voucher) ? "Tự động" : "Thủ công"}
                </Badge>
              </div>
              <SheetDescription>{voucher.receiptCategoryName}</SheetDescription>
            </SheetHeader>

            <div className="flex flex-col gap-6 px-4 pb-4">
              <div className="rounded-lg border bg-muted/30 p-4">
                <p className="text-xs font-medium text-muted-foreground">Số tiền thu</p>
                <p className="mt-1 text-3xl font-semibold tabular-nums text-success">+{formatVND(voucher.amount)}</p>
              </div>

              <section className="flex flex-col gap-3">
                <h3 className="text-sm font-semibold">Thông tin phiếu</h3>
                <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
                  <Field label="Danh mục">
                    <Badge variant="outline">{voucher.receiptCategoryName}</Badge>
                  </Field>
                  <Field label="Loại danh mục">
                    <Badge variant="outline">{RECEIPT_CATEGORY_TYPE_LABEL[voucher.receiptCategoryType]}</Badge>
                  </Field>
                  <Field label="Ngày tạo">{formatDateTime(voucher.createdAt) || "—"}</Field>
                  <Field label="Người tạo">{receiptCreatorName(voucher)}</Field>
                  <Field label="Nguồn">
                    {isAutoReceipt(voucher) ? "Tự động từ thanh toán của khách" : "Nhân viên tạo thủ công"}
                  </Field>
                </dl>
              </section>

              <section className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold">Ghi chú</h3>
                  {voucher.note && <CopyNoteButton note={voucher.note} />}
                </div>
                <p className="whitespace-pre-wrap break-words rounded-md border bg-muted/30 px-3 py-2 text-sm">
                  {voucher.note ?? "—"}
                </p>
              </section>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-4 border-b border-dashed pb-2 sm:flex-col sm:justify-start sm:gap-0.5 sm:border-0 sm:pb-0">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium sm:text-left">{children}</dd>
    </div>
  )
}

/** The note holds the PayOS transaction or COD order code, which staff copy to look the payment up. */
function CopyNoteButton({ note }: { note: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={async () => {
        await copyToClipboard(note, "ghi chú")
        setCopied(true)
        setTimeout(() => setCopied(false), 1500)
      }}
    >
      {copied ? <Check aria-hidden="true" className="size-3.5" /> : <Copy aria-hidden="true" className="size-3.5" />}
      {copied ? "Đã sao chép" : "Sao chép"}
    </Button>
  )
}
