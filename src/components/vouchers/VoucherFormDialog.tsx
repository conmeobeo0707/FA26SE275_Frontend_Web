import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { MoneyInput } from "@/components/common/MoneyInput";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { getApiErrorMessage } from "@/lib/apiError";
import { buildVoucherRequest, EMPTY_VOUCHER_FORM, findVoucherFormError, toVoucherForm, type VoucherForm } from "@/lib/voucher";
import { managerVoucherService } from "@/services/managerVoucherService";
import type { ApiVoucher, VoucherDiscountType } from "@/types";

interface VoucherFormDialogProps {
  open: boolean;
  /** The voucher being edited; `null` creates a new one. */
  editing: ApiVoucher | null;
  onOpenChange: (open: boolean) => void;
  /** Closes the dialog and reloads the list. */
  onSaved: () => Promise<void>;
}

/** Create / edit a voucher. Give it a new `key` on every open so the form starts from `editing` again. */
export function VoucherFormDialog({ open, editing, onOpenChange, onSaved }: VoucherFormDialogProps) {
  const [form, setForm] = useState<VoucherForm>(() => (editing ? toVoucherForm(editing) : EMPTY_VOUCHER_FORM));
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  /** Once customers have used a voucher, its discount rules are locked. */
  const isUsed = Boolean(editing?.usedQuantity);

  function updateForm<K extends keyof VoucherForm>(key: K, value: VoucherForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function saveVoucher(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const invalid = findVoucherFormError(form, editing);
    setFormError(invalid);
    if (invalid) return;
    setSaving(true);
    try {
      if (editing) await managerVoucherService.update(editing.id, buildVoucherRequest(form, false));
      else await managerVoucherService.create(buildVoucherRequest(form, true));
      await onSaved();
    } catch (error) {
      setFormError(getApiErrorMessage(error, "Không thể lưu voucher. Vui lòng kiểm tra thông tin và thử lại."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!saving) onOpenChange(next);
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{editing ? "Cập nhật voucher" : "Tạo voucher mới"}</DialogTitle>
          <DialogDescription>
            {editing
              ? "Cập nhật thông tin và thời gian áp dụng voucher."
              : "Mã voucher có thể để trống để hệ thống tự tạo."}
          </DialogDescription>
        </DialogHeader>
        {isUsed && (
          <p className="rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground">
            Voucher đã có người sử dụng: chỉ sửa tên, mô tả, thời gian áp dụng và tăng tổng số lượt.
          </p>
        )}
        <form id="voucher-form" className="grid items-start gap-4 sm:grid-cols-2" onSubmit={(event) => void saveVoucher(event)}>
          {!editing && (
            <div className="grid gap-2">
              <Label htmlFor="voucher-code">Mã voucher (không bắt buộc)</Label>
              <Input
                id="voucher-code"
                autoComplete="off"
                maxLength={50}
                placeholder="VD: BAKERY20"
                value={form.code}
                onChange={(event) => updateForm("code", event.target.value)}
              />
              <p className="text-xs text-muted-foreground">Chỉ dùng chữ, số, dấu gạch dưới hoặc gạch ngang.</p>
            </div>
          )}
          {editing && (
            <div className="grid gap-2">
              <Label htmlFor="voucher-code-readonly">Mã voucher</Label>
              {/* BE's update request has no `code`: it is set once, when the voucher is created. */}
              <Input
                id="voucher-code-readonly"
                value={form.code}
                disabled
                aria-describedby="voucher-code-locked-hint"
              />
              <p id="voucher-code-locked-hint" className="text-xs text-muted-foreground">
                Mã voucher không thể thay đổi sau khi tạo.
              </p>
            </div>
          )}
          <div className="grid gap-2">
            <Label htmlFor="voucher-name">Tên voucher <span aria-hidden="true">*</span></Label>
            <Input
              id="voucher-name"
              required
              maxLength={150}
              value={form.name}
              onChange={(event) => updateForm("name", event.target.value)}
            />
          </div>
          <div className="grid gap-2 sm:col-span-2">
            <Label htmlFor="voucher-description">Mô tả</Label>
            <Textarea
              id="voucher-description"
              maxLength={500}
              value={form.description}
              onChange={(event) => updateForm("description", event.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="voucher-discount-type">Loại ưu đãi <span aria-hidden="true">*</span></Label>
            <Select
              value={form.discountType}
              disabled={isUsed}
              onValueChange={(value) => updateForm("discountType", value as VoucherDiscountType)}
            >
              <SelectTrigger id="voucher-discount-type" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="PERCENT">Phần trăm</SelectItem>
                <SelectItem value="FIXED_AMOUNT">Số tiền cố định</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="voucher-discount-value">
              {form.discountType === "PERCENT" ? "Phần trăm giảm (%)" : "Số tiền giảm (₫)"}{" "}
              <span aria-hidden="true">*</span>
            </Label>
            {form.discountType === "FIXED_AMOUNT" ? (
              <MoneyInput
                id="voucher-discount-value"
                disabled={isUsed}
                value={form.discountValue}
                onChange={(raw) => updateForm("discountValue", raw)}
              />
            ) : (
              <Input
                id="voucher-discount-value"
                required
                type="number"
                min="0.01"
                step="any"
                disabled={isUsed}
                value={form.discountValue}
                onChange={(event) => updateForm("discountValue", event.target.value)}
              />
            )}
          </div>
          {form.discountType === "PERCENT" && (
            <div className="grid gap-2">
              <Label htmlFor="voucher-max-discount">Mức giảm tối đa (₫)</Label>
              <MoneyInput
                id="voucher-max-discount"
                disabled={isUsed}
                value={form.maxDiscountAmount}
                onChange={(raw) => updateForm("maxDiscountAmount", raw)}
              />
            </div>
          )}
          <div className="grid gap-2">
            <Label htmlFor="voucher-min-order">Giá trị đơn tối thiểu (₫)</Label>
            <MoneyInput
              id="voucher-min-order"
              disabled={isUsed}
              value={form.minOrderValue}
              onChange={(raw) => updateForm("minOrderValue", raw)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="voucher-total-quantity">Tổng số lượt <span aria-hidden="true">*</span></Label>
            <Input
              id="voucher-total-quantity"
              required
              type="number"
              min={editing?.usedQuantity ? editing.totalQuantity : 1}
              step="1"
              value={form.totalQuantity}
              onChange={(event) => updateForm("totalQuantity", event.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="voucher-max-per-customer">
              Lượt tối đa mỗi khách <span aria-hidden="true">*</span>
            </Label>
            <Input
              id="voucher-max-per-customer"
              required
              type="number"
              min="1"
              step="1"
              disabled={isUsed}
              value={form.maxUsagePerCustomer}
              onChange={(event) => updateForm("maxUsagePerCustomer", event.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="voucher-start-date">Bắt đầu <span aria-hidden="true">*</span></Label>
            <Input
              id="voucher-start-date"
              required
              type="datetime-local"
              step="60"
              value={form.startDate}
              onChange={(event) => updateForm("startDate", event.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="voucher-end-date">Kết thúc <span aria-hidden="true">*</span></Label>
            <Input
              id="voucher-end-date"
              required
              type="datetime-local"
              step="60"
              value={form.endDate}
              onChange={(event) => updateForm("endDate", event.target.value)}
            />
          </div>
        </form>
        {formError && <p role="alert" className="text-sm text-destructive">{formError}</p>}
        <DialogFooter>
          <Button type="button" variant="outline" disabled={saving} onClick={() => onOpenChange(false)}>
            Hủy
          </Button>
          <Button type="submit" form="voucher-form" disabled={saving}>
            {saving ? "Đang lưu…" : editing ? "Lưu thay đổi" : "Tạo voucher"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
