import type { ApiCustomerAddress, ApiEnvelope, CustomerAddressRequest } from "@/types";
import api from "./api";

/** Customer self-service addresses (`/api/v1/customers/me/addresses`, role CUSTOMER). */
export const customerAddressApiService = {
  async list(): Promise<ApiCustomerAddress[]> {
    const res = await api.get<ApiEnvelope<ApiCustomerAddress[]>>("/api/v1/customers/me/addresses");
    return res.data.data;
  },

  async create(payload: CustomerAddressRequest): Promise<ApiCustomerAddress> {
    const res = await api.post<ApiEnvelope<ApiCustomerAddress>>("/api/v1/customers/me/addresses", payload);
    return res.data.data;
  },

  async update(id: string, payload: CustomerAddressRequest): Promise<ApiCustomerAddress> {
    const res = await api.put<ApiEnvelope<ApiCustomerAddress>>(`/api/v1/customers/me/addresses/${id}`, payload);
    return res.data.data;
  },

  async remove(id: string): Promise<void> {
    await api.delete(`/api/v1/customers/me/addresses/${id}`);
  },

  async setDefault(id: string): Promise<ApiCustomerAddress> {
    const res = await api.patch<ApiEnvelope<ApiCustomerAddress>>(`/api/v1/customers/me/addresses/${id}/default`);
    return res.data.data;
  },
};
