import type { ApiEnvelope, ApiPageResponse, CatalogStatus, MeasurementUnit, PageParams } from "@/types";
import api from "./api";
import { toPageParams } from "./pageParams";

/**
 * Measurement-unit catalog — `MeasurementUnitController` (`/api/v1/units`). Recipe ingredient rows reference a
 * unit by `unitId`, and only PUBLISHED units can be picked (400 `NOT_PUBLISHED` otherwise).
 */
export const unitService = {
  /** `status` defaults to PUBLISHED on the BE; `AI_GENERATED` (pending approval) is staff-only. */
  async list(search?: string, params?: PageParams & { status?: CatalogStatus }): Promise<ApiPageResponse<MeasurementUnit>> {
    const { status, ...page } = params ?? {};
    const res = await api.get<ApiEnvelope<ApiPageResponse<MeasurementUnit>>>("/api/v1/units", {
      params: { search, status, ...toPageParams(page) },
    });
    return res.data.data;
  },
};
