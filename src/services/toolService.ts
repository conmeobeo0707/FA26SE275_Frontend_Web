import type { ApproveCatalogItemRequest, CatalogStatus, ApiEnvelope, ApiPageResponse, PageParams, Tool, ToolRequest } from "@/types";
import api from "./api";
import { toPageParams } from "./pageParams";

/** Flat tool catalog — `ToolController` was restructured 2026-11-13 and no longer has a per-recipe listing. */
export const toolService = {
  async list(search?: string, params?: PageParams & { status?: CatalogStatus }): Promise<ApiPageResponse<Tool>> {
    const { status, ...page } = params ?? {};
    const res = await api.get<ApiEnvelope<ApiPageResponse<Tool>>>("/api/v1/tools", {
      params: { search, status, ...toPageParams(page) },
    });
    return res.data.data;
  },

  async get(toolId: string): Promise<Tool> {
    const res = await api.get<ApiEnvelope<Tool>>(`/api/v1/tools/${toolId}`);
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

  /** AI_GENERATED → PUBLISHED, optionally renaming it. */
  async approve(toolId: string, payload?: ApproveCatalogItemRequest): Promise<Tool> {
    const res = await api.patch<ApiEnvelope<Tool>>(`/api/v1/tools/${toolId}/approve`, payload ?? {});
    return res.data.data;
  },

  async remove(toolId: string): Promise<void> {
    await api.delete(`/api/v1/tools/${toolId}`);
  },
};
