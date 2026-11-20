import type {
  ApiEnvelope,
  ApiPageResponse,
  IngredientAlias,
  IngredientCatalogEntry,
  LinkByNameRequest,
  LinkByNameResponse,
  PageParams,
  SaveIngredientAliasRequest,
  SaveIngredientCatalogRequest,
  UnlinkedIngredientGroup,
} from "@/types";
import api from "./api";
import { toPageParams } from "./pageParams";

const BASE = "/api/v1/management/ingredient-catalog";

/** BAKER_STAFF-only canonical ingredient catalog management — `IngredientCatalogManagementController`. */
export const ingredientCatalogService = {
  async list(active?: boolean): Promise<IngredientCatalogEntry[]> {
    const res = await api.get<ApiEnvelope<IngredientCatalogEntry[]>>(BASE, { params: { active } });
    return res.data.data;
  },

  async get(id: string): Promise<IngredientCatalogEntry> {
    const res = await api.get<ApiEnvelope<IngredientCatalogEntry>>(`${BASE}/${id}`);
    return res.data.data;
  },

  async create(payload: SaveIngredientCatalogRequest): Promise<IngredientCatalogEntry> {
    const res = await api.post<ApiEnvelope<IngredientCatalogEntry>>(BASE, payload);
    return res.data.data;
  },

  async rename(id: string, payload: SaveIngredientCatalogRequest): Promise<IngredientCatalogEntry> {
    const res = await api.put<ApiEnvelope<IngredientCatalogEntry>>(`${BASE}/${id}`, payload);
    return res.data.data;
  },

  async setActive(id: string, active: boolean): Promise<IngredientCatalogEntry> {
    const res = await api.patch<ApiEnvelope<IngredientCatalogEntry>>(`${BASE}/${id}/active`, { active });
    return res.data.data;
  },

  async listAliases(id: string): Promise<IngredientAlias[]> {
    const res = await api.get<ApiEnvelope<IngredientAlias[]>>(`${BASE}/${id}/aliases`);
    return res.data.data;
  },

  async addAlias(id: string, payload: SaveIngredientAliasRequest): Promise<IngredientAlias> {
    const res = await api.post<ApiEnvelope<IngredientAlias>>(`${BASE}/${id}/aliases`, payload);
    return res.data.data;
  },

  async renameAlias(id: string, aliasId: string, payload: SaveIngredientAliasRequest): Promise<IngredientAlias> {
    const res = await api.put<ApiEnvelope<IngredientAlias>>(`${BASE}/${id}/aliases/${aliasId}`, payload);
    return res.data.data;
  },

  async removeAlias(id: string, aliasId: string): Promise<void> {
    await api.delete(`${BASE}/${id}/aliases/${aliasId}`);
  },

  async listUnlinkedGroups(keyword?: string, params?: PageParams): Promise<ApiPageResponse<UnlinkedIngredientGroup>> {
    const res = await api.get<ApiEnvelope<ApiPageResponse<UnlinkedIngredientGroup>>>(`${BASE}/ingredient-links`, {
      params: { keyword, ...toPageParams(params) },
    });
    return res.data.data;
  },

  async linkByName(payload: LinkByNameRequest): Promise<LinkByNameResponse> {
    const res = await api.post<ApiEnvelope<LinkByNameResponse>>(`${BASE}/ingredient-links/by-name`, payload);
    return res.data.data;
  },
};
