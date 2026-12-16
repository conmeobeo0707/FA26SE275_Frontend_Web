import type { Allergen, ApiEnvelope, SaveAllergenRequest, UpdateAllergenActiveRequest } from "@/types";
import api from "./api";

/** Any signed-in role: active allergens only, sorted by name. */
export const allergenService = {
  async listActive(): Promise<Allergen[]> {
    const res = await api.get<ApiEnvelope<Allergen[]>>("/api/v1/allergens");
    return res.data.data;
  },
};

/**
 * ADMIN CRUD (`/api/v1/admin/allergens`): all allergens including inactive, sorted by name, not paged.
 * 404 `ALLERGEN_NOT_FOUND`, 409 `ALLERGEN_NAME_ALREADY_EXISTS`.
 */
export const adminAllergenService = {
  async list(): Promise<Allergen[]> {
    const res = await api.get<ApiEnvelope<Allergen[]>>("/api/v1/admin/allergens");
    return res.data.data;
  },

  async create(payload: SaveAllergenRequest): Promise<Allergen> {
    const res = await api.post<ApiEnvelope<Allergen>>("/api/v1/admin/allergens", payload);
    return res.data.data;
  },

  /** Replaces name and description: leaving `description` out clears it. */
  async update(id: string, payload: SaveAllergenRequest): Promise<Allergen> {
    const res = await api.put<ApiEnvelope<Allergen>>(`/api/v1/admin/allergens/${id}`, payload);
    return res.data.data;
  },

  async setActive(id: string, payload: UpdateAllergenActiveRequest): Promise<Allergen> {
    const res = await api.patch<ApiEnvelope<Allergen>>(`/api/v1/admin/allergens/${id}/active`, payload);
    return res.data.data;
  },
};
