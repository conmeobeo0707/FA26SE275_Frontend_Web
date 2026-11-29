import type {
  ApiEnvelope,
  ApiNoteStatus,
  ApiStockOutDetail,
  ApiStockOutNote,
  ApiStockOutType,
  SpringPage,
  StockOutCreateRequest,
} from "@/types";
import api from "./api";
import { toPageParams } from "./pageParams";

export interface ListStockOutParams {
  status?: ApiNoteStatus;
  keyword?: string;
  type?: ApiStockOutType;
  page?: number;
  size?: number;
  sort?: string;
}

// Note: backend route has no `/v1` segment (`/api/warehouse/stock-out`), like the product module.
export const stockOutService = {
  async create(payload: StockOutCreateRequest): Promise<ApiStockOutNote> {
    const res = await api.post<ApiEnvelope<ApiStockOutNote>>("/api/warehouse/stock-out", payload);
    return res.data.data;
  },

  async approve(id: string): Promise<ApiStockOutNote> {
    const res = await api.post<ApiEnvelope<ApiStockOutNote>>(`/api/warehouse/stock-out/${id}/approve`);
    return res.data.data;
  },

  async start(id: string): Promise<ApiStockOutNote> {
    const res = await api.post<ApiEnvelope<ApiStockOutNote>>(`/api/warehouse/stock-out/${id}/start`);
    return res.data.data;
  },

  async complete(id: string): Promise<ApiStockOutNote> {
    const res = await api.post<ApiEnvelope<ApiStockOutNote>>(`/api/warehouse/stock-out/${id}/complete`);
    return res.data.data;
  },

  async createStocktakeDisposal(noteId: string): Promise<ApiStockOutNote> {
    const res = await api.post<ApiEnvelope<ApiStockOutNote>>(`/api/warehouse/stock-out/stocktakes/${noteId}`);
    return res.data.data;
  },

  async cancel(id: string, reason: string): Promise<ApiStockOutNote> {
    const res = await api.post<ApiEnvelope<ApiStockOutNote>>(`/api/warehouse/stock-out/${id}/cancel`, { reason });
    return res.data.data;
  },

  async pendingExpiredLotDisposals(): Promise<{ lotId: string; code: string }[]> {
    const res = await api.get<ApiEnvelope<{ lotId: string; code: string }[]>>("/api/warehouse/stock-out/expired-lots/pending");
    return res.data.data;
  },

  async disposeExpiredLot(lotId: string): Promise<ApiStockOutNote> {
    const res = await api.post<ApiEnvelope<ApiStockOutNote>>(`/api/warehouse/stock-out/expired-lots/${lotId}/dispose`);
    return res.data.data;
  },

  async list(params?: ListStockOutParams): Promise<SpringPage<ApiStockOutNote>> {
    const { status, keyword, type, ...pageParams } = params ?? {};
    const res = await api.get<ApiEnvelope<SpringPage<ApiStockOutNote>>>("/api/warehouse/stock-out", {
      params: { status, keyword, type, ...toPageParams(pageParams) },
    });
    return res.data.data;
  },

  async get(id: string): Promise<ApiStockOutDetail> {
    const res = await api.get<ApiEnvelope<ApiStockOutDetail>>(`/api/warehouse/stock-out/${id}`);
    return res.data.data;
  },
};
