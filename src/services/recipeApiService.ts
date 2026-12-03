import type { ApiEnvelope, ApiPageResponse, ApiRecipe, ApiRecipeStatus, ApiRecipeSummary, PageParams, RecipeRequest, RecipeSearchParams } from "@/types";
import api from "./api";
import { toPageParams } from "./pageParams";

// `GET /recipes/{id}` increments `viewCount` when the caller is a CUSTOMER (staff and guests don't count).
// Concurrent calls for the same id (React StrictMode's double effect in dev, two components mounting
// together) still share one request.
const inFlightGets = new Map<string, Promise<ApiRecipe>>();

export const recipeApiService = {
  /** Full recipe. Prefer the `create`/`update`/`updateStatus` result over refetching. */
  get(recipeId: string): Promise<ApiRecipe> {
    const pending = inFlightGets.get(recipeId);
    if (pending) return pending;
    const request = api
      .get<ApiEnvelope<ApiRecipe>>(`/api/v1/recipes/${recipeId}`)
      .then((res) => res.data.data)
      .finally(() => inFlightGets.delete(recipeId));
    inFlightGets.set(recipeId, request);
    return request;
  },

  async create(payload: RecipeRequest): Promise<ApiRecipe> {
    const res = await api.post<ApiEnvelope<ApiRecipe>>("/api/v1/recipes", payload);
    return res.data.data;
  },

  async update(recipeId: string, payload: RecipeRequest): Promise<ApiRecipe> {
    const res = await api.put<ApiEnvelope<ApiRecipe>>(`/api/v1/recipes/${recipeId}`, payload);
    return res.data.data;
  },

  /**
   * `PATCH /recipes/{id}/status` — ADMIN/MANAGER/BAKER_STAFF. Only PUBLISHED/HIDDEN/DRAFT (PERSONAL → 400
   * `INVALID_RECIPE_STATUS`); a PERSONAL recipe can't be changed (403 `RECIPE_ACCESS_DENIED`). Setting
   * PUBLISHED stamps `publishedAt`; the same status is a no-op. Returns the full recipe.
   */
  async updateStatus(recipeId: string, status: ApiRecipeStatus): Promise<ApiRecipe> {
    const res = await api.patch<ApiEnvelope<ApiRecipe>>(`/api/v1/recipes/${recipeId}/status`, { status });
    return res.data.data;
  },

  /**
   * `GET /recipes/{id}/export-pdf` — any signed-in account for PUBLISHED, owner only for PERSONAL.
   * 404 also means "not allowed". Errors arrive as a Blob too: see `readBlobError`.
   */
  async exportPdf(recipeId: string): Promise<{ blob: Blob; fileName: string }> {
    const res = await api.get<Blob>(`/api/v1/recipes/${recipeId}/export-pdf`, { responseType: "blob" });
    const disposition = String(res.headers["content-disposition"] ?? "");
    const encoded = disposition.match(/filename\*=UTF-8''([^;]+)/i);
    const plain = disposition.match(/filename="?([^";]+)"?/i);
    return { blob: res.data, fileName: encoded ? decodeURIComponent(encoded[1]) : (plain?.[1] ?? "recipe.pdf") };
  },

  /**
   * `DELETE /recipes/{id}/permanent` — irreversible: removes the recipe with its steps, ingredients, tools,
   * images/videos, comments, ratings, bookmarks and interactions. ADMIN/MANAGER/BAKER_STAFF can delete any
   * recipe. (There is no soft delete — hiding is `updateStatus(id, HIDDEN)`.)
   */
  async removePermanently(recipeId: string): Promise<void> {
    await api.delete(`/api/v1/recipes/${recipeId}/permanent`);
  },

  /** Rows are summaries (no tools/ingredients/steps, `stepCount` instead) — `get(id)` for the full recipe. */
  async search(params?: RecipeSearchParams & PageParams): Promise<ApiPageResponse<ApiRecipeSummary>> {
    const { page, size, sort, ...rest } = params ?? {};
    const res = await api.get<ApiEnvelope<ApiPageResponse<ApiRecipeSummary>>>("/api/v1/recipes/search", {
      params: { ...rest, ...toPageParams({ page, size, sort }) },
    });
    return res.data.data;
  },
};
