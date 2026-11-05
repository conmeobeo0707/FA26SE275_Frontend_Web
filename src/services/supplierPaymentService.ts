import type {
  ApiEnvelope,
  ApiSupplierPayment,
  ApiSupplierPaymentDetail,
  PageParams,
  SpringPage,
  SupplierPaymentCreateRequest,
} from "@/types";
import api from "./api";
import { toPageParams } from "./pageParams";

// Note: backend route is `/api/suppliers/{supplierId}/payments` — no `/v1`.
export const supplierPaymentService = {
  /** `amount` must equal the sum of `details[].amount`; each allocation may not exceed that note's remaining debt. */
  async create(supplierId: string, payload: SupplierPaymentCreateRequest): Promise<ApiSupplierPaymentDetail> {
    const res = await api.post<ApiEnvelope<ApiSupplierPaymentDetail>>(`/api/suppliers/${supplierId}/payments`, payload);
    return res.data.data;
  },

  async list(supplierId: string, params?: PageParams): Promise<SpringPage<ApiSupplierPayment>> {
    const res = await api.get<ApiEnvelope<SpringPage<ApiSupplierPayment>>>(`/api/suppliers/${supplierId}/payments`, {
      params: toPageParams(params),
    });
    return res.data.data;
  },

  async get(supplierId: string, paymentId: string): Promise<ApiSupplierPaymentDetail> {
    const res = await api.get<ApiEnvelope<ApiSupplierPaymentDetail>>(`/api/suppliers/${supplierId}/payments/${paymentId}`);
    return res.data.data;
  },
};
