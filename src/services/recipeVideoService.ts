import type { ApiEnvelope, RecipeVideoRenderResponse } from "@/types";
import api from "./api";

/**
 * `RecipeVideoController` (`POST /api/v1/recipes/videos/render`) starts a render and returns immediately with
 * `status=PLANNING`; planning, AI clips and the Shotstack render then run in the background (up to ~45 minutes).
 * Follow it with `getStatus` until DONE or FAILED. A 409 means a render is already in progress for that recipe.
 */
export const recipeVideoService = {
  async render(recipeId: string): Promise<RecipeVideoRenderResponse> {
    const res = await api.post<ApiEnvelope<RecipeVideoRenderResponse>>("/api/v1/recipes/videos/render", { recipeId });
    return res.data.data;
  },

  /** The recipe's latest render; 404 if none was ever requested. */
  async getStatus(recipeId: string): Promise<RecipeVideoRenderResponse> {
    const res = await api.get<ApiEnvelope<RecipeVideoRenderResponse>>(`/api/v1/recipes/${recipeId}/videos/render`);
    return res.data.data;
  },

  /** Marks the recipe's in-progress render as failed so a new one can be started; 404 if none is in progress. */
  async cancel(recipeId: string): Promise<RecipeVideoRenderResponse> {
    const res = await api.delete<ApiEnvelope<RecipeVideoRenderResponse>>(`/api/v1/recipes/${recipeId}/videos/render`);
    return res.data.data;
  },
};
