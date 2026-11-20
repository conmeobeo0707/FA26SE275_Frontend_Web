import type { ApiEnvelope, RecipeVideoRenderResponse } from "@/types";
import api from "./api";

/**
 * `RecipeVideoController` (`POST /api/v1/recipes/videos/render`) kicks off a Shotstack render and
 * returns immediately with `status=PROCESSING`. There is no status-lookup-by-id endpoint — the
 * Shotstack webhook attaches the finished video straight onto the recipe (`videoUrl`/`videoId`)
 * asynchronously, so callers must poll `recipeApiService.get(recipeId)` to find out when it's done.
 * A 409 means a render is already in progress for that recipe.
 */
export const recipeVideoService = {
  async render(recipeId: string): Promise<RecipeVideoRenderResponse> {
    const res = await api.post<ApiEnvelope<RecipeVideoRenderResponse>>("/api/v1/recipes/videos/render", { recipeId });
    return res.data.data;
  },

  /** Marks the recipe's in-progress render as failed so a new one can be started; 404 if none is in progress. */
  async cancel(recipeId: string): Promise<RecipeVideoRenderResponse> {
    const res = await api.delete<ApiEnvelope<RecipeVideoRenderResponse>>(`/api/v1/recipes/${recipeId}/videos/render`);
    return res.data.data;
  },
};
