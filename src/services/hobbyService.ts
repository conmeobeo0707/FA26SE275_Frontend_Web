import type { ApiEnvelope, Hobby, SaveHobbyRequest, UpdateHobbyActiveRequest } from "@/types";
import api from "./api";

/** Public/customer-facing endpoint: active hobbies only. */
export const hobbyService = {
  async list(): Promise<Hobby[]> {
    const res = await api.get<ApiEnvelope<Hobby[]>>("/api/v1/hobbies");
    return res.data.data;
  },
};

/** Admin CRUD: all hobbies, including inactive ones. */
export const adminHobbyService = {
  async list(): Promise<Hobby[]> {
    const res = await api.get<ApiEnvelope<Hobby[]>>("/api/v1/admin/hobbies");
    return res.data.data;
  },

  async get(id: string): Promise<Hobby> {
    const res = await api.get<ApiEnvelope<Hobby>>(`/api/v1/admin/hobbies/${id}`);
    return res.data.data;
  },

  async create(payload: SaveHobbyRequest): Promise<Hobby> {
    const res = await api.post<ApiEnvelope<Hobby>>("/api/v1/admin/hobbies", payload);
    return res.data.data;
  },

  async update(id: string, payload: SaveHobbyRequest): Promise<Hobby> {
    const res = await api.put<ApiEnvelope<Hobby>>(`/api/v1/admin/hobbies/${id}`, payload);
    return res.data.data;
  },

  async setActive(id: string, payload: UpdateHobbyActiveRequest): Promise<Hobby> {
    const res = await api.patch<ApiEnvelope<Hobby>>(`/api/v1/admin/hobbies/${id}/active`, payload);
    return res.data.data;
  },

  async remove(id: string): Promise<Hobby> {
    const res = await api.delete<ApiEnvelope<Hobby>>(`/api/v1/admin/hobbies/${id}`);
    return res.data.data;
  },
};
