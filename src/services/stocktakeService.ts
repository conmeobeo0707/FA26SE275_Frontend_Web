import type {
  ApiEnvelope,
  ApiStocktakeDetail,
  ApiStocktakeNote,
  ApiStocktakeStatus,
  SpringPage,
  StocktakeCountRequest,
  StocktakeCreateRequest,
} from "@/types";
import api from "./api";
import { toPageParams } from "./pageParams";

export interface ListStocktakesParams {
  status?: ApiStocktakeStatus;
  page?: number;
  size?: number;
  sort?: string;
}

// Note: backend route has no `/v1` segment (`/api/warehouse/stocktakes`), like the product module.
export const stocktakeService = {
  async create(payload: StocktakeCreateRequest): Promise<ApiStocktakeDetail> {
    const res = await api.post<ApiEnvelope<ApiStocktakeDetail>>("/api/warehouse/stocktakes", payload);
    return res.data.data;
  },

  async submitCounts(noteId: string, payload: StocktakeCountRequest): Promise<ApiStocktakeDetail> {
    const res = await api.put<ApiEnvelope<ApiStocktakeDetail>>(`/api/warehouse/stocktakes/${noteId}/counts`, payload);
    return res.data.data;
  },

  async complete(noteId: string): Promise<ApiStocktakeDetail> {
    const res = await api.post<ApiEnvelope<ApiStocktakeDetail>>(`/api/warehouse/stocktakes/${noteId}/complete`);
    return res.data.data;
  },

  // Note: unlike create/submitCounts/complete, cancel returns the bare note, not the detail response.
  async cancel(noteId: string): Promise<ApiStocktakeNote> {
    const res = await api.post<ApiEnvelope<ApiStocktakeNote>>(`/api/warehouse/stocktakes/${noteId}/cancel`);
    return res.data.data;
  },

  async list(params?: ListStocktakesParams): Promise<SpringPage<ApiStocktakeNote>> {
    const { status, ...pageParams } = params ?? {};
    const res = await api.get<ApiEnvelope<SpringPage<ApiStocktakeNote>>>("/api/warehouse/stocktakes", {
      params: { status, ...toPageParams(pageParams) },
    });
    return res.data.data;
  },

  async get(noteId: string): Promise<ApiStocktakeDetail> {
    const res = await api.get<ApiEnvelope<ApiStocktakeDetail>>(`/api/warehouse/stocktakes/${noteId}`);
    return res.data.data;
  },
};
