import type { ApiEnvelope, ApiPageResponse, ApiRecipeComment, PageParams, RecipeCommentRequest } from "@/types";
import api from "./api";
import { toPageParams } from "./pageParams";

export const recipeCommentService = {
  async list(search?: string, params?: PageParams): Promise<ApiPageResponse<ApiRecipeComment>> {
    const res = await api.get<ApiEnvelope<ApiPageResponse<ApiRecipeComment>>>("/api/v1/recipe-comments", {
      params: { search, ...toPageParams(params) },
    });
    return res.data.data;
  },

  async get(commentId: string): Promise<ApiRecipeComment> {
    const res = await api.get<ApiEnvelope<ApiRecipeComment>>(`/api/v1/recipe-comments/${commentId}`);
    return res.data.data;
  },

  async listByRecipe(
    recipeId: string,
    search?: string,
    params?: PageParams,
  ): Promise<ApiPageResponse<ApiRecipeComment>> {
    const res = await api.get<ApiEnvelope<ApiPageResponse<ApiRecipeComment>>>(
      `/api/v1/recipe-comments/recipe/${recipeId}`,
      { params: { search, ...toPageParams(params) } },
    );
    return res.data.data;
  },

  async listByUser(userId: string, search?: string, params?: PageParams): Promise<ApiPageResponse<ApiRecipeComment>> {
    const res = await api.get<ApiEnvelope<ApiPageResponse<ApiRecipeComment>>>(
      `/api/v1/recipe-comments/user/${userId}`,
      { params: { search, ...toPageParams(params) } },
    );
    return res.data.data;
  },

  async listReplies(
    parentId: string,
    search?: string,
    params?: PageParams,
  ): Promise<ApiPageResponse<ApiRecipeComment>> {
    const res = await api.get<ApiEnvelope<ApiPageResponse<ApiRecipeComment>>>(
      `/api/v1/recipe-comments/reply/${parentId}`,
      { params: { search, ...toPageParams(params) } },
    );
    return res.data.data;
  },

  async create(payload: RecipeCommentRequest): Promise<ApiRecipeComment> {
    const res = await api.post<ApiEnvelope<ApiRecipeComment>>("/api/v1/recipe-comments", payload);
    return res.data.data;
  },

  async update(commentId: string, payload: RecipeCommentRequest): Promise<ApiRecipeComment> {
    const res = await api.put<ApiEnvelope<ApiRecipeComment>>(`/api/v1/recipe-comments/${commentId}`, payload);
    return res.data.data;
  },

  async remove(commentId: string): Promise<void> {
    await api.delete(`/api/v1/recipe-comments/${commentId}`);
  },
};
