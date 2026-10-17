import type { ApiCustomerAddress, ApiEnvelope } from "@/types";
import api from "./api";

/** Staff/manager read-only lookup of a customer's addresses (`/api/v1/staff/customers/{customerId}/addresses`). */
export const staffCustomerAddressService = {
  async list(customerId: string): Promise<ApiCustomerAddress[]> {
    const res = await api.get<ApiEnvelope<ApiCustomerAddress[]>>(`/api/v1/staff/customers/${customerId}/addresses`);
    return res.data.data;
  },
};
