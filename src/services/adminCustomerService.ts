import type {
  AccountStatus,
  AdminCustomerResponse,
  AdminUpdateCustomerRequest,
  ApiEnvelope,
  SpringPage,
  UpdateAccountStatusRequest,
} from "@/types";
import api from "./api";

export interface ListCustomersParams {
  status?: AccountStatus;
  search?: string;
  page?: number;
  size?: number;
  /** Spring `sort`, e.g. `"createdAt,desc"`. */
  sort?: string;
}

export const adminCustomerService = {
  async list(params: ListCustomersParams = {}): Promise<SpringPage<AdminCustomerResponse>> {
    const res = await api.get<ApiEnvelope<SpringPage<AdminCustomerResponse>>>("/api/v1/admin/customers", { params });
    return res.data.data;
  },

  async update(customerId: string, payload: AdminUpdateCustomerRequest): Promise<AdminCustomerResponse> {
    const res = await api.put<ApiEnvelope<AdminCustomerResponse>>(`/api/v1/admin/customers/${customerId}`, payload);
    return res.data.data;
  },

  async setStatus(customerId: string, payload: UpdateAccountStatusRequest): Promise<AdminCustomerResponse> {
    const res = await api.patch<ApiEnvelope<AdminCustomerResponse>>(
      `/api/v1/admin/customers/${customerId}/status`,
      payload,
    );
    return res.data.data;
  },
};
