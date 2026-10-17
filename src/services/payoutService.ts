import type { PayoutRejectRequest, PayoutRequest, PayoutResponse } from "@/types";
import api from "./api";

// PayoutController returns the raw PayoutResponse, not wrapped in ApiEnvelope.
export const payoutService = {
  async request(storeId: string, payload: PayoutRequest): Promise<PayoutResponse> {
    const res = await api.post<PayoutResponse>(`/api/v1/payouts/stores/${storeId}`, payload);
    return res.data;
  },

  async approve(payoutId: string): Promise<PayoutResponse> {
    const res = await api.put<PayoutResponse>(`/api/v1/payouts/${payoutId}/approve`);
    return res.data;
  },

  async reject(payoutId: string, payload: PayoutRejectRequest): Promise<PayoutResponse> {
    const res = await api.put<PayoutResponse>(`/api/v1/payouts/${payoutId}/reject`, payload);
    return res.data;
  },
};
