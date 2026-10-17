import type { ApiEnvelope, ApiPageResponse, PageParams, RecipeCategory, RecipeCategoryRequest } from "@/types";
import api from "./api";
import { toPageParams } from "./pageParams";

export const recipeCategoryService = {
  async list(search?: string, params?: PageParams): Promise<ApiPageResponse<RecipeCategory>> {
    const res = await api.get<ApiEnvelope<ApiPageResponse<RecipeCategory>>>("/api/v1/recipe-categories", {
      params: { search, ...toPageParams(params) },
    });
    return res.data.data;
  },

  async get(categoryId: string): Promise<RecipeCategory> {
    const res = await api.get<ApiEnvelope<RecipeCategory>>(`/api/v1/recipe-categories/${categoryId}`);
    return res.data.data;
  },

  async create(payload: RecipeCategoryRequest): Promise<RecipeCategory> {
    const res = await api.post<ApiEnvelope<RecipeCategory>>("/api/v1/recipe-categories", payload);
    return res.data.data;
  },

  async update(categoryId: string, payload: RecipeCategoryRequest): Promise<RecipeCategory> {
    const res = await api.put<ApiEnvelope<RecipeCategory>>(`/api/v1/recipe-categories/${categoryId}`, payload);
    return res.data.data;
  },

  async remove(categoryId: string): Promise<void> {
    await api.delete(`/api/v1/recipe-categories/${categoryId}`);
  },
};
