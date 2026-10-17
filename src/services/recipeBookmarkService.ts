import type { ApiEnvelope, ApiPageResponse, PageParams, RecipeBookmark, RecipeBookmarkRequest } from "@/types";
import api from "./api";
import { toPageParams } from "./pageParams";

export const recipeBookmarkService = {
  async list(params?: PageParams): Promise<ApiPageResponse<RecipeBookmark>> {
    const res = await api.get<ApiEnvelope<ApiPageResponse<RecipeBookmark>>>("/api/v1/recipe-bookmarks", {
      params: toPageParams(params),
    });
    return res.data.data;
  },

  async get(recipeBookmarkId: string): Promise<RecipeBookmark> {
    const res = await api.get<ApiEnvelope<RecipeBookmark>>(`/api/v1/recipe-bookmarks/${recipeBookmarkId}`);
    return res.data.data;
  },

  async listByUser(customerId: string, params?: PageParams): Promise<ApiPageResponse<RecipeBookmark>> {
    const res = await api.get<ApiEnvelope<ApiPageResponse<RecipeBookmark>>>(
      `/api/v1/recipe-bookmarks/user/${customerId}`,
      { params: toPageParams(params) },
    );
    return res.data.data;
  },

  async listByRecipe(recipeId: string, params?: PageParams): Promise<ApiPageResponse<RecipeBookmark>> {
    const res = await api.get<ApiEnvelope<ApiPageResponse<RecipeBookmark>>>(
      `/api/v1/recipe-bookmarks/recipe/${recipeId}`,
      { params: toPageParams(params) },
    );
    return res.data.data;
  },

  async create(payload: RecipeBookmarkRequest): Promise<RecipeBookmark> {
    const res = await api.post<ApiEnvelope<RecipeBookmark>>("/api/v1/recipe-bookmarks", payload);
    return res.data.data;
  },

  async update(recipeBookmarkId: string, payload: RecipeBookmarkRequest): Promise<RecipeBookmark> {
    const res = await api.put<ApiEnvelope<RecipeBookmark>>(`/api/v1/recipe-bookmarks/${recipeBookmarkId}`, payload);
    return res.data.data;
  },

  async remove(recipeBookmarkId: string): Promise<void> {
    await api.delete(`/api/v1/recipe-bookmarks/${recipeBookmarkId}`);
  },
};
