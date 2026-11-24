import type {
  AdminCustomerResponse,
  AdminUpdateCustomerRequest,
  ApiEnvelope,
  UpdateAccountStatusRequest,
} from "@/types";
import api from "./api";

export const adminCustomerService = {
  async list(): Promise<AdminCustomerResponse[]> {
    const res = await api.get<ApiEnvelope<AdminCustomerResponse[]>>("/api/v1/admin/customers");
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
