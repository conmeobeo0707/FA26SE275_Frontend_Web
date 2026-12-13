import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { getApiErrorMessage } from "@/lib/apiError"
import { canUseCategoryType, EXPENSE_DESCRIPTION_MAX, findExpenseFormError, type ExpenseVoucherForm } from "@/lib/expenseVoucher"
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
}

/** Create / edit an expense voucher. Give it a new `key` on every open so the form starts from `editing` again. */
export function ExpenseVoucherFormDialog({
  open,
  editing,
  categories,
  isManager,
  onOpenChange,
  onSaved,
}: ExpenseVoucherFormDialogProps) {
  const [form, setForm] = useState<ExpenseVoucherForm>(() =>
    editing
      ? { categoryId: editing.expenseCategoryId, amount: String(editing.amount), description: editing.reason ?? "" }
      : { categoryId: categories.find((c) => canUseCategoryType(c.type, isManager))?.id ?? "", amount: "", description: "" },
  )
  const [error, setError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  async function handleSave() {
    const invalid = findExpenseFormError(form)
    setError(invalid)
    if (invalid) return
    setIsSaving(true)
    try {
      const payload = { expenseCategoryId: form.categoryId, amount: Number(form.amount), reason: form.description.trim() }
      if (editing) await expenseVoucherService.update(editing.id, payload)
      else await expenseVoucherService.create(payload)
      await onSaved()
    } catch (err) {
      setError(getApiErrorMessage(err, "Không thể lưu phiếu chi. Vui lòng thử lại."))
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
            <Textarea id="v-desc" maxLength={EXPENSE_DESCRIPTION_MAX} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
          </div>
        </div>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Hủy</Button>
          <Button onClick={handleSave} disabled={isSaving}>{isSaving ? "Đang lưu…" : "Lưu"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
