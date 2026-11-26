import type { ApiEnvelope, RecipeImportResult } from "@/types";
import api from "./api";

export const recipeImportService = {
  /** `GET /api/v1/recipes/import-template` — BE returns the `.xlsx` file directly (not wrapped in `ApiResponse`). */
  async downloadTemplate(): Promise<Blob> {
    const res = await api.get<Blob>("/api/v1/recipes/import-template", { responseType: "blob" });
    return res.data;
  },

  /**
   * `POST /api/v1/recipes/import?dryRun={dryRun}` — multipart field `file`. `dryRun=true` validates and
   * previews without persisting; `dryRun=false` commits (atomic — all-or-nothing), creating every recipe
   * as `DRAFT`. On validation failure (400), the error response carries row-level details instead of
   * this result shape — see `RecipeImportRowError` / `getRecipeImportRowErrors`.
   */
  async import(file: File, dryRun: boolean): Promise<RecipeImportResult> {
    const formData = new FormData();
    formData.append("file", file);
    const res = await api.post<ApiEnvelope<RecipeImportResult>>("/api/v1/recipes/import", formData, {
      params: { dryRun },
      headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data.data;
  },
};
