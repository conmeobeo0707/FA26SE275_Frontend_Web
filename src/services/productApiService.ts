import type { ApiEnvelope, ApiProduct, ApiProductStatus, ComboItemRequest, LowStockAlertSummary, ProductUpsertRequest, SpringPage, UnitPriceHistory } from "@/types";
import api from "./api";

export interface ListProductsParams {
  categoryId?: string;
  brand?: string;
  name?: string;
  keyword?: string;
  status?: ApiProductStatus;
  page?: number;
  size?: number;
  sort?: string;
}

async function fetchProductPage(params?: ListProductsParams): Promise<SpringPage<ApiProduct>> {
  const res = await api.get<ApiEnvelope<SpringPage<ApiProduct>>>("/api/products", { params });
  return res.data.data;
}

// Note: backend route has no `/v1` segment (`/api/products`), unlike every other module.
export const productApiService = {
  async create(payload: ProductUpsertRequest): Promise<ApiProduct> {
    const res = await api.post<ApiEnvelope<ApiProduct>>("/api/products", payload);
    return res.data.data;
  },

  async update(productId: string, payload: Omit<ProductUpsertRequest, "units"> & Partial<Pick<ProductUpsertRequest, "units">>): Promise<ApiProduct> {
    const res = await api.put<ApiEnvelope<ApiProduct>>(`/api/products/${productId}`, payload);
    return res.data.data;
  },

  async get(productId: string): Promise<ApiProduct> {
    const res = await api.get<ApiEnvelope<ApiProduct>>(`/api/products/${productId}`);
    return res.data.data;
  },

  async list(params?: ListProductsParams): Promise<SpringPage<ApiProduct>> {
    return fetchProductPage(params);
  },

  async listAll(params?: Omit<ListProductsParams, "page" | "size">): Promise<ApiProduct[]> {
    const firstPage = await fetchProductPage({ ...params, page: 0, size: 100 });
    if (firstPage.totalPages <= 1) return firstPage.content;
    const laterPages = await Promise.all(
      Array.from({ length: firstPage.totalPages - 1 }, (_, index) =>
        fetchProductPage({ ...params, page: index + 1, size: 100 }),
      ),
    );
    return [firstPage, ...laterPages].flatMap((page) => page.content);
  },

  async deactivate(productId: string): Promise<void> {
    await api.delete(`/api/products/${productId}`);
  },

  async priceHistory(productId: string, unitId: string): Promise<UnitPriceHistory[]> {
    const res = await api.get<ApiEnvelope<UnitPriceHistory[]>>(
      `/api/products/${productId}/units/${unitId}/price-history`,
    );
    return res.data.data;
  },

  async setComboItems(productId: string, items: ComboItemRequest[]): Promise<ComboItemRequest[]> {
    const res = await api.put<ApiEnvelope<ComboItemRequest[]>>(`/api/products/${productId}/combo-items`, items);
    return res.data.data;
  },

  async getComboItems(productId: string): Promise<ComboItemRequest[]> {
    const res = await api.get<ApiEnvelope<ComboItemRequest[]>>(`/api/products/${productId}/combo-items`);
    return res.data.data;
  },

  async getComboStock(productId: string): Promise<number> {
    const res = await api.get<ApiEnvelope<number>>(`/api/products/${productId}/combo-stock`);
    return res.data.data;
  },

  async sendLowStockAlerts(): Promise<LowStockAlertSummary> {
    const res = await api.post<ApiEnvelope<LowStockAlertSummary>>("/api/products/low-stock/alerts");
    return res.data.data;
  },
};
