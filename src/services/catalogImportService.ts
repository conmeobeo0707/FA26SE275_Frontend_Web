import type { ApiEnvelope, CatalogImportResource, CatalogImportResult } from "@/types";
import api from "./api";

/** Excel import shared by the four recipe catalogs (ADMIN/MANAGER/BAKER_STAFF). */
export const catalogImportService = {
  /** `GET /api/v1/{resource}/import-template` — the `.xlsx` itself. Errors arrive as a Blob: `readBlobError`. */
  async downloadTemplate(resource: CatalogImportResource): Promise<Blob> {
    const res = await api.get<Blob>(`/api/v1/${resource}/import-template`, { responseType: "blob" });
    return res.data;
  },

  /**
   * `POST /api/v1/{resource}/import?dryRun=` — multipart field `file`, `.xlsx` up to 5MB / 1000 rows.
   * Atomic: a 400 saves nothing and carries `RecipeImportRowError[]` in `data` with a Vietnamese `message`.
   */
  async import(resource: CatalogImportResource, file: File, dryRun: boolean): Promise<CatalogImportResult> {
    const formData = new FormData();
    formData.append("file", file);
    const res = await api.post<ApiEnvelope<CatalogImportResult>>(`/api/v1/${resource}/import`, formData, {
      params: { dryRun },
      headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data.data;
  },
};
