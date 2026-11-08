import { useCallback, useEffect, useState } from "react";
import { productApiService } from "@/services/productApiService";
import { productCategoryService } from "@/services/productCategoryService";
import type { ApiProduct } from "@/types";

export interface InventoryProductRow {
  id: string;
  productName: string;
  productImage: string;
  category: string;
  categoryId: string;
  sku: string;
  currentStock: number;
  minStock: number;
  unit: string;
  lastUpdated: string;
  stockStatus: "normal" | "low" | "out";
}

const PLACEHOLDER_IMG = "https://placehold.co/40x40/f5e6d3/8b4513?text=P";

function mapProduct(product: ApiProduct, categoryNames: Map<string, string>): InventoryProductRow {
  const baseUnit = product.units.find((unit) => unit.base) ?? product.units[0];
  const minStock = product.minStock ?? 0;
  const currentStock = product.stockQuantity;

  return {
    id: product.productId,
    productName: product.name,
    productImage: product.imgUrl || PLACEHOLDER_IMG,
    category: categoryNames.get(product.categoryId ?? "") ?? "Chưa phân loại",
    categoryId: product.categoryId ?? "",
    sku: product.sku,
    currentStock,
    minStock,
    unit: baseUnit?.unitName ?? "—",
    lastUpdated: product.updatedAt || product.createdAt,
    stockStatus: currentStock <= 0 ? "out" : currentStock <= minStock ? "low" : "normal",
  };
}

export function useInventoryProducts() {
  const [items, setItems] = useState<InventoryProductRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [productPage, categories] = await Promise.all([
        productApiService.listAll({ sort: "name,asc" }),
        productCategoryService.list(),
      ]);
      const categoryNames = new Map(categories.map((category) => [category.productCategoryId, category.categoryName]));
      setItems(productPage.map((product) => mapProduct(product, categoryNames)));
    } catch {
      setError("Không thể tải dữ liệu tồn kho. Vui lòng thử lại.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { items, isLoading, error, reload };
}
