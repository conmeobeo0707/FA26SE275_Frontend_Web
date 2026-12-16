import { DisposalItemsEditor } from "@/components/damagedGoods/DisposalItemsEditor";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { DisposalFormState } from "@/hooks/useDisposalForm";
import { DISPOSAL_REASONS } from "@/lib/disposal";
import type { ApiProduct } from "@/types";

interface CreateDisposalDialogProps {
  form: DisposalFormState;
  selectableProducts: ApiProduct[];
  productById: Map<string, ApiProduct>;
}

/** Staff create a disposal note; stock only changes once it is approved and completed. */
export function CreateDisposalDialog({ form, selectableProducts, productById }: CreateDisposalDialogProps) {
  const { isSaving, error } = form;

  return (
    <Dialog open={form.isOpen} onOpenChange={(open) => !open && !isSaving && form.close()}>
      <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Tạo phiếu xuất hủy</DialogTitle>
          <DialogDescription>
            Chọn lô và số lượng. Tồn kho thay đổi khi hoàn tất phiếu.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="grid gap-1">
            <Label htmlFor="stock-out-reason">Lý do</Label>
            <Select value={form.reason} onValueChange={form.setReason}>
              <SelectTrigger id="stock-out-reason" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {DISPOSAL_REASONS.map(({ code, label }) => (
                  <SelectItem key={code} value={code}>{label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-1">
            <Label htmlFor="stock-out-note">Ghi chú</Label>
            <Input
              id="stock-out-note"
              value={form.memo}
              onChange={(event) => form.setMemo(event.target.value)}
            />
          </div>
        </div>
        <DisposalItemsEditor form={form} selectableProducts={selectableProducts} productById={productById} />
        {error && (
          <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        )}
        <DialogFooter>
          <Button variant="outline" disabled={isSaving} onClick={() => form.close()}>
            Đóng
          </Button>
          <Button disabled={isSaving} onClick={() => void form.submit()}>
            {isSaving ? "Đang tạo…" : "Tạo phiếu chờ duyệt"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
