import { useQuery } from "@tanstack/react-query";
import { productApiService, type ListProductsParams } from "@/services/productApiService";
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

const PLACEHOLDER_IMG = "https://placehold.co/40x40/f5e6d3/8b4513?text=P";

function mapProduct(product: ApiProduct, categoryNames: Map<string, string>): InventoryProductRow {
  const baseUnit = product.units.find((unit) => unit.base && unit.status === "ACTIVE") ?? product.units[0];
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
 * `params` set = server-paged list (staff); unset = load everything (manager).
 * `productId` set with `params` = show only that product: the BE list has no id filter,
 * so it is fetched with `GET /api/products/{id}` instead.
 */
export function useInventoryProducts(params?: ListProductsParams, productId?: string) {
  const categoryQuery = useQuery({
    queryKey: ["manager-product-categories"],
    queryFn: productCategoryService.list,
  });
  const productQuery = useQuery({
    queryKey: ["manager-products", "inventory", params, params ? productId : undefined],
    queryFn: async () => {
      if (params && productId) {
        const product = await productApiService.get(productId);
        return { content: [product], totalPages: 1, totalElements: 1 };
      }
      if (params) return productApiService.list(params);
      const content = await productApiService.listAll({ sort: "name,asc" });
      return { content, totalPages: 1, totalElements: content.length };
    },
  });
  const categories = categoryQuery.data ?? [];
  const categoryNames = new Map(categories.map((category) => [category.productCategoryId, category.categoryName]));

  return {
    items: (productQuery.data?.content ?? []).map((product) => mapProduct(product, categoryNames)),
    categories,
    isLoading: productQuery.isPending || categoryQuery.isPending,
    error: productQuery.isError || categoryQuery.isError ? "Không thể tải dữ liệu sản phẩm. Vui lòng thử lại." : null,
    totalPages: productQuery.data?.totalPages ?? 0,
    totalElements: productQuery.data?.totalElements ?? 0,
    reload: () => {
      void productQuery.refetch();
      void categoryQuery.refetch();
    },
  };
}
