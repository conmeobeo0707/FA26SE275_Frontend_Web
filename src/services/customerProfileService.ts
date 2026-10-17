import type { ApiEnvelope, CustomerProfile, UpdateCustomerHobbiesRequest, UpdateCustomerProfileRequest } from "@/types";
import api from "./api";

export const customerProfileService = {
  async getMe(): Promise<CustomerProfile> {
    const res = await api.get<ApiEnvelope<CustomerProfile>>("/api/v1/customers/me");
    return res.data.data;
  },

  async updateMe(payload: UpdateCustomerProfileRequest): Promise<CustomerProfile> {
    const res = await api.put<ApiEnvelope<CustomerProfile>>("/api/v1/customers/me", payload);
    return res.data.data;
  },

  async updateHobbies(payload: UpdateCustomerHobbiesRequest): Promise<CustomerProfile> {
    const res = await api.put<ApiEnvelope<CustomerProfile>>("/api/v1/customers/me/hobbies", payload);
    return res.data.data;
  },
};
