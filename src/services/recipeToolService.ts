import type { ApiEnvelope, RecipeToolLink, RecipeToolLinkRequest } from "@/types";
import api from "./api";

/** recipe↔tool link — `RecipeToolController` (`/api/v1/recipe-tools`), new 2026-11. */
export const recipeToolService = {
  async listByRecipe(recipeId: string): Promise<RecipeToolLink[]> {
    const res = await api.get<ApiEnvelope<RecipeToolLink[]>>(`/api/v1/recipe-tools/recipe/${recipeId}`);
    return res.data.data;
  },

  async create(payload: RecipeToolLinkRequest): Promise<RecipeToolLink> {
    const res = await api.post<ApiEnvelope<RecipeToolLink>>("/api/v1/recipe-tools", payload);
    return res.data.data;
  },

  async update(id: string, payload: RecipeToolLinkRequest): Promise<RecipeToolLink> {
    const res = await api.put<ApiEnvelope<RecipeToolLink>>(`/api/v1/recipe-tools/${id}`, payload);
    return res.data.data;
  },

  async remove(id: string): Promise<void> {
    await api.delete(`/api/v1/recipe-tools/${id}`);
  },
};
