import type { Allergen } from "./allergen";

export const ApiRecipeDifficulty = {
  Easy: "EASY",
  Medium: "MEDIUM",
  Hard: "HARD",
} as const;

export type ApiRecipeDifficulty = (typeof ApiRecipeDifficulty)[keyof typeof ApiRecipeDifficulty];

export const ApiRecipeStatus = {
  Draft: "DRAFT",
  Published: "PUBLISHED",
  Hidden: "HIDDEN",
  /** Customer-owned recipe saved from video extraction (`ExtractedRecipePersister`) — never shown publicly. */
  Personal: "PERSONAL",
} as const;

export type ApiRecipeStatus = (typeof ApiRecipeStatus)[keyof typeof ApiRecipeStatus];

export const ApiRecipeStepType = {
  Preparation: "PREPARATION",
  Cooking: "COOKING",
} as const;

export type ApiRecipeStepType = (typeof ApiRecipeStepType)[keyof typeof ApiRecipeStepType];

/** BE `CatalogStatus` — ingredients, tools and units. `AI_GENERATED` = created by video extraction and not yet
 * approved by staff: it can't be picked when creating/updating a recipe (400 `NOT_PUBLISHED`), and only staff may
 * list it (`?status=AI_GENERATED`, others get 403 `STATUS_FORBIDDEN`). */
export const CatalogStatus = {
  Published: "PUBLISHED",
  AiGenerated: "AI_GENERATED",
} as const;

export type CatalogStatus = (typeof CatalogStatus)[keyof typeof CatalogStatus];

export interface RecipeCategory {
  id: string;
  name: string;
}

export interface RecipeCategoryRequest {
  name: string;
}

/**
 * Lacto-ovo vegetarian (eggs and milk allowed) tag of an ingredient — BE `VegetarianStatus`. A recipe counts as
 * vegetarian only when every ingredient is `VEGETARIAN`; `UNKNOWN` = not tagged yet.
 */
export const VegetarianStatus = {
  Vegetarian: "VEGETARIAN",
  NonVegetarian: "NON_VEGETARIAN",
  Unknown: "UNKNOWN",
} as const;

export type VegetarianStatus = (typeof VegetarianStatus)[keyof typeof VegetarianStatus];

/** Flat catalog entity — BE `IngredientResponse` (`/api/v1/ingredients`). See `RecipeIngredientItem` for recipe rows. */
export interface Ingredient {
  id: string;
  name: string;
  status: CatalogStatus;
  /** Number of recipe rows using it — the BE refuses to delete it while > 0 (409 `INGREDIENT_IN_USE`). */
  usageCount?: number;
  /** Only on `GET /ingredients/{id}` (and create/update responses) — the paged list omits it. */
  aliases?: IngredientAlias[];
  /** Allergens tagged on it, inactive ones included. Optional only for an older BE that predates V67. */
  allergens?: Allergen[];
  /** Optional only for an older BE that predates V68. */
  vegetarianStatus?: VegetarianStatus;
}

/** `POST`/`PUT /api/v1/ingredients` — no unit: the unit lives on each recipe row (`IngredientEmbeddedRequest.unitId`). */
export interface IngredientRequest {
  name: string;
  /** Create only (max 20) — the BE ignores it on update; edit aliases via `/ingredients/{id}/aliases`. */
  aliases?: SaveIngredientAliasRequest[];
  /**
   * Max 20. On PUT: omitted/`null` keeps the current set, `[]` clears it, a list replaces it. Newly added ids must be
   * active (400 `INVALID_ALLERGEN_SELECTION`); ids already tagged stay allowed even after an admin deactivates them.
   */
  allergenIds?: string[];
  /** Omitted: `UNKNOWN` on create, unchanged on update. */
  vegetarianStatus?: VegetarianStatus;
}

/** Flat catalog entity — BE `ToolResponse` (`/api/v1/tools`). */
export interface Tool {
  id: string;
  name: string;
  status: CatalogStatus;
  /** Number of recipe rows using it — the BE refuses to delete it while > 0 (409 `TOOL_IN_USE`). */
  usageCount?: number;
}

export interface ToolRequest {
  name: string;
}

/** recipe↔ingredient link — standalone `RecipeIngredientController` (`/api/v1/recipe-ingredients`),
 * BE `RecipeIngredientResponse`. NOT the shape embedded in `ApiRecipe.ingredients[]` — see `RecipeIngredientItem`. */
export interface RecipeIngredientLink {
  id: string;
  recipeId?: string;
  ingredientId: string;
  ingredientName: string;
  ingredientStatus?: CatalogStatus;
  quantity: number;
  /** `null` when the row has no unit. */
  unitId: string | null;
  unitName?: string | null;
  note?: string;
}

/** `ApiRecipe.ingredients[]` — BE `RecipeIngredientItemResponse`. `id` is the `RecipeIngredient` row id
 * (send it as `recipeIngredientId` to the standalone step endpoints — Luồng A); `ingredientId` is the
 * catalog id (send it as `ingredientId` in `POST`/`PUT /recipes` — Luồng B). Every row points at a catalog
 * entry; `ingredientStatus = AI_GENERATED` means that entry is not approved yet. */
export interface RecipeIngredientItem {
  id: string;
  ingredientId: string;
  ingredientName: string;
  ingredientStatus?: CatalogStatus;
  note?: string;
  /** Unit from `/api/v1/units`; `null` when the row has no unit. */
  unitId: string | null;
  unitName?: string | null;
  quantity: number;
}

/** `ApiRecipe.tools[]` — BE `RecipeToolItemResponse`. `id` = `RecipeTool` row id (→ `recipeToolId`, Luồng A);
 * `toolId` = catalog id (→ `toolId` in `POST`/`PUT /recipes`, Luồng B). Display name is `toolName`. */
export interface RecipeToolItem {
  id: string;
  toolId: string;
  toolName: string;
  /** `AI_GENERATED` = catalog entry not approved yet (see `RecipeIngredientItem.ingredientStatus`). */
  toolStatus?: CatalogStatus;
  note?: string;
  quantity: number;
}

export interface RecipeIngredientLinkRequest {
  recipeId: string;
  ingredientId: string;
  quantity: number;
  /** PUBLISHED unit from `/api/v1/units`; omit for no unit. */
  unitId?: string | null;
  note?: string;
}

/** recipe↔tool link — `RecipeToolController` (`/api/v1/recipe-tools`); also the shape embedded at
 * `ApiRecipe.tools[]`, where `recipeId` is omitted (redundant with the parent recipe). */
export interface RecipeToolLink {
  id: string;
  recipeId?: string;
  toolId: string;
  toolName: string;
  toolStatus?: CatalogStatus;
  quantity: number;
  note?: string;
}

export interface RecipeToolLinkRequest {
  recipeId: string;
  toolId: string;
  quantity: number;
  note?: string;
}

/** step↔ingredient link — `RecipeStepIngredientController` (`/api/v1/recipe-step-ingredients`, BE
 * `RecipeStepIngredientResponse`) and `ApiRecipeStep.ingredients[]` (BE `RecipeStepIngredientItemResponse`,
 * which omits `recipeStepId`). `id` is this STEP-link row's own id; `recipeIngredientId` is the FK back to
 * `ApiRecipe.ingredients[].id` (recipe-level row) — do not confuse the two. The unit is the recipe row's. */
export interface RecipeStepIngredientLink {
  id: string;
  recipeStepId?: string;
  recipeIngredientId: string;
  ingredientId: string;
  ingredientName: string;
  ingredientStatus?: CatalogStatus;
  quantity: number;
  unitId: string | null;
  unitName?: string | null;
  note?: string;
}

/** step↔tool link — `RecipeStepToolController` (`/api/v1/recipe-step-tools`) and `ApiRecipeStep.tools[]`
 * (BE `RecipeStepToolItemResponse`, no `recipeStepId`). `id` is this STEP-link row's own id; `recipeToolId`
 * is the FK back to `ApiRecipe.tools[].id` — do not confuse the two. */
export interface RecipeStepToolLink {
  id: string;
  recipeStepId?: string;
  recipeToolId: string;
  toolId: string;
  toolName: string;
  toolStatus?: CatalogStatus;
  quantity: number;
  note?: string;
}

/** [Luồng B] embedded in `RecipeRequest.ingredients` / `RecipeRequest.steps[].ingredients` — references the flat
 * ingredient catalog by id. Nested recipe-steps keep this shape (not `StepIngredientEmbeddedRequest`)
 * because at that point the recipe (and its `recipe-ingredients` rows) don't exist yet.
 * BE: `unitId`/`note` only apply on recipe-level rows and are ignored on step rows. */
export interface IngredientEmbeddedRequest {
  /** Required — a PUBLISHED catalog ingredient (400 `NOT_PUBLISHED` otherwise). On a step row it points back
   * at the recipe row with the same `ingredientId`. */
  ingredientId: string;
  quantity: number;
  /** Optional PUBLISHED unit from `/api/v1/units` (recipe-level rows only); omit/`null` for no unit. */
  unitId?: string | null;
  note?: string;
}

/** [Luồng B] embedded in `RecipeRequest.tools` / `RecipeRequest.steps[].tools` — references the flat tool catalog
 * by id. See `IngredientEmbeddedRequest` for why nested steps don't use `StepToolEmbeddedRequest`. */
export interface ToolEmbeddedRequest {
  /** Required — a PUBLISHED catalog tool, same rule as `IngredientEmbeddedRequest.ingredientId`. */
  toolId: string;
  quantity: number;
  note?: string;
}

/** [Luồng A] BE `StepIngredientEmbeddedRequest` — embedded in standalone `RecipeStepRequest.ingredients` /
 * `RecipeStepUpdateRequest.ingredients` (`POST`/`PUT /recipe-steps`). `recipeIngredientId` is the recipe's
 * existing ingredient row (`ApiRecipe.ingredients[].id`), NOT the ingredient catalog id. */
export interface StepIngredientEmbeddedRequest {
  recipeIngredientId: string;
  quantity: number;
  note?: string;
}

/** [Luồng A] BE `StepToolEmbeddedRequest` — `recipeToolId` is `ApiRecipe.tools[].id`, NOT the tool catalog id. */
export interface StepToolEmbeddedRequest {
  recipeToolId: string;
  quantity: number;
  note?: string;
}

/** [Luồng A] `POST`/`PUT /api/v1/recipe-step-ingredients` body — `RecipeStepIngredientController`.
 * `recipeIngredientId` = `ApiRecipe.ingredients[].id`. BE rejects (400) a second link of the same
 * recipe ingredient in one step, and a total across steps above the recipe-level quantity. */
export interface RecipeStepIngredientLinkRequest {
  recipeStepId: string;
  recipeIngredientId: string;
  quantity: number;
  note?: string;
}

/** [Luồng A] `POST`/`PUT /api/v1/recipe-step-tools` body — `RecipeStepToolController`.
 * `recipeToolId` = `ApiRecipe.tools[].id`. Same duplicate / over-quantity 400s as the ingredient variant. */
export interface RecipeStepToolLinkRequest {
  recipeStepId: string;
  recipeToolId: string;
  quantity: number;
  note?: string;
}

export interface ApiRecipeStep {
  id: string;
  recipeId: string;
  stepNumber: number;
  instruction: string;
  durationMinutes?: number;
  notes?: string;
  recipeStepType: ApiRecipeStepType;
  imageIds?: string[];
  imageUrls?: string[];
  ingredients: RecipeStepIngredientLink[];
  tools: RecipeStepToolLink[];
}

/** [Luồng B] embedded in `RecipeRequest.steps` (nested, `POST`/`PUT /recipes`) — keeps catalog `ingredientId`/`toolId`
 * refs via `IngredientEmbeddedRequest`/`ToolEmbeddedRequest` because at that point the recipe's ingredient/tool
 * rows don't exist yet. NOT used by the standalone `/recipe-steps` endpoints — see `RecipeStepRequest`/
 * `RecipeStepUpdateRequest` for those. */
export interface RecipeStepEmbeddedRequest {
  stepNumber: number;
  instruction: string;
  durationMinutes?: number;
  notes?: string;
  recipeStepType: ApiRecipeStepType;
  imageIds?: string[];
  ingredients?: IngredientEmbeddedRequest[];
  tools?: ToolEmbeddedRequest[];
}

/** [Luồng A] BE `RecipeStepUpdateRequest` — `PUT /recipe-steps/{id}` body. `ingredients`/`tools` reference the
 * recipe's existing ingredient/tool rows (`StepIngredientEmbeddedRequest`/`StepToolEmbeddedRequest`), not the
 * catalog. `durationMinutes` is optional (≥ 0 when given). */
export interface RecipeStepUpdateRequest {
  stepNumber: number;
  instruction: string;
  durationMinutes?: number;
  notes?: string;
  recipeStepType: ApiRecipeStepType;
  imageIds?: string[];
  ingredients?: StepIngredientEmbeddedRequest[];
  tools?: StepToolEmbeddedRequest[];
}

/** [Luồng A] BE `RecipeStepRequest` — `POST /recipe-steps` body (same fields as the update DTO plus `recipeId`). */
export interface RecipeStepRequest extends RecipeStepUpdateRequest {
  recipeId: string;
}

export interface ApiRecipe {
  id: string;
  userId: string;
  /** Creator's display info — added alongside `userId`, which is kept for backward compat. */
  user?: ApiUserSummary;
  categoryId?: string;
  title: string;
  description?: string;
  videoId?: string;
  videoUrl?: string;
  imageIds?: string[];
  imageUrls?: string[];
  difficulty?: ApiRecipeDifficulty;
  prepTimeMinutes?: number;
  cookTimeMinutes?: number;
  servings?: number;
  averageRating?: number;
  recipeStatus?: ApiRecipeStatus;
  createdAt: string;
  publishedAt?: string;
  viewCount?: number;
  bookmarkCount?: number;
  ratingCount?: number;
  /** From the ingredients' tags; `UNKNOWN` when at least one is not tagged yet. */
  vegetarianStatus?: VegetarianStatus;
  /** Allergens of the recipe's ingredients — on `GET /recipes/{id}` only, not on search rows. */
  allergens?: Allergen[];
  /** recipe-level tool rows (`RecipeToolItemResponse`) — not the flat catalog `Tool`, not `RecipeToolLink`. */
  tools: RecipeToolItem[];
  /** recipe-level ingredient rows (`RecipeIngredientItemResponse`) — not the flat catalog `Ingredient`, not `RecipeIngredientLink`. */
  ingredients: RecipeIngredientItem[];
  steps: ApiRecipeStep[];
}

/** `GET /api/v1/recipes/search` row — BE `RecipeSummaryResponse`: the recipe without its tools, ingredients
 * and steps (`stepCount` instead). Use `GET /recipes/{id}` for those. */
export type ApiRecipeSummary = Omit<ApiRecipe, "tools" | "ingredients" | "steps"> & {
  stepCount: number;
};

/** [Luồng B] `POST`/`PUT /api/v1/recipes`. `prepTimeMinutes`/`cookTimeMinutes` (≥ 0) and `servings` (≥ 1)
 * are optional since the post-7195e4f BE. */
export interface RecipeRequest {
  categoryId?: string;
  title: string;
  description?: string;
  videoId?: string;
  imageIds?: string[];
  difficulty: ApiRecipeDifficulty;
  prepTimeMinutes?: number;
  cookTimeMinutes?: number;
  servings?: number;
  recipeStatus: ApiRecipeStatus;
  tools: ToolEmbeddedRequest[];
  ingredients: IngredientEmbeddedRequest[];
  steps: RecipeStepEmbeddedRequest[];
}

/** One row-level validation failure from `POST /api/v1/recipes/import` (either `dryRun`). File-level errors
 * (wrong extension, too many sheets…) have `sheetName`, `rowNumber` and `column` all `null`.
 * `rowNumber` is the 1-based Excel row; `column` is the Excel column letter (A…L). */
export interface RecipeImportRowError {
  sheetName: string | null;
  rowNumber: number | null;
  column: string | null;
  message: string;
}

/** `POST /api/v1/recipes/import` response body (both `dryRun=true` preview and `dryRun=false` commit). */
export interface RecipeImportResult {
  dryRun: boolean;
  importedCount: number;
  recipes: ApiRecipe[];
}

export type CatalogImportResource = "ingredients" | "units" | "tools" | "recipe-categories";

/** `PUBLISHED`: an AI_GENERATED item got approved. `SKIPPED` rows can still gain aliases. */
export type CatalogImportAction = "CREATED" | "PUBLISHED" | "SKIPPED";

/** `POST /api/v1/{resource}/import` response body. Errors reuse `RecipeImportRowError` (column A name, B alias). */
export interface CatalogImportResult {
  dryRun: boolean;
  createdCount: number;
  publishedCount: number;
  skippedCount: number;
  aliasesAddedCount: number;
  rows: { rowNumber: number; name: string; action: CatalogImportAction; aliasesAdded?: string[] }[];
}

export interface RecipeSearchParams {
  userId?: string;
  categoryId?: string;
  search?: string;
  difficulty?: ApiRecipeDifficulty;
  recipeStatus?: ApiRecipeStatus;
}

export interface ApiUserSummary {
  id: string;
  avatarUrl?: string;
  fullName?: string;
}

/** BE `RecipeCommentResponse`. `createdAt`/`updatedAt` are ISO instants (with `Z`). A deleted comment that
 * still has replies keeps being returned, with `deleted = true` and `content` = "Bình luận đã bị xóa". */
export interface ApiRecipeComment {
  id: string;
  recipeId: string;
  userId: string;
  user?: ApiUserSummary;
  content: string;
  parentId?: string;
  deleted: boolean;
  replyCount: number;
  createdAt: string;
  updatedAt: string;
}

/** Max length of a comment's `content` (BE `@Size(max = 255)`, also `@NotBlank`). */
export const COMMENT_MAX_LENGTH = 255;

/** `POST /api/v1/recipe-comments`. A reply's parent must be on the same recipe and not deleted. */
export interface RecipeCommentRequest {
  recipeId: string;
  content: string;
  parentId?: string;
}

/** `PUT /api/v1/recipe-comments/{id}` — only the content can change (owner or ADMIN only). */
export interface RecipeCommentUpdateRequest {
  content: string;
}

export interface ApiRecipeRating {
  id: string;
  recipeId: string;
  customerId: string;
  /** users.id of the rater (BE 2026-12-07). Optional until every BE environment has it. */
  userId?: string;
  /** Rater's name/avatar; null when the BE couldn't resolve the user. */
  user?: ApiUserSummary | null;
  score: number;
  createdAt: string;
}

export interface RecipeRatingRequest {
  recipeId: string;
  score: number;
  recommId?: string;
}

export interface RecipeBookmark {
  id: string;
  recipeId: string;
  customerId: string;
  createdAt: string;
}

export interface RecipeBookmarkRequest {
  recipeId: string;
  recommId?: string;
}

/** `POST /api/v1/recipes/videos/render` request — `recipe/controller/RecipeVideoController.java`. */
export interface CreateRecipeVideoRequest {
  recipeId: string;
}

/** PLANNING: script and voices; GENERATING_CLIPS: AI clips; PROCESSING: Shotstack render. A cancelled render is FAILED. */
export type RecipeVideoRenderStatus = "PLANNING" | "GENERATING_CLIPS" | "PROCESSING" | "DONE" | "FAILED";

export type RecipeVideoRenderErrorCode =
  | "CANCELLED_BY_USER"
  | "SCRIPT_GENERATION_FAILED"
  | "RENDER_CREDIT_EXHAUSTED"
  | "RENDER_QUEUE_FULL"
  | "RENDER_INTERRUPTED"
  | "RENDER_FAILED";

/** BE `RecipeVideoRenderResponse`. */
export interface RecipeVideoRenderResponse {
  id: string;
  recipeId: string;
  /** Null until the render is sent to Shotstack. */
  renderId?: string | null;
  status: RecipeVideoRenderStatus;
  videoUrl?: string | null;
  /** Both only while GENERATING_CLIPS. */
  clipsFinished?: number | null;
  clipsTotal?: number | null;
  /** Technical English text — don't show it as is. */
  errorMessage?: string | null;
  /** Set on every FAILED render, null otherwise. */
  errorCode?: RecipeVideoRenderErrorCode | null;
  createdAt: string;
  completedAt?: string | null;
}

/** Status of a shared AI clip of the video clip library. */
export type VideoClipStatus = "PENDING" | "DONE" | "FAILED";

/**
 * BE `VideoActionClipResponse` (`GET /api/v1/recipes/videos/clips`): one camera angle (`variant`) of one baking
 * action (`actionCode`), shared by every recipe video. A DONE clip with an `errorMessage` failed its last retake and
 * still serves its previous footage.
 */
export interface VideoClip {
  id: string;
  actionCode: string;
  variant: number;
  prompt: string;
  status: VideoClipStatus;
  /** Only once the clip has footage. */
  url?: string | null;
  lengthSeconds?: number | null;
  /** Technical English text from the AI provider. */
  errorMessage?: string | null;
  updatedAt?: string | null;
}

// ─── Ingredient aliases ───
// The separate `ingredient_catalog` table and `/api/v1/management/ingredient-catalog/**` were dropped by the BE
// on 2026-11-22 (migration V52, commit 5a5dd82): `/api/v1/ingredients` IS the catalog now, and alternate names
// live at `/api/v1/ingredients/{ingredientId}/aliases` (`IngredientAliasController`).

/** BE `IngredientAliasResponse`. */
export interface IngredientAlias {
  id: string;
  ingredientId: string;
  alias: string;
  normalizedAlias: string;
  languageCode?: string;
  createdAt?: string;
}

/** BE `SaveIngredientAliasRequest` — `alias` NotBlank max 150; `languageCode` max 10, e.g. `vi`, `en`, `en-US`. */
export interface SaveIngredientAliasRequest {
  alias: string;
  languageCode?: string;
}

// ─── Measurement units ───
// `/api/v1/units` (`MeasurementUnitController`) — recipe ingredient rows reference a unit by `unitId`.

/** BE `MeasurementUnitAliasResponse`. */
export interface MeasurementUnitAlias {
  id: string;
  unitId: string;
  alias: string;
  normalizedAlias: string;
  createdAt?: string;
}

/** BE `MeasurementUnitResponse`. `aliases` only on single-item responses. */
export interface MeasurementUnit {
  id: string;
  name: string;
  status: CatalogStatus;
  /** Recipe ingredient rows using it — the BE refuses to delete it while > 0 (409 `UNIT_IN_USE`). */
  usageCount?: number;
  aliases?: MeasurementUnitAlias[];
}

/** BE `SaveMeasurementUnitAliasRequest` — `alias` max 50 chars. */
export interface SaveMeasurementUnitAliasRequest {
  alias: string;
}

/** `POST`/`PUT /api/v1/units` — `name` max 50 chars (400 `INVALID_UNIT_NAME`). */
export interface MeasurementUnitRequest {
  name: string;
  /** Create only (max 20) — edit aliases via `/units/{id}/aliases`. */
  aliases?: SaveMeasurementUnitAliasRequest[];
}

/** BE `ApproveCatalogItemRequest` (`PATCH .../{id}/approve`) — omit `name` to keep the AI-generated name. */
export interface ApproveCatalogItemRequest {
  name?: string;
}
