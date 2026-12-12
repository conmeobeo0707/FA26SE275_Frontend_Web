import type {
  ApproveCatalogItemRequest,
  CatalogStatus,
  ApiEnvelope,
  ApiPageResponse,
  Ingredient,
  IngredientAlias,
  IngredientRequest,
  PageParams,
  SaveIngredientAliasRequest,
  VegetarianStatus,
} from "@/types";
import api from "./api";
import { toPageParams } from "./pageParams";

/**
 * The ingredient catalog — `IngredientController` (`/api/v1/ingredients`) plus `IngredientAliasController`
 * (`/api/v1/ingredients/{id}/aliases`). Since BE migration V52 (2026-11-22) this IS the catalog that recipes
 * reference by `ingredientId`; the old `/api/v1/management/ingredient-catalog/**` no longer exists.
 */
export const ingredientService = {
  /**
   * `search` matches the ingredient `name` only (BE `findByNameContainingIgnoreCase`), not aliases. Default sort `name,asc`.
   * `allergenId`: only ingredients tagged with it. `missingAllergenInfo`: only ingredients with no allergen tagged
   * (the BE then ignores `allergenId`). `vegetarianStatus`: only ingredients with that tag. The BE applies just one of
   * the three, in the order `missingAllergenInfo` > `allergenId` > `vegetarianStatus`, so send one at a time.
   */
  async list(
    search?: string,
    params?: PageParams & { status?: CatalogStatus; allergenId?: string; missingAllergenInfo?: boolean; vegetarianStatus?: VegetarianStatus },
  ): Promise<ApiPageResponse<Ingredient>> {
    const { status, allergenId, missingAllergenInfo, vegetarianStatus, ...page } = params ?? {};
    const res = await api.get<ApiEnvelope<ApiPageResponse<Ingredient>>>("/api/v1/ingredients", {
      params: {
        search,
        status,
        allergenId,
        missingAllergenInfo: missingAllergenInfo || undefined,
        vegetarianStatus,
        ...toPageParams(page),
      },
    });
    return res.data.data;
  },

  /** Includes `aliases`. */
  async get(ingredientId: string): Promise<Ingredient> {
    const res = await api.get<ApiEnvelope<Ingredient>>(`/api/v1/ingredients/${ingredientId}`);
    return res.data.data;
  },

  /** 409 `NAME_ALREADY_IN_USE` if the (normalized) name is another ingredient's name or alias. */
  async create(payload: IngredientRequest): Promise<Ingredient> {
    const res = await api.post<ApiEnvelope<Ingredient>>("/api/v1/ingredients", payload);
    return res.data.data;
  },

  /** Renames and/or replaces `allergenIds` / `vegetarianStatus` (omit one to keep its current value) — `aliases` in the body is ignored on update. */
  async update(ingredientId: string, payload: IngredientRequest): Promise<Ingredient> {
    const res = await api.put<ApiEnvelope<Ingredient>>(`/api/v1/ingredients/${ingredientId}`, payload);
    return res.data.data;
  },

  /** AI_GENERATED → PUBLISHED, optionally renaming it. */
  async approve(ingredientId: string, payload?: ApproveCatalogItemRequest): Promise<Ingredient> {
    const res = await api.patch<ApiEnvelope<Ingredient>>(`/api/v1/ingredients/${ingredientId}/approve`, payload ?? {});
    return res.data.data;
  },

  /** HARD delete — 409 `INGREDIENT_IN_USE` while a recipe row uses it. */
  async remove(ingredientId: string): Promise<void> {
    await api.delete(`/api/v1/ingredients/${ingredientId}`);
  },

  // ─── aliases — writes are ADMIN / MANAGER / BAKER_STAFF ───

  async listAliases(ingredientId: string): Promise<IngredientAlias[]> {
    const res = await api.get<ApiEnvelope<IngredientAlias[]>>(`/api/v1/ingredients/${ingredientId}/aliases`);
    return res.data.data;
  },

  /** 409 `ALIAS_ALREADY_EXISTS` (already an alias of this one) / `NAME_ALREADY_IN_USE` (belongs to another ingredient). */
  async addAlias(ingredientId: string, payload: SaveIngredientAliasRequest): Promise<IngredientAlias> {
    const res = await api.post<ApiEnvelope<IngredientAlias>>(`/api/v1/ingredients/${ingredientId}/aliases`, payload);
    return res.data.data;
  },

  async updateAlias(ingredientId: string, aliasId: string, payload: SaveIngredientAliasRequest): Promise<IngredientAlias> {
    const res = await api.put<ApiEnvelope<IngredientAlias>>(`/api/v1/ingredients/${ingredientId}/aliases/${aliasId}`, payload);
    return res.data.data;
  },

  async removeAlias(ingredientId: string, aliasId: string): Promise<void> {
    await api.delete(`/api/v1/ingredients/${ingredientId}/aliases/${aliasId}`);
  },
};
