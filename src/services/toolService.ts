import type { ApiEnvelope, ApiPageResponse, PageParams, Tool, ToolRequest } from "@/types";
import api from "./api";
import { toPageParams } from "./pageParams";

export const toolService = {
  async list(search?: string, params?: PageParams): Promise<ApiPageResponse<Tool>> {
    const res = await api.get<ApiEnvelope<ApiPageResponse<Tool>>>("/api/v1/tools", {
      params: { search, ...toPageParams(params) },
    });
    return res.data.data;
  },

  async get(toolId: string): Promise<Tool> {
    const res = await api.get<ApiEnvelope<Tool>>(`/api/v1/tools/${toolId}`);
    return res.data.data;
  },

  async listByRecipe(recipeId: string, search?: string, params?: PageParams): Promise<ApiPageResponse<Tool>> {
    const res = await api.get<ApiEnvelope<ApiPageResponse<Tool>>>(`/api/v1/tools/recipe/${recipeId}`, {
      params: { search, ...toPageParams(params) },
    });
    return res.data.data;
  },

  async create(payload: ToolRequest): Promise<Tool> {
    const res = await api.post<ApiEnvelope<Tool>>("/api/v1/tools", payload);
    return res.data.data;
  },

  async update(toolId: string, payload: ToolRequest): Promise<Tool> {
    const res = await api.put<ApiEnvelope<Tool>>(`/api/v1/tools/${toolId}`, payload);
    return res.data.data;
  },

  async remove(toolId: string): Promise<void> {
    await api.delete(`/api/v1/tools/${toolId}`);
  },
};
