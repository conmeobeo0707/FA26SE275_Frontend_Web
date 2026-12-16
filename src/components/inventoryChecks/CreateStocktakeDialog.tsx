import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { getApiErrorMessage } from "@/lib/apiError";
import { stocktakeService } from "@/services/stocktakeService";
import type { ApiProduct, ApiStocktakeDetail } from "@/types";

interface CreateStocktakeDialogProps {
  open: boolean;
  products: ApiProduct[];
  onOpenChange: (open: boolean) => void;
  onCreated: (created: ApiStocktakeDetail) => Promise<void>;
}

/** Manager picks the products to count. Give it a new `key` on every open so the selection starts empty. */
export function CreateStocktakeDialog({ open, products, onOpenChange, onCreated }: CreateStocktakeDialogProps) {
  const [selectedProductIds, setSelectedProductIds] = useState<Set<string>>(new Set());
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const countableProducts = useMemo(
    () => products.filter((product) => !product.combo && product.stockQuantity > 0),
    [products],
  );
  const allProductsSelected =
    countableProducts.length > 0 &&
    selectedProductIds.size === countableProducts.length;

  function toggleProduct(productId: string, checked: boolean) {
    setSelectedProductIds((current) => {
      const next = new Set(current);
      if (checked) next.add(productId);
      else next.delete(productId);
      return next;
    });
  }

  async function createStocktake() {
    if (isSaving) return;
    if (!selectedProductIds.size) {
      setError("Chọn ít nhất một sản phẩm để kiểm kê.");
      return;
    }
    setIsSaving(true);
    setError(null);
    try {
      await onCreated(await stocktakeService.create({ productIds: [...selectedProductIds] }));
    } catch (createError) {
      setError(getApiErrorMessage(
        createError,
        "Không thể tạo phiếu kiểm kê. Kiểm tra sản phẩm có lô tồn và chưa bị khóa bởi phiên khác.",
      ));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !isSaving && onOpenChange(next)}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Tạo phiên kiểm kê</DialogTitle>
          <DialogDescription>
            Chọn sản phẩm. Hệ thống sẽ chụp danh sách lô hiện tại để nhân viên
            đếm.
          </DialogDescription>
        </DialogHeader>
        <div className="flex items-center gap-2 border-b pb-2">
          <Checkbox
            id="inventory-check-select-all"
            checked={allProductsSelected}
            onCheckedChange={(checked) =>
              setSelectedProductIds(
                checked
                  ? new Set(
                      countableProducts.map((product) => product.productId),
                    )
                  : new Set(),
              )
            }
          />
          <Label htmlFor="inventory-check-select-all">Chọn tất cả sản phẩm ({countableProducts.length})</Label>
        </div>
        <div className="max-h-72 overflow-y-auto">
          {countableProducts.map((product) => (
            <label
              key={product.productId}
              className="flex items-center gap-3 border-b py-2 text-sm"
            >
              <Checkbox
                checked={selectedProductIds.has(product.productId)}
                onCheckedChange={(checked) =>
                  toggleProduct(product.productId, Boolean(checked))
                }
              />
              <span>
                {product.name}{" "}
                <span className="text-muted-foreground">· {product.sku}</span>
              </span>
            </label>
          ))}
        </div>
        {error && (
          <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        )}
        <DialogFooter>
          <Button variant="outline" disabled={isSaving} onClick={() => onOpenChange(false)}>
            Đóng
          </Button>
          <Button onClick={() => void createStocktake()} disabled={isSaving}>
            {isSaving ? "Đang tạo…" : "Tạo phiên"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
