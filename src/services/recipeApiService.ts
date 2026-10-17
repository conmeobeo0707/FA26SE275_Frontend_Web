import type { ApiEnvelope, ApiPageResponse, ApiRecipe, PageParams, RecipeRequest, RecipeSearchParams } from "@/types";
import api from "./api";
import { toPageParams } from "./pageParams";

export const recipeApiService = {
  async get(recipeId: string): Promise<ApiRecipe> {
    const res = await api.get<ApiEnvelope<ApiRecipe>>(`/api/v1/recipes/${recipeId}`);
    return res.data.data;
  },

  async create(payload: RecipeRequest): Promise<ApiRecipe> {
    const res = await api.post<ApiEnvelope<ApiRecipe>>("/api/v1/recipes", payload);
    return res.data.data;
  },

  async update(recipeId: string, payload: RecipeRequest): Promise<ApiRecipe> {
    const res = await api.put<ApiEnvelope<ApiRecipe>>(`/api/v1/recipes/${recipeId}`, payload);
    return res.data.data;
  },

  async remove(recipeId: string): Promise<void> {
    await api.delete(`/api/v1/recipes/${recipeId}`);
  },

  async search(params?: RecipeSearchParams & PageParams): Promise<ApiPageResponse<ApiRecipe>> {
    const { page, size, sort, ...rest } = params ?? {};
    const res = await api.get<ApiEnvelope<ApiPageResponse<ApiRecipe>>>("/api/v1/recipes/search", {
      params: { ...rest, ...toPageParams({ page, size, sort }) },
    });
    return res.data.data;
  },
};
