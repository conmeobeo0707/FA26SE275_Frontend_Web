import { queryOptions, useQuery } from "@tanstack/react-query";
import { productApiService } from "@/services/productApiService";
import { productCategoryService } from "@/services/productCategoryService";
import { ApiProductStatus, type ApiProduct } from "@/types";

export interface InventoryProductRow {
  id: string;
  productName: string;
  productImage: string;
  category: string;
  categoryId: string;
  sku: string;
  currentStock: number;
  saleableQuantity?: number;
  productStatus: ApiProductStatus;
  canSendLowStockAlert: boolean;
  minStock: number;
  unit: string;
  lastUpdated: string;
  stockStatus: "normal" | "low" | "out";
}

/**
 * Every product, name-sorted. Shared (same cache) by the manager inventory overview, its
 * low-stock alert button and the lots page (product filter and names), so switching tabs
 * does not reload it.
 */
export const inventoryProductsQuery = queryOptions({
  queryKey: ["manager-products", "inventory", "all"],
  queryFn: () => productApiService.listAll({ sort: "name,asc" }),
});

export const productCategoriesQuery = queryOptions({
  queryKey: ["manager-product-categories"],
  queryFn: productCategoryService.list,
});

function mapProduct(product: ApiProduct, categoryNames: Map<string, string>): InventoryProductRow {
  const baseUnit = product.units.find((unit) => unit.base && unit.status === "ACTIVE") ?? product.units[0];
  const minStock = product.minStock ?? 0;
  const currentStock = product.stockQuantity;

  return {
    id: product.productId,
    productName: product.name,
    // Empty when there is no photo: ProductThumbnail draws its own placeholder.
    productImage: product.imgUrl || "",
    category: categoryNames.get(product.categoryId ?? "") ?? "Chưa phân loại",
    categoryId: product.categoryId ?? "",
    sku: product.sku,
    currentStock,
    saleableQuantity: product.status === ApiProductStatus.Active ? product.saleableQuantity : 0,
    productStatus: product.status,
    canSendLowStockAlert: !product.combo && product.status !== ApiProductStatus.Discontinue && currentStock <= minStock,
    minStock,
    unit: baseUnit?.unitName ?? "—",
    lastUpdated: product.updatedAt || product.createdAt,
    stockStatus: currentStock <= 0 ? "out" : currentStock <= minStock ? "low" : "normal",
  };
}

/**
 * Manager inventory overview rows. BE-FALLBACK(#5): the BE list cannot filter by stock level,
 * so every product is loaded and the overview filters and pages it on the client.
 */
export function useInventoryProducts() {
  const categoryQuery = useQuery(productCategoriesQuery);
  const productQuery = useQuery(inventoryProductsQuery);
  const categories = categoryQuery.data ?? [];
  const categoryNames = new Map(categories.map((category) => [category.productCategoryId, category.categoryName]));

  return {
    items: (productQuery.data ?? []).map((product) => mapProduct(product, categoryNames)),
    categories,
    isLoading: productQuery.isPending || categoryQuery.isPending,
    error: productQuery.isError || categoryQuery.isError ? "Không thể tải dữ liệu sản phẩm. Vui lòng thử lại." : null,
    reload: () => {
      void productQuery.refetch();
      void categoryQuery.refetch();
    },
  };
}
