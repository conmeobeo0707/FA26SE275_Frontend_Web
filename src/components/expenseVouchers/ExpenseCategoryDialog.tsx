import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { getApiErrorMessage } from "@/lib/apiError"
import { EXPENSE_CATEGORY_TYPE_LABEL } from "@/lib/expenseVoucher"
import { expenseCategoryService } from "@/services/expenseCategoryService"
import type { ApiExpenseCategory, ExpenseCategoryRequest, ExpenseCategoryType } from "@/types"

const NAME_MAX = 150

interface ExpenseCategoryDialogProps {
  open: boolean
  /** The category being edited; `null` creates a new one. */
  editing: ApiExpenseCategory | null
  onOpenChange: (open: boolean) => void
  /** Closes the dialog and reloads the categories. */
  onSaved: () => Promise<void>
}

/** Create / edit an expense category. Give it a new `key` on every open so the form starts from `editing` again. */
export function ExpenseCategoryDialog({ open, editing, onOpenChange, onSaved }: ExpenseCategoryDialogProps) {
  const [form, setForm] = useState<ExpenseCategoryRequest>(() =>
    editing ? { name: editing.name, type: editing.type } : { name: "", type: "OTHER" },
  )
  const [error, setError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  async function handleSave() {
    const name = form.name.trim()
    if (!name) return setError("Tên danh mục không được để trống.")
    if (name.length > NAME_MAX) return setError(`Tên danh mục tối đa ${NAME_MAX} ký tự.`)
    setIsSaving(true)
    setError(null)
    try {
      const payload = { name, type: form.type }
      if (editing) await expenseCategoryService.update(editing.id, payload)
      else await expenseCategoryService.create(payload)
      await onSaved()
    } catch (e) {
      setError(getApiErrorMessage(e, "Không lưu được danh mục.", { 409: "Tên danh mục đã tồn tại." }))
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editing ? "Sửa danh mục chi" : "Thêm danh mục chi"}</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          {error && <p className="text-sm text-destructive">{error}</p>}
          <div className="grid gap-2">
            <Label htmlFor="ec-name">Tên danh mục</Label>
            <Input
              id="ec-name"
              maxLength={NAME_MAX}
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="expense-category-type">Loại</Label>
            <Select value={form.type} onValueChange={(v) => setForm((f) => ({ ...f, type: v as ExpenseCategoryType }))}>
              <SelectTrigger id="expense-category-type" className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                {(Object.keys(EXPENSE_CATEGORY_TYPE_LABEL) as ExpenseCategoryType[]).map((t) => (
                  <SelectItem key={t} value={t}>{EXPENSE_CATEGORY_TYPE_LABEL[t]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" disabled={isSaving} onClick={() => onOpenChange(false)}>Đóng</Button>
          <Button disabled={isSaving} onClick={handleSave}>{isSaving ? "Đang lưu…" : "Lưu"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
