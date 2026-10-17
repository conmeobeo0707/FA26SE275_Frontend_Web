import type { ApiEnvelope, ApiProductCategory, ProductCategoryRequest } from "@/types";
import api from "./api";

// Note: backend route has no `/v1` segment (`/api/product-categories`), unlike every other module.
export const productCategoryService = {
  async list(): Promise<ApiProductCategory[]> {
    const res = await api.get<ApiEnvelope<ApiProductCategory[]>>("/api/product-categories");
    return res.data.data;
  },

  async create(payload: ProductCategoryRequest): Promise<ApiProductCategory> {
    const res = await api.post<ApiEnvelope<ApiProductCategory>>("/api/product-categories", payload);
    return res.data.data;
  },

  async update(id: string, payload: ProductCategoryRequest): Promise<ApiProductCategory> {
    const res = await api.put<ApiEnvelope<ApiProductCategory>>(`/api/product-categories/${id}`, payload);
    return res.data.data;
  },

  async remove(id: string): Promise<void> {
    await api.delete(`/api/product-categories/${id}`);
  },
};
