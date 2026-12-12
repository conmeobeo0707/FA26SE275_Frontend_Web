import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { getApiErrorCode, getApiErrorMessage } from "@/lib/apiError"
import { canUseCategoryType } from "@/lib/expenseVoucher"
import { expenseVoucherService } from "@/services/expenseVoucherService"
import type { ApiExpenseCategory, ApiExpenseVoucher } from "@/types"

interface ExpenseVoucherFormDialogProps {
  open: boolean
  /** The voucher being edited; `null` creates a new one. */
  editing: ApiExpenseVoucher | null
  categories: ApiExpenseCategory[]
  isManager: boolean
  onOpenChange: (open: boolean) => void
  /** Closes the dialog and reloads the list. */
  onSaved: () => Promise<void>
  /** Errors are shown on the page, above the list. */
  onError: (message: string | null) => void
}

/** Create / edit an expense voucher. Give it a new `key` on every open so the form starts from `editing` again. */
export function ExpenseVoucherFormDialog({
  open,
  editing,
  categories,
  isManager,
  onOpenChange,
  onSaved,
  onError,
}: ExpenseVoucherFormDialogProps) {
  const [form, setForm] = useState(() =>
    editing
      ? { categoryId: editing.expenseCategoryId, amount: String(editing.amount), description: editing.reason ?? "" }
      : { categoryId: categories.find((c) => canUseCategoryType(c.type, isManager))?.id ?? "", amount: "", description: "" },
  )
  const [isSaving, setIsSaving] = useState(false)

  async function handleSave() {
    setIsSaving(true)
    onError(null)
    try {
      const payload = { expenseCategoryId: form.categoryId, amount: Number(form.amount) || 0, reason: form.description }
      if (editing) await expenseVoucherService.update(editing.id, payload)
      else await expenseVoucherService.create(payload)
      await onSaved()
    } catch (err) {
      if (getApiErrorCode(err) === "REQUIRE_MANAGER_ROLE") {
        onOpenChange(false)
        onError("Bạn cần quyền Manager để tạo phiếu chi cho danh mục này.")
      } else {
        onError(getApiErrorMessage(err, "Không thể lưu phiếu chi. Vui lòng thử lại."))
      }
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editing ? "Sửa phiếu chi" : "Tạo phiếu chi"}</DialogTitle>
          <DialogDescription>Phiếu chi được ghi nhận theo thời điểm tạo trên hệ thống.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="expense-voucher-category">Danh mục*</Label>
            <Select value={form.categoryId} onValueChange={(v) => setForm((f) => ({ ...f, categoryId: v }))}>
              <SelectTrigger id="expense-voucher-category" className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                {categories.map((cat) => {
                  const locked = !canUseCategoryType(cat.type, isManager)
                  return (
                    <SelectItem key={cat.id} value={cat.id} disabled={locked}>
                      {cat.name}
                      {locked && <span className="text-muted-foreground">(Không thể chọn)</span>}
                    </SelectItem>
                  )
                })}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="v-amount">Số tiền* (VND)</Label>
            <Input id="v-amount" type="number" value={form.amount} onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))} />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="v-desc">Mô tả*</Label>
            <Textarea id="v-desc" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Hủy</Button>
          <Button onClick={handleSave} disabled={isSaving}>{isSaving ? "Đang lưu…" : "Lưu"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
