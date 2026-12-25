import type { ReactNode } from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { EXPENSE_CATEGORY_TYPE_LABEL, EXPENSE_STATUS_LABEL, EXPENSE_STATUS_TONE } from "@/lib/expenseVoucher"
import { formatDateTime, formatVND } from "@/lib/format"
import { STATUS_TONE_CLASS } from "@/lib/statusStyles"
import { cn } from "@/lib/utils"
import type { ApiExpenseVoucher, ExpenseCategoryType } from "@/types"

interface ExpenseVoucherDetailSheetProps {
  /** `null` closes the sheet. */
  voucher: ApiExpenseVoucher | null
  /** Not in `ExpenseVoucherResponse`: looked up from the loaded categories; undefined if it's gone. */
  categoryType: ExpenseCategoryType | undefined
  canEdit: boolean
  onClose: () => void
  /** Both actions are offered for ACTIVE vouchers only. */
  onEdit: (voucher: ApiExpenseVoucher) => void
  onCancel: (voucher: ApiExpenseVoucher) => void
}

export function ExpenseVoucherDetailSheet({ voucher, categoryType, canEdit, onClose, onEdit, onCancel }: ExpenseVoucherDetailSheetProps) {
  const isCancelled = voucher?.status === "CANCELLED"

  return (
    <Sheet open={!!voucher} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="overflow-y-auto sm:max-w-lg">
        {voucher && (
          <>
            <SheetHeader className="pr-12">
              <div className="flex flex-wrap items-center gap-2">
                <SheetTitle className="text-xl">{voucher.code}</SheetTitle>
                <Badge className={STATUS_TONE_CLASS[EXPENSE_STATUS_TONE[voucher.status]]}>
                  {EXPENSE_STATUS_LABEL[voucher.status]}
                </Badge>
              </div>
              <SheetDescription>{voucher.expenseCategoryName}</SheetDescription>
            </SheetHeader>

            <div className="flex flex-col gap-6 px-4 pb-4">
              <div className="rounded-lg border bg-muted/30 p-4">
                <p className="text-xs font-medium text-muted-foreground">Số tiền chi</p>
                <p
                  className={cn(
                    "mt-1 text-3xl font-semibold tabular-nums",
                    isCancelled ? "text-muted-foreground line-through" : "text-destructive",
                  )}
                >
                  −{formatVND(voucher.amount)}
                </p>
                {isCancelled && <p className="mt-1 text-xs text-muted-foreground">Phiếu đã hủy, không tính vào tổng chi.</p>}
              </div>

              <section className="flex flex-col gap-3">
                <h3 className="text-sm font-semibold">Thông tin phiếu</h3>
                <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
                  <Field label="Danh mục">
                    <Badge variant="outline">{voucher.expenseCategoryName}</Badge>
                  </Field>
                  <Field label="Loại danh mục">
                    {categoryType ? <Badge variant="outline">{EXPENSE_CATEGORY_TYPE_LABEL[categoryType]}</Badge> : "—"}
                  </Field>
                  <Field label="Ngày tạo">{formatDateTime(voucher.createdAt) || "—"}</Field>
                  <Field label="Người tạo">{voucher.createdBy?.fullName ?? "—"}</Field>
                </dl>
              </section>

              <section className="flex flex-col gap-3">
                <h3 className="text-sm font-semibold">Mô tả</h3>
                <p className="whitespace-pre-wrap break-words rounded-md border bg-muted/30 px-3 py-2 text-sm">
                  {voucher.reason || "—"}
                </p>
              </section>
            </div>

            {!isCancelled && (
              <SheetFooter className="sticky bottom-0 flex-row justify-end border-t bg-background">
                {canEdit && (
                  <Button variant="outline" onClick={() => onEdit(voucher)}>
                    Sửa
                  </Button>
                )}
                <Button variant="destructive" onClick={() => onCancel(voucher)}>
                  Hủy phiếu
                </Button>
              </SheetFooter>
            )}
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
