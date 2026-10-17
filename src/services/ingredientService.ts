import type { ApiEnvelope, ApiPageResponse, Ingredient, IngredientRequest, PageParams } from "@/types";
import api from "./api";
import { toPageParams } from "./pageParams";

export const ingredientService = {
  async list(search?: string, params?: PageParams): Promise<ApiPageResponse<Ingredient>> {
    const res = await api.get<ApiEnvelope<ApiPageResponse<Ingredient>>>("/api/v1/ingredients", {
      params: { search, ...toPageParams(params) },
    });
    return res.data.data;
  },

  async get(ingredientId: string): Promise<Ingredient> {
    const res = await api.get<ApiEnvelope<Ingredient>>(`/api/v1/ingredients/${ingredientId}`);
    return res.data.data;
  },

  async listByRecipe(recipeId: string, search?: string, params?: PageParams): Promise<ApiPageResponse<Ingredient>> {
    const res = await api.get<ApiEnvelope<ApiPageResponse<Ingredient>>>(`/api/v1/ingredients/recipe/${recipeId}`, {
      params: { search, ...toPageParams(params) },
    });
    return res.data.data;
  },

  async create(payload: IngredientRequest): Promise<Ingredient> {
    const res = await api.post<ApiEnvelope<Ingredient>>("/api/v1/ingredients", payload);
    return res.data.data;
  },

  async update(ingredientId: string, payload: IngredientRequest): Promise<Ingredient> {
    const res = await api.put<ApiEnvelope<Ingredient>>(`/api/v1/ingredients/${ingredientId}`, payload);
    return res.data.data;
  },

  async remove(ingredientId: string): Promise<void> {
    await api.delete(`/api/v1/ingredients/${ingredientId}`);
  },
};
