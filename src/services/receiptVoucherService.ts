import type {
  ApiEnvelope,
  ApiReceiptVoucher,
  CreateReceiptVoucherRequest,
  PageParams,
  ReceiptVoucherSummary,
  SpringPage,
} from "@/types";
import api from "./api";
import { toPageParams } from "./pageParams";

export const receiptVoucherService = {
  async create(payload: CreateReceiptVoucherRequest): Promise<ApiReceiptVoucher> {
    const res = await api.post<ApiEnvelope<ApiReceiptVoucher>>("/api/v1/receipt-vouchers", payload);
    return res.data.data;
  },

  async get(id: string): Promise<ApiReceiptVoucher> {
    const res = await api.get<ApiEnvelope<ApiReceiptVoucher>>(`/api/v1/receipt-vouchers/${id}`);
    return res.data.data;
  },

  // Note: backend sorts by createdAt DESC server-side and doesn't accept a `sort` param.
  // `page` is ALWAYS sent explicitly: the backend's `defaultValue = " 0"` (leading space) makes an
  // omitted `page` fail number parsing (BE anomaly 13).
  async list(categoryId?: string, params?: PageParams): Promise<SpringPage<ApiReceiptVoucher>> {
    const { page = 0, size = 10 } = params ?? {};
    const res = await api.get<ApiEnvelope<SpringPage<ApiReceiptVoucher>>>("/api/v1/receipt-vouchers", {
      params: { categoryId, ...toPageParams({ page, size }) },
    });
    return res.data.data;
  },

  /** Stat-card snapshot, no time filter. See `RECEIPT_VOUCHER_SUMMARY_API_SPEC.md`. */
  async summary(): Promise<ReceiptVoucherSummary> {
    const res = await api.get<ApiEnvelope<ReceiptVoucherSummary>>("/api/v1/receipt-vouchers/summary");
    return res.data.data;
  },
};
