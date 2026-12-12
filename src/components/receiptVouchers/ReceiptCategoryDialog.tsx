import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { getApiErrorMessage } from "@/lib/apiError"
import { RECEIPT_CATEGORY_TYPE_LABEL } from "@/lib/receiptVoucher"
import { receiptCategoryService } from "@/services/receiptCategoryService"
import type { ApiReceiptCategory, ApiReceiptCategoryType, ReceiptCategoryRequest } from "@/types"

const NAME_MAX = 150

interface ReceiptCategoryDialogProps {
  open: boolean
  /** The category being edited; `null` creates a new one. */
  editing: ApiReceiptCategory | null
  onOpenChange: (open: boolean) => void
  /** Closes the dialog and reloads the categories. */
  onSaved: () => Promise<void>
}

/** Create / edit a receipt category. Give it a new `key` on every open so the form starts from `editing` again. */
export function ReceiptCategoryDialog({ open, editing, onOpenChange, onSaved }: ReceiptCategoryDialogProps) {
  const [form, setForm] = useState<ReceiptCategoryRequest>(() =>
    editing ? { name: editing.name, type: editing.type } : { name: "", type: "SALE" },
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
      if (editing) await receiptCategoryService.update(editing.id, payload)
      else await receiptCategoryService.create(payload)
      await onSaved()
    } catch (e) {
      setError(
        getApiErrorMessage(e, "Không lưu được danh mục.", {
          403: "Chỉ Manager mới được thêm / sửa danh mục thu.",
          409: "Tên danh mục đã tồn tại.",
        }),
      )
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editing ? "Sửa danh mục thu" : "Thêm danh mục thu"}</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          {error && <p className="text-sm text-destructive">{error}</p>}
          <div className="flex flex-col gap-2">
            <Label htmlFor="rc-name">Tên danh mục</Label>
            <Input
              id="rc-name"
              maxLength={NAME_MAX}
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="receipt-category-type">Loại</Label>
            <Select value={form.type} onValueChange={(v) => setForm((f) => ({ ...f, type: v as ApiReceiptCategoryType }))}>
              <SelectTrigger id="receipt-category-type" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(RECEIPT_CATEGORY_TYPE_LABEL) as ApiReceiptCategoryType[]).map((t) => (
                  <SelectItem key={t} value={t}>
                    {RECEIPT_CATEGORY_TYPE_LABEL[t]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" disabled={isSaving} onClick={() => onOpenChange(false)}>
            Đóng
          </Button>
          <Button disabled={isSaving} onClick={handleSave}>
            Lưu
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
