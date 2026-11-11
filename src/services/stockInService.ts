import type { ApiEnvelope, ApiNoteStatus, ApiStockInDetail, ApiStockInNote, SpringPage, StockInCreateRequest, StockInUpdateRequest } from "@/types";
import api from "./api";
import { toPageParams } from "./pageParams";

export interface ListStockInParams {
  status?: ApiNoteStatus;
  page?: number;
  size?: number;
  sort?: string;
}

// Note: backend route has no `/v1` segment (`/api/warehouse/stock-in`), like the product module.
export const stockInService = {
  async create(payload: StockInCreateRequest): Promise<ApiStockInNote> {
    const res = await api.post<ApiEnvelope<ApiStockInNote>>("/api/warehouse/stock-in", payload);
    return res.data.data;
  },

  async update(id: string, payload: StockInUpdateRequest): Promise<ApiStockInDetail> {
    const res = await api.put<ApiEnvelope<ApiStockInDetail>>(`/api/warehouse/stock-in/${id}`, payload);
    return res.data.data;
  },

  async complete(id: string): Promise<ApiStockInNote> {
    const res = await api.post<ApiEnvelope<ApiStockInNote>>(`/api/warehouse/stock-in/${id}/complete`);
    return res.data.data;
  },

  async cancel(id: string): Promise<ApiStockInNote> {
    const res = await api.post<ApiEnvelope<ApiStockInNote>>(`/api/warehouse/stock-in/${id}/cancel`);
    return res.data.data;
  },

  async list(params?: ListStockInParams): Promise<SpringPage<ApiStockInNote>> {
    const { status, ...pageParams } = params ?? {};
    const res = await api.get<ApiEnvelope<SpringPage<ApiStockInNote>>>("/api/warehouse/stock-in", {
      params: { status, ...toPageParams(pageParams) },
    });
    return res.data.data;
  },

  async get(id: string): Promise<ApiStockInDetail> {
    const res = await api.get<ApiEnvelope<ApiStockInDetail>>(`/api/warehouse/stock-in/${id}`);
    return res.data.data;
  },
};
