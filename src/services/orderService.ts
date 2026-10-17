import type { ApiEnvelope, ApiOrder, ApiOrderStatus, ApiOrderSummary, ApiOrderTracking, CancelOrderRequest, CreateOrderRequest, SpringPage } from "@/types";
import api from "./api";
import { toPageParams } from "./pageParams";

export interface ListMyOrdersParams {
  status?: ApiOrderStatus;
  page?: number;
  size?: number;
  sort?: string;
}

/** Customer-facing order endpoints (`/api/v1/orders`, role CUSTOMER). */
export const orderService = {
  async create(payload: CreateOrderRequest): Promise<ApiOrder> {
    const res = await api.post<ApiEnvelope<ApiOrder>>("/api/v1/orders", payload);
    return res.data.data;
  },

  async listMine(params?: ListMyOrdersParams): Promise<SpringPage<ApiOrderSummary>> {
    const { status, ...pageParams } = params ?? {};
    const res = await api.get<ApiEnvelope<SpringPage<ApiOrderSummary>>>("/api/v1/orders/me", {
      params: { status, ...toPageParams(pageParams) },
    });
    return res.data.data;
  },

  async get(id: string): Promise<ApiOrder> {
    const res = await api.get<ApiEnvelope<ApiOrder>>(`/api/v1/orders/${id}`);
    return res.data.data;
  },

  async tracking(id: string): Promise<ApiOrderTracking> {
    const res = await api.get<ApiEnvelope<ApiOrderTracking>>(`/api/v1/orders/${id}/tracking`);
    return res.data.data;
  },

  async cancel(id: string, payload?: CancelOrderRequest): Promise<ApiOrder> {
    const res = await api.patch<ApiEnvelope<ApiOrder>>(`/api/v1/orders/${id}/cancel`, payload);
    return res.data.data;
  },

  async confirmReceived(id: string): Promise<ApiOrder> {
    const res = await api.patch<ApiEnvelope<ApiOrder>>(`/api/v1/orders/${id}/confirm-received`);
    return res.data.data;
  },
};
