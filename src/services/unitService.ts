import type {
  ApiEnvelope,
  ApiPageResponse,
  ApproveCatalogItemRequest,
  CatalogStatus,
  MeasurementUnit,
  MeasurementUnitAlias,
  MeasurementUnitRequest,
  PageParams,
  SaveMeasurementUnitAliasRequest,
} from "@/types";
import api from "./api";
import { toPageParams } from "./pageParams";

/**
 * Measurement-unit catalog — `MeasurementUnitController` (`/api/v1/units`) plus `MeasurementUnitAliasController`
 * (`/api/v1/units/{id}/aliases`). Recipe ingredient rows reference a unit by `unitId`, and only PUBLISHED units
 * can be picked (400 `NOT_PUBLISHED` otherwise). Writes are ADMIN / MANAGER / BAKER_STAFF.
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

  /** Includes `aliases`. */
  async get(unitId: string): Promise<MeasurementUnit> {
    const res = await api.get<ApiEnvelope<MeasurementUnit>>(`/api/v1/units/${unitId}`);
    return res.data.data;
  },

  /** Same name as an AI_GENERATED unit publishes that unit instead of creating a new one. */
  async create(payload: MeasurementUnitRequest): Promise<MeasurementUnit> {
    const res = await api.post<ApiEnvelope<MeasurementUnit>>("/api/v1/units", payload);
    return res.data.data;
  },

  /** Renames only. */
  async update(unitId: string, payload: MeasurementUnitRequest): Promise<MeasurementUnit> {
    const res = await api.put<ApiEnvelope<MeasurementUnit>>(`/api/v1/units/${unitId}`, payload);
    return res.data.data;
  },

  /** AI_GENERATED → PUBLISHED, optionally renaming it. */
  async approve(unitId: string, payload?: ApproveCatalogItemRequest): Promise<MeasurementUnit> {
    const res = await api.patch<ApiEnvelope<MeasurementUnit>>(`/api/v1/units/${unitId}/approve`, payload ?? {});
    return res.data.data;
  },

  /** 409 `UNIT_IN_USE` while a recipe row uses it. */
  async remove(unitId: string): Promise<void> {
    await api.delete(`/api/v1/units/${unitId}`);
  },

  // ─── aliases ───

  async listAliases(unitId: string): Promise<MeasurementUnitAlias[]> {
    const res = await api.get<ApiEnvelope<MeasurementUnitAlias[]>>(`/api/v1/units/${unitId}/aliases`);
    return res.data.data;
  },

  /** 409 `ALIAS_ALREADY_EXISTS` (already an alias of this unit) / `NAME_ALREADY_IN_USE` (belongs to another unit). */
  async addAlias(unitId: string, payload: SaveMeasurementUnitAliasRequest): Promise<MeasurementUnitAlias> {
    const res = await api.post<ApiEnvelope<MeasurementUnitAlias>>(`/api/v1/units/${unitId}/aliases`, payload);
    return res.data.data;
  },

  async updateAlias(unitId: string, aliasId: string, payload: SaveMeasurementUnitAliasRequest): Promise<MeasurementUnitAlias> {
    const res = await api.put<ApiEnvelope<MeasurementUnitAlias>>(`/api/v1/units/${unitId}/aliases/${aliasId}`, payload);
    return res.data.data;
  },

  async removeAlias(unitId: string, aliasId: string): Promise<void> {
    await api.delete(`/api/v1/units/${unitId}/aliases/${aliasId}`);
  },
};
