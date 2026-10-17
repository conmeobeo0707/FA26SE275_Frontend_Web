import type { ApiEnvelope, PageParams, SpringPage, TopUpRequest, TopUpResponse, TopUpTransaction } from "@/types";
import api from "./api";
import { toPageParams } from "./pageParams";

export const topUpService = {
  async create(storeId: string, payload: TopUpRequest): Promise<TopUpResponse> {
    const res = await api.post<ApiEnvelope<TopUpResponse>>(
      `/api/v1/payment/${storeId}/topup-transactions`,
      payload,
    );
    return res.data.data;
  },

  async list(storeId: string, params?: PageParams): Promise<SpringPage<TopUpTransaction>> {
    const res = await api.get<ApiEnvelope<SpringPage<TopUpTransaction>>>(
      `/api/v1/payment/${storeId}/topup-transactions`,
      { params: toPageParams(params) },
    );
    return res.data.data;
  },

  async get(storeId: string, topUpId: string): Promise<TopUpTransaction> {
    const res = await api.get<ApiEnvelope<TopUpTransaction>>(
      `/api/v1/payment/${storeId}/topup-transactions/${topUpId}`,
    );
    return res.data.data;
  },
};
