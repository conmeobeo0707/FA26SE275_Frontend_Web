import type { ApiEnvelope, ApiPageResponse, ApiRecipe, ApiRecipeSummary, PageParams, RecipeRequest, RecipeSearchParams } from "@/types";
import api from "./api";
import { toPageParams } from "./pageParams";

// `GET /recipes/{id}` increments `viewCount` on every call. Concurrent calls for the same id (React
// StrictMode's double effect in dev, two components mounting together) share one request instead of
// counting several views.
const inFlightGets = new Map<string, Promise<ApiRecipe>>();

export const recipeApiService = {
  /** Increments the recipe's `viewCount` — don't call it just to refresh; use the `create`/`update` result. */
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

  /** Soft delete — the BE sets `recipeStatus = HIDDEN` (409 `RECIPE_ALREADY_HIDDEN` if it already is). */
  async remove(recipeId: string): Promise<void> {
    await api.delete(`/api/v1/recipes/${recipeId}`);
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
