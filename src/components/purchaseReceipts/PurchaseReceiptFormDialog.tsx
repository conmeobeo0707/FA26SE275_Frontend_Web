import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { DateTimePicker } from "@/components/common/DateTimePicker";
import { PurchaseReceiptItemsEditor } from "@/components/purchaseReceipts/PurchaseReceiptItemsEditor";
import { SupplierPicker } from "@/components/suppliers/SupplierPicker";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supplierQueryKey, useSupplierNames } from "@/hooks/useSupplierNames";
import { getApiErrorMessage } from "@/lib/apiError";
import { formatVND } from "@/lib/format";
import {
  buildReceiptRequest,
  currentReceiptDateTime,
  emptyReceiptForm,
  findReceiptFormError,
  receiptFormFromDetail,
  receiptTotal,
  type ReceiptForm,
} from "@/lib/purchaseReceiptForm";
import { stockInService } from "@/services/stockInService";
import type { ApiProduct, ApiStockInDetail } from "@/types";

interface ReceiptFormProps {
  /** The receipt being edited; `null` creates a new one. */
  editing: ApiStockInDetail | null;
  products: ApiProduct[];
  productById: Map<string, ApiProduct>;
  onClose: () => void;
  onSaved: () => void;
}

interface PurchaseReceiptFormDialogProps extends ReceiptFormProps {
  open: boolean;
  /** Change it on every open so the form starts from `editing` again. */
  formKey: number;
}

/** Create / edit a purchase receipt. It stays PENDING until completed from the detail sheet. */
export function PurchaseReceiptFormDialog({ open, formKey, ...formProps }: PurchaseReceiptFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && formProps.onClose()}>
      <DialogContent className="sm:max-w-5xl max-h-[90vh] overflow-y-auto">
        <ReceiptFormContent key={formKey} {...formProps} />
      </DialogContent>
    </Dialog>
  );
}

function ReceiptFormContent({ editing, products, productById, onClose, onSaved }: ReceiptFormProps) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<ReceiptForm>(() => (editing ? receiptFormFromDetail(editing) : emptyReceiptForm()));
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const supplierNames = useSupplierNames([form.supplierId]);
  const totalAmount = receiptTotal(form.rows);

  function patch(changes: Partial<ReceiptForm>) {
    setForm((current) => ({ ...current, ...changes }));
  }

  async function saveNote() {
    const invalid = findReceiptFormError(form);
    setFormError(invalid);
    if (invalid) return;
    setIsSaving(true);
    try {
      const payload = buildReceiptRequest(form);
      if (editing) await stockInService.update(editing.note.noteId, payload);
      else await stockInService.create(payload);
      onSaved();
    } catch (saveError) {
      setFormError(
        getApiErrorMessage(
          saveError,
          "Không thể lưu phiếu nhập. Hãy kiểm tra dữ liệu nhập và trạng thái phiếu.",
        ),
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>
          {editing ? "Cập nhật phiếu nhập" : "Tạo phiếu nhập"}
        </DialogTitle>
        <DialogDescription>
          Phiếu được lưu ở trạng thái chờ xử lý cho đến khi hoàn tất.
        </DialogDescription>
      </DialogHeader>
      <div className="grid gap-4">
        {formError && (
          <p
            role="alert"
            className="rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive"
          >
            {formError}
          </p>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor="purchase-receipt-supplier">Nhà cung cấp*</Label>
            <SupplierPicker
              id="purchase-receipt-supplier"
              value={form.supplierId}
              selectedName={supplierNames.get(form.supplierId)}
              disabled={isSaving}
              onSelect={(supplier) => {
                queryClient.setQueryData(supplierQueryKey(supplier.supplierId), supplier);
                patch({ supplierId: supplier.supplierId });
              }}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="receipt-date">Ngày nhập (giờ Việt Nam)</Label>
            <DateTimePicker
              id="receipt-date"
              value={form.receiptDate}
              onChange={(receiptDate) => patch({ receiptDate })}
              maxDate={new Date(currentReceiptDateTime())}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="receipt-paid-amount">Số tiền đã trả</Label>
            <Input
              id="receipt-paid-amount"
              type="number"
              min="0"
              step="1000"
              value={form.paidAmount}
              onChange={(event) => patch({ paidAmount: event.target.value })}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="receipt-note">Ghi chú</Label>
            <Textarea
              id="receipt-note"
              className="min-h-9"
              value={form.note}
              onChange={(event) => patch({ note: event.target.value })}
            />
          </div>
        </div>
        <PurchaseReceiptItemsEditor
          rows={form.rows}
          products={products}
          productById={productById}
          onChange={(rows) => patch({ rows })}
        />
        <div className="flex flex-wrap justify-between gap-2 border-t pt-3">
          <span>
            Tổng tiền hàng: <strong>{formatVND(totalAmount)}</strong>
          </span>
          <span>
            Còn nợ dự kiến:{" "}
            <strong>
              {formatVND(
                Math.max(0, totalAmount - (Number(form.paidAmount) || 0)),
              )}
            </strong>
          </span>
        </div>
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          Đóng
        </Button>
        <Button onClick={() => void saveNote()} disabled={isSaving}>
          {isSaving ? "Đang lưu…" : "Lưu phiếu"}
        </Button>
      </DialogFooter>
    </>
  );
}
