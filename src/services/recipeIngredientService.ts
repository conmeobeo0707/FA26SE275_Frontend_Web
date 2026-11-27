import type { ApiEnvelope, RecipeIngredientLink, RecipeIngredientLinkRequest } from "@/types";
import api from "./api";

/** recipe↔ingredient link — `RecipeIngredientController` (`/api/v1/recipe-ingredients`), new 2026-11. */
export const recipeIngredientService = {
  async listByRecipe(recipeId: string): Promise<RecipeIngredientLink[]> {
    const res = await api.get<ApiEnvelope<RecipeIngredientLink[]>>(`/api/v1/recipe-ingredients/recipe/${recipeId}`);
    return res.data.data;
  },

  async create(payload: RecipeIngredientLinkRequest): Promise<RecipeIngredientLink> {
    const res = await api.post<ApiEnvelope<RecipeIngredientLink>>("/api/v1/recipe-ingredients", payload);
    return res.data.data;
  },

  async update(id: string, payload: RecipeIngredientLinkRequest): Promise<RecipeIngredientLink> {
    const res = await api.put<ApiEnvelope<RecipeIngredientLink>>(`/api/v1/recipe-ingredients/${id}`, payload);
    return res.data.data;
  },

  async remove(id: string): Promise<void> {
    await api.delete(`/api/v1/recipe-ingredients/${id}`);
  },
};
