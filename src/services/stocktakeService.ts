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
  keyword?: string;
  page?: number;
  size?: number;
  sort?: string;
}

/** An ACTIVE staff member the manager can assign a stocktake to (`GET /stocktakes/assignees`). */
export interface StocktakeAssignee {
  userId: string;
  fullName: string;
  /** Tells apart staff with the same name. */
  email: string | null;
  phoneNumber: string | null;
  /** Stocktakes this person still has to work on (ASSIGNED + PENDING_DISPOSAL). */
  openStocktakeCount: number;
}


// Note: backend route has no `/v1` segment (`/api/warehouse/stocktakes`), like the product module.
export const stocktakeService = {
  async assignees(): Promise<StocktakeAssignee[]> {
    const res = await api.get<ApiEnvelope<StocktakeAssignee[]>>("/api/warehouse/stocktakes/assignees");
    return res.data.data;
  },

  async assign(noteId: string, staffId: string): Promise<ApiStocktakeDetail> {
    const res = await api.put<ApiEnvelope<ApiStocktakeDetail>>(`/api/warehouse/stocktakes/${noteId}/assignee/${staffId}`);
    return res.data.data;
  },

  async create(payload: StocktakeCreateRequest): Promise<ApiStocktakeDetail> {
    const res = await api.post<ApiEnvelope<ApiStocktakeDetail>>("/api/warehouse/stocktakes", payload);
    return res.data.data;
  },

  async submitCounts(noteId: string, payload: StocktakeCountRequest): Promise<ApiStocktakeDetail> {
    const res = await api.put<ApiEnvelope<ApiStocktakeDetail>>(`/api/warehouse/stocktakes/${noteId}/counts`, payload);
    return res.data.data;
  },

  async complete(noteId: string, payload: StocktakeCountRequest): Promise<ApiStocktakeDetail> {
    const res = await api.post<ApiEnvelope<ApiStocktakeDetail>>(`/api/warehouse/stocktakes/${noteId}/complete`, payload);
    return res.data.data;
  },

  async approve(noteId: string): Promise<ApiStocktakeDetail> {
    const res = await api.post<ApiEnvelope<ApiStocktakeDetail>>(`/api/warehouse/stocktakes/${noteId}/approve`);
    return res.data.data;
  },

  async returnForCorrection(noteId: string, reason: string): Promise<ApiStocktakeDetail> {
    const res = await api.post<ApiEnvelope<ApiStocktakeDetail>>(`/api/warehouse/stocktakes/${noteId}/return`, { reason });
    return res.data.data;
  },

  // Note: unlike create/submitCounts/complete, cancel returns the bare note, not the detail response.
  async cancel(noteId: string): Promise<ApiStocktakeNote> {
    const res = await api.post<ApiEnvelope<ApiStocktakeNote>>(`/api/warehouse/stocktakes/${noteId}/cancel`);
    return res.data.data;
  },

  async list(params?: ListStocktakesParams): Promise<SpringPage<ApiStocktakeNote>> {
    const { status, keyword, ...pageParams } = params ?? {};
    const res = await api.get<ApiEnvelope<SpringPage<ApiStocktakeNote>>>("/api/warehouse/stocktakes", {
      params: { status, keyword, ...toPageParams(pageParams) },
    });
    return res.data.data;
  },

  async get(noteId: string): Promise<ApiStocktakeDetail> {
    const res = await api.get<ApiEnvelope<ApiStocktakeDetail>>(`/api/warehouse/stocktakes/${noteId}`);
    return res.data.data;
  },
};
