import type { ApiEnvelope, ApiSupplier, SpringPage, SupplierRequest } from "@/types";
import api from "./api";
import { toPageParams } from "./pageParams";

export interface ListSuppliersParams {
  keyword?: string;
  page?: number;
  size?: number;
  sort?: string;
}

// Note: backend route is `/api/suppliers` — no `/v1`, and not nested under `/api/warehouse/`
// like the other 4 warehouse controllers.
export const supplierApiService = {
  async create(payload: SupplierRequest): Promise<ApiSupplier> {
    const res = await api.post<ApiEnvelope<ApiSupplier>>("/api/suppliers", payload);
    return res.data.data;
  },

  async update(id: string, payload: SupplierRequest): Promise<ApiSupplier> {
    const res = await api.put<ApiEnvelope<ApiSupplier>>(`/api/suppliers/${id}`, payload);
    return res.data.data;
  },

  async get(id: string): Promise<ApiSupplier> {
    const res = await api.get<ApiEnvelope<ApiSupplier>>(`/api/suppliers/${id}`);
    return res.data.data;
  },

  async list(params?: ListSuppliersParams): Promise<SpringPage<ApiSupplier>> {
    const { keyword, ...pageParams } = params ?? {};
    const res = await api.get<ApiEnvelope<SpringPage<ApiSupplier>>>("/api/suppliers", {
      params: { keyword, ...toPageParams(pageParams) },
    });
    return res.data.data;
  },

  async remove(id: string): Promise<void> {
    await api.delete(`/api/suppliers/${id}`);
  },
};
