import type { ApiEnvelope, ApiPageResponse, ApiRecipeStep, PageParams, RecipeStepEmbeddedRequest, RecipeStepRequest } from "@/types";
import api from "./api";
import { toPageParams } from "./pageParams";

export const recipeStepService = {
  async list(search?: string, params?: PageParams): Promise<ApiPageResponse<ApiRecipeStep>> {
    const res = await api.get<ApiEnvelope<ApiPageResponse<ApiRecipeStep>>>("/api/v1/recipe-steps", {
      params: { search, ...toPageParams(params) },
    });
    return res.data.data;
  },

  async get(recipeStepId: string): Promise<ApiRecipeStep> {
    const res = await api.get<ApiEnvelope<ApiRecipeStep>>(`/api/v1/recipe-steps/${recipeStepId}`);
    return res.data.data;
  },

  async listByRecipe(recipeId: string, search?: string, params?: PageParams): Promise<ApiPageResponse<ApiRecipeStep>> {
    const res = await api.get<ApiEnvelope<ApiPageResponse<ApiRecipeStep>>>(`/api/v1/recipe-steps/recipe/${recipeId}`, {
      params: { search, ...toPageParams(params) },
    });
    return res.data.data;
  },

  async create(payload: RecipeStepRequest): Promise<ApiRecipeStep> {
    const res = await api.post<ApiEnvelope<ApiRecipeStep>>("/api/v1/recipe-steps", payload);
    return res.data.data;
  },

  /** `PUT /recipe-steps/{id}` takes the embedded shape — no `recipeId` field. */
  async update(recipeStepId: string, payload: RecipeStepEmbeddedRequest): Promise<ApiRecipeStep> {
    const res = await api.put<ApiEnvelope<ApiRecipeStep>>(`/api/v1/recipe-steps/${recipeStepId}`, payload);
    return res.data.data;
  },

  async remove(recipeStepId: string): Promise<void> {
    await api.delete(`/api/v1/recipe-steps/${recipeStepId}`);
  },
};
