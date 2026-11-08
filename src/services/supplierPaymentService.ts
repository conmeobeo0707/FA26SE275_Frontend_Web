import type {
  ApiEnvelope,
  ApiSupplierPayment,
  ApiSupplierPaymentDetail,
  SpringPage,
  SupplierPaymentCreateRequest,
} from "@/types";
import api from "./api";
import { toPageParams } from "./pageParams";

export interface ListSupplierPaymentsParams {
  page?: number;
  size?: number;
  sort?: string;
}

export const supplierPaymentService = {
  async create(supplierId: string, payload: SupplierPaymentCreateRequest): Promise<ApiSupplierPaymentDetail> {
    const res = await api.post<ApiEnvelope<ApiSupplierPaymentDetail>>(
      `/api/suppliers/${supplierId}/payments`,
      payload,
    );
    return res.data.data;
  },

  async list(supplierId: string, params?: ListSupplierPaymentsParams): Promise<SpringPage<ApiSupplierPayment>> {
    const res = await api.get<ApiEnvelope<SpringPage<ApiSupplierPayment>>>(
      `/api/suppliers/${supplierId}/payments`,
      { params: toPageParams(params) },
    );
    return res.data.data;
  },

  async get(supplierId: string, paymentId: string): Promise<ApiSupplierPaymentDetail> {
    const res = await api.get<ApiEnvelope<ApiSupplierPaymentDetail>>(
      `/api/suppliers/${supplierId}/payments/${paymentId}`,
    );
    return res.data.data;
  },
};
