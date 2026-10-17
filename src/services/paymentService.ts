import type { ApiEnvelope, ApiPayosLink } from "@/types";
import api from "./api";

/** `/api/v1/payments` — PayOS checkout-link creation for a given order. */
export const paymentService = {
  async createPayosLink(orderId: string): Promise<ApiPayosLink> {
    const res = await api.post<ApiEnvelope<ApiPayosLink>>(`/api/v1/payments/orders/${orderId}/payos-link`);
    return res.data.data;
  },
};
