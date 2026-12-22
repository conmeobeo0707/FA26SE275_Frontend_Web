import type {
  ApiEnvelope,
  ApiShippingRate,
  ApiSupportRequest,
  ApiSupportRequestStatus,
  CreateReplacementRequest,
  PageParams,
  SpringPage,
} from "@/types";
import api from "./api";
import { toPageParams } from "./pageParams";

const BASE = "/api/v1/support-requests";

/**
 * Refunds and complaints, manager side (`StaffSupportRequestController`, MANAGER only — STAFF gets 403).
 * Every action but `claim` needs an IN_PROGRESS request claimed by the caller: 409 `SUPPORT_REQUEST_NOT_PENDING` (claim) or `SUPPORT_REQUEST_NOT_IN_PROGRESS` /
 * 403 `NOT_CLAIMED_BY_YOU` otherwise. There is no endpoint to release a claim.
 */
export const supportRequestService = {
  /** The BE has no default sort, so always pass one. */
  async list(params: PageParams & { status?: ApiSupportRequestStatus }): Promise<SpringPage<ApiSupportRequest>> {
    const { status, ...page } = params;
    const res = await api.get<ApiEnvelope<SpringPage<ApiSupportRequest>>>(BASE, {
      params: { status, ...toPageParams(page) },
    });
    return res.data.data;
  },

  /** 404 `SUPPORT_REQUEST_NOT_FOUND` when it doesn't exist. */
  async get(id: string): Promise<ApiSupportRequest> {
    const res = await api.get<ApiEnvelope<ApiSupportRequest>>(`${BASE}/${id}`);
    return res.data.data;
  },

  /** PENDING → IN_PROGRESS, for good: only the caller can finish it afterwards. */
  async claim(id: string): Promise<ApiSupportRequest> {
    const res = await api.patch<ApiEnvelope<ApiSupportRequest>>(`${BASE}/${id}/claim`);
    return res.data.data;
  },

  /** `reason` ≤ 500 characters. */
  async reject(id: string, reason: string): Promise<ApiSupportRequest> {
    const res = await api.patch<ApiEnvelope<ApiSupportRequest>>(`${BASE}/${id}/reject`, { reason });
    return res.data.data;
  },

  /** LATE_DELIVERY only; `responseText` ≤ 1000 characters. Completes the request. */
  async reply(id: string, responseText: string): Promise<ApiSupportRequest> {
    const res = await api.patch<ApiEnvelope<ApiSupportRequest>>(`${BASE}/${id}/reply`, { responseText });
    return res.data.data;
  },

  /** Uploads the bank-transfer photo (JPG/PNG/WEBP, ≤ 5 MB) and returns its URL. */
  async uploadProof(file: File, onProgress?: (percent: number) => void): Promise<string> {
    const formData = new FormData();
    formData.append("file", file);
    const res = await api.post<ApiEnvelope<string>>(`${BASE}/proofs`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
      onUploadProgress: (event) => onProgress?.(event.total ? Math.round((event.loaded / event.total) * 100) : 0),
    });
    return res.data.data;
  },

  /**
   * REFUND only. Records a transfer made by hand and creates the expense voucher; it moves no money.
   * 404 `SYSTEM_EXPENSE_CATEGORY_MISSING` (before BE round 3: `EXPENSE_CATEGORY_NOT_FOUND`) while there is no REFUND expense category.
   */
  async completeRefund(id: string, proofImageUrl: string): Promise<ApiSupportRequest> {
    const res = await api.patch<ApiEnvelope<ApiSupportRequest>>(`${BASE}/${id}/complete`, { proofImageUrl });
    return res.data.data;
  },

  /** MISSING_ITEM only: live rates to ship the missing items to the original address. */
  async replacementRates(id: string): Promise<ApiShippingRate[]> {
    const res = await api.get<ApiEnvelope<ApiShippingRate[]>>(`${BASE}/${id}/shipping-rates`);
    return res.data.data;
  },

  /** MISSING_ITEM only. 400 `SHIPPING_RATE_NOT_FOUND` (rates moved) / `INSUFFICIENT_STOCK` (LOST, DAMAGED). */
  async createReplacement(id: string, payload: CreateReplacementRequest): Promise<ApiSupportRequest> {
    const res = await api.post<ApiEnvelope<ApiSupportRequest>>(`${BASE}/${id}/replacement`, payload);
    return res.data.data;
  },
};
