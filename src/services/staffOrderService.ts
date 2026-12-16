import axios from "axios";
import type {
  ApiEnvelope,
  ApiOrder,
  ApiOrderHistory,
  ApiOrderPaymentMethod,
  ApiOrderStatus,
  ApiOrderSummary,
  ApiRequestQuoteCheckoutPrice,
  ApiShippingRate,
  CancelOrderRequest,
  OrderStatusSummary,
  QuoteShippingRatesRequest,
  RevenuePeriodType,
  RevenueReportResponse,
  SpringPage,
  StaffCreateOrderRequest,
  UpdateOrderStatusRequest,
} from "@/types";
import api from "./api";
import { toPageParams } from "./pageParams";

export function readChangedQuotePrice(error: unknown): ApiRequestQuoteCheckoutPrice | undefined {
  if (!axios.isAxiosError<ApiEnvelope<ApiRequestQuoteCheckoutPrice> & { code?: string }>(error) ||
      error.response?.status !== 409 || error.response.data.code !== "REQUEST_QUOTE_PRICE_CHANGED") return undefined;
  return error.response.data.data;
}

export interface ListStaffOrdersParams {
  status?: ApiOrderStatus;
  paymentMethod?: ApiOrderPaymentMethod;
  page?: number;
  size?: number;
  sort?: string;
}

export interface RevenueReportParams {
  type: RevenuePeriodType;
  from?: string;
  to?: string;
}

/** Staff/manager-facing order endpoints (`/api/v1/staff/orders`, roles MANAGER/STAFF). */
export const staffOrderService = {
  async create(payload: StaffCreateOrderRequest): Promise<ApiOrder> {
    const res = await api.post<ApiEnvelope<ApiOrder>>("/api/v1/staff/orders", payload);
    return res.data.data;
  },

  async quoteShippingRates(payload: QuoteShippingRatesRequest): Promise<ApiShippingRate[]> {
    const res = await api.post<ApiEnvelope<ApiShippingRate[]>>("/api/v1/staff/orders/quote-shipping-rates", payload);
    return res.data.data;
  },

  async list(params?: ListStaffOrdersParams): Promise<SpringPage<ApiOrderSummary>> {
    const { status, paymentMethod, ...pageParams } = params ?? {};
    const res = await api.get<ApiEnvelope<SpringPage<ApiOrderSummary>>>("/api/v1/staff/orders", {
      params: { status, paymentMethod, ...toPageParams(pageParams) },
    });
    return res.data.data;
  },

  async revenueReport(params: RevenueReportParams): Promise<RevenueReportResponse> {
    const res = await api.get<ApiEnvelope<RevenueReportResponse>>("/api/v1/staff/orders/revenue", { params });
    return res.data.data;
  },

  async summary(): Promise<OrderStatusSummary> {
    const res = await api.get<ApiEnvelope<OrderStatusSummary>>("/api/v1/staff/orders/summary");
    return res.data.data;
  },

  async get(id: string): Promise<ApiOrder> {
    const res = await api.get<ApiEnvelope<ApiOrder>>(`/api/v1/staff/orders/${id}`);
    return res.data.data;
  },

  /** Status timeline of one order, as recorded by the BE (MANAGER, STAFF). */
  async history(id: string): Promise<ApiOrderHistory[]> {
    const res = await api.get<ApiEnvelope<ApiOrderHistory[]>>(`/api/v1/staff/orders/${id}/history`);
    return res.data.data;
  },

  async updateStatus(id: string, payload: UpdateOrderStatusRequest): Promise<ApiOrder> {
    const res = await api.patch<ApiEnvelope<ApiOrder>>(`/api/v1/staff/orders/${id}/status`, payload);
    return res.data.data;
  },

  async cancel(id: string, payload?: CancelOrderRequest): Promise<ApiOrder> {
    const res = await api.patch<ApiEnvelope<ApiOrder>>(`/api/v1/staff/orders/${id}/cancel`, payload);
    return res.data.data;
  },
};
