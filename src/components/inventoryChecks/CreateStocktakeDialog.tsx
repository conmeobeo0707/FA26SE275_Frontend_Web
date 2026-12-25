import { useMemo, useState } from "react";

import { Banner } from "@/components/common/Banner";
import { ErrorState } from "@/components/common/ErrorState";
import { SearchInput } from "@/components/common/SearchInput";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { getApiErrorMessage } from "@/lib/apiError";
import { stocktakeService } from "@/services/stocktakeService";
import type { ApiProduct, ApiStocktakeDetail } from "@/types";

interface CreateStocktakeDialogProps {
  open: boolean;
  products: ApiProduct[];
  /** The product list is still loading. */
  productsLoading: boolean;
  /** The product list failed to load; `onRetryProducts` reloads it. */
  productsError: string | null;
  onRetryProducts: () => void;
  onOpenChange: (open: boolean) => void;
  onCreated: (created: ApiStocktakeDetail) => Promise<void>;
}

/** Manager picks the products to count. Give it a new `key` on every open so the selection starts empty. */
export function CreateStocktakeDialog({
  open,
  products,
  productsLoading,
  productsError,
  onRetryProducts,
  onOpenChange,
  onCreated,
}: CreateStocktakeDialogProps) {
  const [selectedProductIds, setSelectedProductIds] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const countableProducts = useMemo(
    () => products.filter((product) => !product.combo && product.stockQuantity > 0),
    [products],
  );
  const term = search.trim().toLowerCase();
  const visibleProducts = term
    ? countableProducts.filter((product) =>
        product.name.toLowerCase().includes(term) || product.sku.toLowerCase().includes(term))
    : countableProducts;
  // "Chọn tất cả" works on what the search shows, so a search can select a group in one click.
  const allVisibleSelected =
    visibleProducts.length > 0 && visibleProducts.every((product) => selectedProductIds.has(product.productId));

  function toggleProduct(productId: string, checked: boolean) {
    setSelectedProductIds((current) => {
      const next = new Set(current);
      if (checked) next.add(productId);
      else next.delete(productId);
      return next;
    });
  }

  function toggleVisible(checked: boolean) {
    setSelectedProductIds((current) => {
      const next = new Set(current);
      for (const product of visibleProducts) {
        if (checked) next.add(product.productId);
        else next.delete(product.productId);
      }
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
            Chọn sản phẩm. Hệ thống sẽ chụp danh sách lô hiện tại để nhân viên đếm.
          </DialogDescription>
        </DialogHeader>

        {productsLoading ? (
          <div className="flex flex-col gap-3" role="status" aria-label="Đang tải danh sách sản phẩm">
            <Skeleton className="h-9 w-full rounded-md" />
            {Array.from({ length: 6 }, (_, index) => (
              <div key={index} className="flex items-center gap-3">
                <Skeleton className="size-4 rounded-sm" />
                <Skeleton className="h-4 w-2/3" />
              </div>
            ))}
          </div>
        ) : productsError ? (
          <ErrorState compact message={productsError} onRetry={onRetryProducts} />
        ) : countableProducts.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">Chưa có sản phẩm nào còn tồn kho để kiểm kê.</p>
        ) : (
          <>
            <SearchInput
              aria-label="Tìm sản phẩm theo tên hoặc SKU"
              placeholder="Tìm theo tên hoặc SKU…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              onClear={() => setSearch("")}
            />
            <div className="flex items-center justify-between gap-2 border-b pb-2">
              <div className="flex items-center gap-2">
                <Checkbox
                  id="inventory-check-select-all"
                  checked={allVisibleSelected}
                  disabled={visibleProducts.length === 0}
                  onCheckedChange={(checked) => toggleVisible(Boolean(checked))}
                />
                <Label htmlFor="inventory-check-select-all">
                  {term ? `Chọn tất cả kết quả (${visibleProducts.length})` : `Chọn tất cả sản phẩm (${countableProducts.length})`}
                </Label>
              </div>
              <span className="text-sm text-muted-foreground" aria-live="polite">
                Đã chọn {selectedProductIds.size}
              </span>
            </div>
            <div className="max-h-72 overflow-y-auto">
              {visibleProducts.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">Không tìm thấy sản phẩm.</p>
              ) : visibleProducts.map((product) => (
                <label
                  key={product.productId}
                  className="flex items-center gap-3 border-b py-2 text-sm"
                >
                  <Checkbox
                    checked={selectedProductIds.has(product.productId)}
                    onCheckedChange={(checked) => toggleProduct(product.productId, Boolean(checked))}
                  />
                  <span>
                    {product.name}{" "}
                    <span className="text-muted-foreground">· {product.sku}</span>
                  </span>
                </label>
              ))}
            </div>
          </>
        )}
        {error && <Banner tone="danger">{error}</Banner>}
        <DialogFooter>
          <Button variant="outline" disabled={isSaving} onClick={() => onOpenChange(false)}>
            Đóng
          </Button>
          <Button onClick={() => void createStocktake()} disabled={isSaving || productsLoading || !!productsError}>
            {isSaving ? "Đang tạo…" : selectedProductIds.size > 0 ? `Tạo phiên (${selectedProductIds.size})` : "Tạo phiên"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
