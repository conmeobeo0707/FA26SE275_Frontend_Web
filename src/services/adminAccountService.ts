import type {
  ApiEnvelope,
  CreateStaffAccountRequest,
  StaffAccount,
  UpdateAccountStatusRequest,
  UpdateStaffAccountRequest,
} from "@/types";
import api from "./api";

export const adminAccountService = {
  async list(): Promise<StaffAccount[]> {
    const res = await api.get<ApiEnvelope<StaffAccount[]>>("/api/v1/admin/accounts");
    return res.data.data;
  },

  async get(id: string): Promise<StaffAccount> {
    const res = await api.get<ApiEnvelope<StaffAccount>>(`/api/v1/admin/accounts/${id}`);
    return res.data.data;
  },

  async create(payload: CreateStaffAccountRequest): Promise<StaffAccount> {
    const res = await api.post<ApiEnvelope<StaffAccount>>("/api/v1/admin/accounts", payload);
    return res.data.data;
  },

  async update(id: string, payload: UpdateStaffAccountRequest): Promise<StaffAccount> {
    const res = await api.put<ApiEnvelope<StaffAccount>>(`/api/v1/admin/accounts/${id}`, payload);
    return res.data.data;
  },

  async setStatus(id: string, payload: UpdateAccountStatusRequest): Promise<StaffAccount> {
    const res = await api.patch<ApiEnvelope<StaffAccount>>(`/api/v1/admin/accounts/${id}/status`, payload);
    return res.data.data;
  },
};
