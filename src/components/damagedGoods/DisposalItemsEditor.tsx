import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { DisposalFormState } from "@/hooks/useDisposalForm";
import { estimateRowCost } from "@/lib/disposal";
import { formatVND } from "@/lib/format";
import type { ApiProduct } from "@/types";

interface DisposalItemsEditorProps {
  form: DisposalFormState;
  selectableProducts: ApiProduct[];
  productById: Map<string, ApiProduct>;
}

/** The lots to dispose of, one per line, with the cost estimated from each lot's unit cost. */
export function DisposalItemsEditor({ form, selectableProducts, productById }: DisposalItemsEditorProps) {
  const { rows, updateRow, lotsByProduct } = form;
  const estimatedCosts = rows.map((row) => estimateRowCost(row, productById.get(row.productId), lotsByProduct[row.productId]));
  const estimatedTotal = estimatedCosts.some((cost) => cost === null)
    ? null
    : estimatedCosts.reduce<number>((sum, cost) => sum + (cost ?? 0), 0);

  return (
    <>
      <div className="flex justify-end">
        <Button
          variant="outline"
          size="sm"
          onClick={form.addRow}
        >
          Thêm dòng
        </Button>
      </div>
      <div className="grid gap-3">
        {rows.map((row, index) => {
          const product = productById.get(row.productId);
          const units =
            product?.units.filter(
              (unit) =>
                unit.status === undefined || unit.status === "ACTIVE",
            ) ?? [];
          return (
            <div
              key={index}
              className="grid gap-2 rounded border p-3 sm:grid-cols-4"
            >
              <div className="grid gap-1 sm:col-span-2">
                <Label htmlFor={`stock-out-product-${index}`}>Sản phẩm</Label>
                <Select
                  value={row.productId}
                  onValueChange={(value) =>
                    updateRow(index, { productId: value })
                  }
                >
                  <SelectTrigger id={`stock-out-product-${index}`} className="w-full">
                    <SelectValue placeholder="Chọn sản phẩm" />
                  </SelectTrigger>
                  <SelectContent>
                    {selectableProducts.map((item) => (
                      <SelectItem
                        key={item.productId}
                        value={item.productId}
                      >
                        {item.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1">
                <Label htmlFor={`stock-out-lot-${index}`}>Lô</Label>
                <Select
                  value={row.lotId}
                  onValueChange={(value) =>
                    updateRow(index, { lotId: value })
                  }
                  disabled={!row.productId}
                >
                  <SelectTrigger id={`stock-out-lot-${index}`} className="w-full">
                    <SelectValue placeholder="Chọn lô" />
                  </SelectTrigger>
                  <SelectContent>
                    {(lotsByProduct[row.productId] ?? []).map((lot) => (
                      <SelectItem key={lot.lotId} value={lot.lotId}>
                        {lot.lotCode} · còn {lot.currentQuantity}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1">
                <Label htmlFor={`stock-out-unit-${index}`}>Đơn vị</Label>
                <Select
                  value={row.unitId}
                  onValueChange={(value) =>
                    updateRow(index, { unitId: value })
                  }
                  disabled={!product}
                >
                  <SelectTrigger id={`stock-out-unit-${index}`} className="w-full">
                    <SelectValue placeholder="Đơn vị" />
                  </SelectTrigger>
                  <SelectContent>
                    {units.map((unit) => (
                      <SelectItem key={unit.unitId} value={unit.unitId}>
                        {unit.unitName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1">
                <Label htmlFor={`stock-out-quantity-${index}`}>Số lượng</Label>
                <Input
                  id={`stock-out-quantity-${index}`}
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={row.quantity}
                  onChange={(event) =>
                    updateRow(index, { quantity: event.target.value })
                  }
                />
              </div>
              <div className="sm:col-span-2 flex flex-wrap items-end justify-between gap-2">
                <p className="text-sm">Thành tiền dự kiến: <strong>{estimatedCosts[index] == null ? "—" : formatVND(estimatedCosts[index])}</strong></p>
                <Button
                  variant="ghost"
                  disabled={rows.length === 1}
                  onClick={() => form.removeRow(index)}
                >
                  Xóa dòng
                </Button>
              </div>
            </div>
          );
        })}
      </div>
      <p className="text-right text-sm">Tổng giá vốn dự kiến: <strong>{estimatedTotal === null ? "—" : formatVND(estimatedTotal)}</strong></p>
    </>
  );
}
