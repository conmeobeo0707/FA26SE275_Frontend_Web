import { useState } from "react"

import { MoneyInput } from "@/components/common/MoneyInput"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { getApiErrorMessage } from "@/lib/apiError"
import { formatDateTime, formatVND } from "@/lib/format"
import { toCents, type SupplierDebtRow } from "@/lib/supplierDebt"
import { cn } from "@/lib/utils"
import { supplierPaymentService } from "@/services/supplierPaymentService"

interface SupplierPaymentDialogProps {
  /** `null` closes the dialog. Give it a new `key` on every open so the form starts empty. */
  row: SupplierDebtRow | null
  onOpenChange: (open: boolean) => void
  /** Called after the payment is saved; the caller reloads the debts. */
  onPaid: () => Promise<void> | void
}

/**
 * Pays a supplier by entering an amount per open stock-in note; the payment total is their sum
 * (the BE needs `amount` to equal the sum of the allocations). A payment can't be undone.
 */
export function SupplierPaymentDialog({ row, onOpenChange, onPaid }: SupplierPaymentDialogProps) {
  const [allocations, setAllocations] = useState<Record<string, string>>({})
  /** Form-level problem (nothing entered, or the BE refused), shown beside the buttons. */
  const [error, setError] = useState<string | null>(null)
  const [isPaying, setIsPaying] = useState(false)

  const notes = row?.openNotes ?? []
  const totalCents = notes.reduce((sum, note) => sum + (allocations[note.noteId] ? toCents(allocations[note.noteId]) : 0), 0)

  /** Checked while typing, so an amount over the note's debt turns red at once (the BE would reject it). */
  const rowErrors: Record<string, string> = {}
  for (const note of notes) {
    const value = allocations[note.noteId]
    if (!value) continue
    const cents = toCents(value)
    if (cents > toCents(note.debtAmount)) rowErrors[note.noteId] = `Tối đa ${formatVND(note.debtAmount)}`
    else if (cents < 1) rowErrors[note.noteId] = "Phải lớn hơn 0"
  }
  const hasRowErrors = Object.keys(rowErrors).length > 0

  function setAmount(noteId: string, raw: string) {
    setAllocations((current) => ({ ...current, [noteId]: raw }))
    setError(null)
  }

  async function handlePay() {
    if (!row || hasRowErrors) return
    const details = notes
      .filter((note) => allocations[note.noteId])
      .map((note) => ({ stockInNoteId: note.noteId, amount: toCents(allocations[note.noteId]) / 100 }))
    if (details.length === 0) return setError("Nhập số tiền thanh toán cho ít nhất một phiếu nhập.")

    setIsPaying(true)
    setError(null)
    try {
      // The BE requires `amount` to equal the sum of the allocations exactly.
      await supplierPaymentService.create(row.supplier.supplierId, { amount: totalCents / 100, details })
      onOpenChange(false)
      await onPaid()
    } catch (e) {
      setError(
        getApiErrorMessage(e, "Không tạo được phiếu thanh toán.", {
          400: "Dữ liệu thanh toán không hợp lệ (tổng phân bổ phải bằng số tiền, mỗi phiếu nhập chỉ xuất hiện một lần).",
          404: "Không tìm thấy nhà cung cấp hoặc phiếu nhập không thuộc nhà cung cấp này.",
          409: "Một khoản phân bổ lớn hơn dư nợ còn lại. Dữ liệu có thể đã thay đổi — vui lòng tải lại.",
        }),
      )
    } finally {
      setIsPaying(false)
    }
  }

  return (
    <Dialog open={!!row} onOpenChange={(open) => !isPaying && onOpenChange(open)}>
      <DialogContent className="flex max-h-[90vh] flex-col sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Thanh toán công nợ</DialogTitle>
          <DialogDescription>
            {row?.supplier.supplierName} · Còn nợ{" "}
            <strong className="text-destructive">{formatVND(row?.outstanding ?? 0)}</strong>
          </DialogDescription>
        </DialogHeader>

        {/* Own scroll box (not the Table wrapper) so the header and total row can stick. */}
        <div className="min-h-0 flex-1 overflow-auto rounded-md border">
          <table className="w-full caption-bottom text-sm">
            <TableHeader className="sticky top-0 z-10 bg-background">
              <TableRow className="hover:bg-transparent">
                <TableHead>Phiếu nhập</TableHead>
                <TableHead>Ngày nhập</TableHead>
                <TableHead className="text-right">Dư nợ</TableHead>
                <TableHead className="w-64">Thanh toán</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {notes.map((note) => {
                const rowError = rowErrors[note.noteId]
                return (
                  <TableRow key={note.noteId}>
                    <TableCell className="whitespace-nowrap font-semibold">{note.code}</TableCell>
                    <TableCell className="whitespace-nowrap tabular-nums text-muted-foreground">
                      {formatDateTime(note.receiptDate)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right tabular-nums">{formatVND(note.debtAmount)}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <div className="flex-1">
                          <MoneyInput
                            aria-label={`Số tiền trả cho ${note.code}`}
                            aria-describedby={rowError ? `pay-error-${note.noteId}` : undefined}
                            placeholder="0"
                            value={allocations[note.noteId] ?? ""}
                            invalid={!!rowError}
                            onChange={(raw) => setAmount(note.noteId, raw)}
                          />
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setAmount(note.noteId, String(note.debtAmount))}
                        >
                          Hết
                        </Button>
                      </div>
                      {rowError && (
                        <p id={`pay-error-${note.noteId}`} className="mt-1 text-xs text-destructive">
                          {rowError}
                        </p>
                      )}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
            <TableFooter className="sticky bottom-0 z-10 bg-muted">
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={3} className="text-right font-medium">
                  Tổng thanh toán
                </TableCell>
                <TableCell
                  className={cn("pr-14 text-right text-base font-semibold tabular-nums", hasRowErrors && "text-destructive")}
                >
                  {formatVND(totalCents / 100)}
                </TableCell>
              </TableRow>
            </TableFooter>
          </table>
        </div>

        <DialogFooter className="items-center sm:justify-between">
          <p role="alert" className="text-sm text-destructive">
            {hasRowErrors ? "Có số tiền vượt quá dư nợ hoặc không hợp lệ, vui lòng sửa ô màu đỏ." : error}
          </p>
          <div className="flex gap-2">
            <Button variant="outline" disabled={isPaying} onClick={() => onOpenChange(false)}>
              Đóng
            </Button>
            <Button disabled={isPaying || hasRowErrors} onClick={() => void handlePay()}>
              Xác nhận thanh toán
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
