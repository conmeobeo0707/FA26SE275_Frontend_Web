import type {
  ApiEnvelope,
  ApiOrderPaymentMethod,
  ApiRequestQuote,
  ApiRequestQuoteCheckoutPrice,
  ApiRequestQuoteStaffSummary,
  ApiRequestQuoteStatus,
  ApiRequestQuoteSummary,
  MarkOrderedRequest,
  RejectRequestQuoteRequest,
  SpringPage,
} from "@/types";
import api from "./api";
import { toPageParams } from "./pageParams";
import { LIST_PAGE_SIZE } from "@/lib/pagination";

export interface ListRequestQuotesParams {
  status?: ApiRequestQuoteStatus;
  page?: number;
  size?: number;
}

/** Staff/manager wholesale quote endpoints (`/api/v1/staff/request-quotes`, roles STAFF/MANAGER). */
export const requestQuoteService = {
  // Backend sorts by createdAt DESC itself and builds the PageRequest from raw page/size.
  async list(params?: ListRequestQuotesParams): Promise<SpringPage<ApiRequestQuoteSummary>> {
    const { status, ...pageParams } = params ?? {};
    const res = await api.get<ApiEnvelope<SpringPage<ApiRequestQuoteSummary>>>("/api/v1/staff/request-quotes", {
      params: { status, ...toPageParams({ page: 0, size: LIST_PAGE_SIZE, ...pageParams }) },
    });
    return res.data.data;
  },

  async summary(): Promise<ApiRequestQuoteStaffSummary> {
    const res = await api.get<ApiEnvelope<ApiRequestQuoteStaffSummary>>("/api/v1/staff/request-quotes/summary");
    return res.data.data;
  },

  async get(id: string): Promise<ApiRequestQuote> {
    const res = await api.get<ApiEnvelope<ApiRequestQuote>>(`/api/v1/staff/request-quotes/${id}`);
    return res.data.data;
  },

  async orderPricing(id: string, paymentMethod: ApiOrderPaymentMethod): Promise<ApiRequestQuoteCheckoutPrice> {
    const res = await api.get<ApiEnvelope<ApiRequestQuoteCheckoutPrice>>(
      `/api/v1/staff/request-quotes/${id}/order-pricing`,
      { params: { paymentMethod } },
    );
    return res.data.data;
  },

  /** PENDING -> IN_PROGRESS. Rejects with HTTP 409 when someone else already claimed it. */
  async claim(id: string): Promise<ApiRequestQuote> {
    const res = await api.patch<ApiEnvelope<ApiRequestQuote>>(`/api/v1/staff/request-quotes/${id}/claim`);
    return res.data.data;
  },

  /** IN_PROGRESS -> ORDERED. Only the handler or a manager may call it (HTTP 403 otherwise). */
  async markOrdered(id: string, payload?: MarkOrderedRequest): Promise<ApiRequestQuote> {
    const res = await api.patch<ApiEnvelope<ApiRequestQuote>>(`/api/v1/staff/request-quotes/${id}/ordered`, payload);
    return res.data.data;
  },

  /** PENDING|IN_PROGRESS -> REJECTED. While IN_PROGRESS only the handler or a manager may call it. */
  async reject(id: string, payload: RejectRequestQuoteRequest): Promise<ApiRequestQuote> {
    const res = await api.patch<ApiEnvelope<ApiRequestQuote>>(`/api/v1/staff/request-quotes/${id}/reject`, payload);
    return res.data.data;
  },
};
