import type {
  ApiEnvelope,
  ApiVoucher,
  CreateVoucherRequest,
  SpringPage,
  UpdateVoucherRequest,
  VoucherDisplayStatus,
  VoucherUsagePage,
} from "@/types";
import api from "./api";

interface VoucherListParams {
  status?: VoucherDisplayStatus;
  keyword?: string;
  page: number;
  size: number;
}

export const managerVoucherService = {
  async create(payload: CreateVoucherRequest): Promise<ApiVoucher> {
    const response = await api.post<ApiEnvelope<ApiVoucher>>(
      "/api/v1/manager/vouchers",
      payload,
    );
    return response.data.data;
  },

  async update(id: string, payload: UpdateVoucherRequest): Promise<ApiVoucher> {
    const response = await api.put<ApiEnvelope<ApiVoucher>>(
      `/api/v1/manager/vouchers/${id}`,
      payload,
    );
    return response.data.data;
  },

  async updateStatus(id: string, status: "ACTIVE" | "INACTIVE"): Promise<ApiVoucher> {
    const response = await api.patch<ApiEnvelope<ApiVoucher>>(
      `/api/v1/manager/vouchers/${id}/status`,
      { status },
    );
    return response.data.data;
  },

  async list(params: VoucherListParams): Promise<SpringPage<ApiVoucher>> {
    const response = await api.get<ApiEnvelope<SpringPage<ApiVoucher>>>(
      "/api/v1/manager/vouchers",
      { params },
    );
    return response.data.data;
  },

  async getById(id: string): Promise<ApiVoucher> {
    const response = await api.get<ApiEnvelope<ApiVoucher>>(`/api/v1/manager/vouchers/${id}`);
    return response.data.data;
  },

  async getUsages(id: string, page: number, size: number): Promise<VoucherUsagePage> {
    const response = await api.get<ApiEnvelope<VoucherUsagePage>>(
      `/api/v1/manager/vouchers/${id}/usages`,
      { params: { page, size } },
    );
    return response.data.data;
  },
};
