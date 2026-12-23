import { Plus, Trash2 } from "lucide-react";

import { DatePicker } from "@/components/common/DatePicker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatVND } from "@/lib/format";
import { VN_TIME_ZONE, parseVnDate } from "@/lib/vnTime";
import { EMPTY_ROW, localDateToday, rowAmount, type DraftRow } from "@/lib/purchaseReceiptForm";
import type { ApiProduct } from "@/types";

interface PurchaseReceiptItemsEditorProps {
  rows: DraftRow[];
  products: ApiProduct[];
  productById: Map<string, ApiProduct>;
  onChange: (rows: DraftRow[]) => void;
}

/** The receipt's product lines. Picking a product also selects its base unit. */
export function PurchaseReceiptItemsEditor({ rows, products, productById, onChange }: PurchaseReceiptItemsEditorProps) {
  function updateRow(index: number, patch: Partial<DraftRow>) {
    onChange(
      rows.map((row, rowIndex) => {
        if (rowIndex !== index) return row;
        const nextRow = { ...row, ...patch };
        if (patch.productId) {
          const product = productById.get(patch.productId);
          const baseUnit = product?.units.find((unit) => unit.base) ?? product?.units[0];
          nextRow.unitId = baseUnit?.unitId ?? "";
        }
        return nextRow;
      }),
    );
  }

  return (
    <>
      <div className="flex items-center justify-between">
        <h2 className="font-medium">Sản phẩm nhập</h2>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => onChange([...rows, { ...EMPTY_ROW }])}
        >
          <Plus className="size-4" /> Thêm dòng
        </Button>
      </div>
      <div className="grid gap-3">
        {rows.map((row, index) => {
          const product = productById.get(row.productId);
          return (
            <div
              key={index}
              className="grid items-end gap-2 rounded-md border p-3 sm:grid-cols-6"
            >
              <div className="grid min-w-0 gap-1 sm:col-span-2">
                <Label htmlFor={`receipt-product-${index}`}>Sản phẩm*</Label>
                <Select
                  value={row.productId}
                  onValueChange={(value) =>
                    updateRow(index, { productId: value })
                  }
                >
                  <SelectTrigger id={`receipt-product-${index}`} className="w-full">
                    <SelectValue placeholder="Chọn sản phẩm" />
                  </SelectTrigger>
                  <SelectContent>
                    {products
                      .filter(
                        (item) => !item.combo && (item.status !== "DISCONTINUE" || item.productId === row.productId),
                      )
                      .map((item) => (
                        <SelectItem
                          key={item.productId}
                          value={item.productId}
                        >
                          {item.name} · {item.sku}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid min-w-0 gap-1">
                <Label htmlFor={`receipt-unit-${index}`}>Đơn vị*</Label>
                <Select
                  value={row.unitId}
                  onValueChange={(value) =>
                    updateRow(index, { unitId: value })
                  }
                  disabled={!product}
                >
                  <SelectTrigger id={`receipt-unit-${index}`} className="w-full">
                    <SelectValue placeholder="Đơn vị" />
                  </SelectTrigger>
                  <SelectContent>
                    {product?.units
                      .filter(
                        (unit) =>
                          unit.status === undefined ||
                          unit.status === "ACTIVE",
                      )
                      .map((unit) => (
                        <SelectItem key={unit.unitId} value={unit.unitId}>
                          {unit.unitName}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid min-w-0 gap-1">
                <Label htmlFor={`receipt-quantity-${index}`}>Số lượng*</Label>
                <Input
                  id={`receipt-quantity-${index}`}
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={row.quantity}
                  onChange={(event) =>
                    updateRow(index, { quantity: event.target.value })
                  }
                />
              </div>
              <div className="grid min-w-0 gap-1">
                <Label htmlFor={`receipt-unit-price-${index}`}>Đơn giá*</Label>
                <Input
                  id={`receipt-unit-price-${index}`}
                  type="number"
                  min="0"
                  step="1000"
                  required
                  value={row.unitPrice}
                  onChange={(event) =>
                    updateRow(index, { unitPrice: event.target.value })
                  }
                />
              </div>
              <div className="grid min-w-0 gap-1 sm:col-span-2">
                <Label htmlFor={`receipt-expiry-${index}`}>Hạn sử dụng*</Label>
                <DatePicker
                  id={`receipt-expiry-${index}`}
                  value={row.expiryDate}
                  onChange={(value) =>
                    updateRow(index, { expiryDate: value })
                  }
                  timeZone={VN_TIME_ZONE}
                  minDate={parseVnDate(localDateToday())}
                />
              </div>
              <div className="sm:col-span-4 flex items-center justify-between text-sm text-muted-foreground">
                <span>
                  Thành tiền:{" "}
                  {formatVND(rowAmount(row))}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => onChange(rows.filter((_, rowIndex) => rowIndex !== index))}
                  disabled={rows.length === 1}
                  aria-label="Xóa dòng"
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
