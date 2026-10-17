import type { ApiEnvelope, ApiProduct, ComboItemRequest, ProductUpsertRequest, SpringPage, UnitPriceHistory } from "@/types";
import api from "./api";

export interface ListProductsParams {
  categoryId?: string;
  brand?: string;
  page?: number;
  size?: number;
  sort?: string;
}

// Note: backend route has no `/v1` segment (`/api/products`), unlike every other module.
export const productApiService = {
  async create(payload: ProductUpsertRequest): Promise<ApiProduct> {
    const res = await api.post<ApiEnvelope<ApiProduct>>("/api/products", payload);
    return res.data.data;
  },

  async update(productId: string, payload: ProductUpsertRequest): Promise<ApiProduct> {
    const res = await api.put<ApiEnvelope<ApiProduct>>(`/api/products/${productId}`, payload);
    return res.data.data;
  },

  async get(productId: string): Promise<ApiProduct> {
    const res = await api.get<ApiEnvelope<ApiProduct>>(`/api/products/${productId}`);
    return res.data.data;
  },

  async list(params?: ListProductsParams): Promise<SpringPage<ApiProduct>> {
    const res = await api.get<ApiEnvelope<SpringPage<ApiProduct>>>("/api/products", { params });
    return res.data.data;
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

  async getComboStock(productId: string): Promise<number> {
    const res = await api.get<ApiEnvelope<number>>(`/api/products/${productId}/combo-stock`);
    return res.data.data;
  },
};
