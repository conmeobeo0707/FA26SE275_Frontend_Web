import type {
  ApiEnvelope,
  ApiPageResponse,
  ApiRecipeComment,
  PageParams,
  RecipeCommentRequest,
  RecipeCommentUpdateRequest,
} from "@/types";
import api from "./api";
import { fetchAllPages, toPageParams } from "./pageParams";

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

  /**
   * A recipe's comment threads: `GET /recipe-comments/recipe/{id}` returns root comments only (deleted roots
   * that still have replies included, flagged `deleted`), so replies are loaded per root via `/reply/{id}` —
   * only for roots whose `replyCount > 0`. Replies are oldest-first; one level deep (replies to a reply are
   * not loaded).
   */
  async listThreadsByRecipe(
    recipeId: string,
  ): Promise<{ roots: ApiRecipeComment[]; repliesByParentId: Record<string, ApiRecipeComment[]> }> {
    const roots = await fetchAllPages((params) => recipeCommentService.listByRecipe(recipeId, undefined, params));
    return { roots, repliesByParentId: await recipeCommentService.listRepliesByRoots(roots) };
  },

  /** Replies of the given roots, oldest-first — only roots with `replyCount > 0` are requested. */
  async listRepliesByRoots(roots: ApiRecipeComment[]): Promise<Record<string, ApiRecipeComment[]>> {
    const replyLists = await Promise.all(
      roots
        .filter((root) => root.replyCount > 0)
        .map(async (root) => [root.id, await fetchAllPages((params) => recipeCommentService.listReplies(root.id, undefined, params))] as const),
    );
    const repliesByParentId: Record<string, ApiRecipeComment[]> = {};
    for (const [parentId, replies] of replyLists) {
      repliesByParentId[parentId] = replies.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    }
    return repliesByParentId;
  },

  async create(payload: RecipeCommentRequest): Promise<ApiRecipeComment> {
    const res = await api.post<ApiEnvelope<ApiRecipeComment>>("/api/v1/recipe-comments", payload);
    return res.data.data;
  },

  /** Owner or ADMIN only; a deleted comment can't be edited (`COMMENT_ALREADY_DELETED`). */
  async update(commentId: string, payload: RecipeCommentUpdateRequest): Promise<ApiRecipeComment> {
    const res = await api.put<ApiEnvelope<ApiRecipeComment>>(`/api/v1/recipe-comments/${commentId}`, payload);
    return res.data.data;
  },

  /** Soft delete — owner or ADMIN only. A deleted comment with replies stays listed with `deleted = true`. */
  async remove(commentId: string): Promise<void> {
    await api.delete(`/api/v1/recipe-comments/${commentId}`);
  },
};
