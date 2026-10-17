import type { ApiEnvelope, ApiPageResponse, ApiRecipeRating, PageParams, RecipeRatingRequest } from "@/types";
import api from "./api";
import { toPageParams } from "./pageParams";

export const recipeRatingService = {
  async list(search?: string, params?: PageParams): Promise<ApiPageResponse<ApiRecipeRating>> {
    const res = await api.get<ApiEnvelope<ApiPageResponse<ApiRecipeRating>>>("/api/v1/recipe-ratings", {
      params: { search, ...toPageParams(params) },
    });
    return res.data.data;
  },

  async get(ratingId: string): Promise<ApiRecipeRating> {
    const res = await api.get<ApiEnvelope<ApiRecipeRating>>(`/api/v1/recipe-ratings/${ratingId}`);
    return res.data.data;
  },

  async listByUser(customerId: string, search?: string, params?: PageParams): Promise<ApiPageResponse<ApiRecipeRating>> {
    const res = await api.get<ApiEnvelope<ApiPageResponse<ApiRecipeRating>>>(
      `/api/v1/recipe-ratings/user/${customerId}`,
      { params: { search, ...toPageParams(params) } },
    );
    return res.data.data;
  },

  async listByRecipe(recipeId: string, search?: string, params?: PageParams): Promise<ApiPageResponse<ApiRecipeRating>> {
    const res = await api.get<ApiEnvelope<ApiPageResponse<ApiRecipeRating>>>(
      `/api/v1/recipe-ratings/recipe/${recipeId}`,
      { params: { search, ...toPageParams(params) } },
    );
    return res.data.data;
  },

  async create(payload: RecipeRatingRequest): Promise<ApiRecipeRating> {
    const res = await api.post<ApiEnvelope<ApiRecipeRating>>("/api/v1/recipe-ratings", payload);
    return res.data.data;
  },

  async update(ratingId: string, payload: RecipeRatingRequest): Promise<ApiRecipeRating> {
    const res = await api.put<ApiEnvelope<ApiRecipeRating>>(`/api/v1/recipe-ratings/${ratingId}`, payload);
    return res.data.data;
  },

  async remove(ratingId: string): Promise<void> {
    await api.delete(`/api/v1/recipe-ratings/${ratingId}`);
  },
};
