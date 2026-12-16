import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { getApiErrorMessage } from "@/lib/apiError"
import { receiptVoucherService } from "@/services/receiptVoucherService"
import type { ApiReceiptCategory } from "@/types"

const NOTE_MAX = 500

interface CreateReceiptVoucherDialogProps {
  open: boolean
  categories: ApiReceiptCategory[]
  onOpenChange: (open: boolean) => void
  /** Closes the dialog and reloads the list. */
  onCreated: () => Promise<void>
}

/** Records money coming in. Give it a new `key` on every open so the form starts empty. */
export function CreateReceiptVoucherDialog({ open, categories, onOpenChange, onCreated }: CreateReceiptVoucherDialogProps) {
  const [form, setForm] = useState({ categoryId: categories[0]?.id ?? "", amount: "", note: "" })
  const [error, setError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  async function handleSave() {
    const amount = Number(form.amount)
    if (!form.categoryId) return setError("Vui lòng chọn danh mục thu.")
    if (!Number.isFinite(amount) || amount < 0.01) return setError("Số tiền phải lớn hơn hoặc bằng 0,01.")
    if (form.note.length > NOTE_MAX) return setError(`Ghi chú tối đa ${NOTE_MAX} ký tự.`)
    setIsSaving(true)
    setError(null)
    try {
      await receiptVoucherService.create({ receiptCategoryId: form.categoryId, amount, note: form.note.trim() || undefined })
      await onCreated()
    } catch (e) {
      setError(getApiErrorMessage(e, "Không tạo được phiếu thu.", { 404: "Danh mục thu không tồn tại." }))
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Tạo phiếu thu</DialogTitle>
          <DialogDescription>Ghi nhận một khoản tiền thu vào.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          {error && <p className="text-sm text-destructive">{error}</p>}
          <div className="flex flex-col gap-2">
            <Label htmlFor="receipt-voucher-category">Danh mục</Label>
            <Select value={form.categoryId} onValueChange={(v) => setForm((f) => ({ ...f, categoryId: v }))}>
              <SelectTrigger id="receipt-voucher-category" className="w-full">
                <SelectValue placeholder="Chọn danh mục" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="rv-amount">Số tiền (₫)</Label>
            <Input
              id="rv-amount"
              type="number"
              min={0.01}
              step="any"
              value={form.amount}
              onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="rv-note">Ghi chú</Label>
            <Textarea
              id="rv-note"
              maxLength={NOTE_MAX}
              value={form.note}
              onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
            />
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
