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

export interface RecipeCategory {
  id: string;
  name: string;
}

export interface RecipeCategoryRequest {
  name: string;
}

/** Flat catalog entity — `recipe/controller/IngredientController.java` (`/api/v1/ingredients`). No more per-recipe listing; see `RecipeIngredientResponse` for recipe↔ingredient links. */
export interface Ingredient {
  id: string;
  /** Only set when this response describes an ingredient in the context of one recipe. */
  recipeIngredientId?: string;
  recipeId?: string;
  name: string;
  rawName?: string;
  note?: string;
  /** Only meaningful in a per-recipe context; the catalog itself has no unit (may be null). */
  unit?: string;
  quantity?: number;
  catalogIngredientId?: string;
  aliases?: { id: string; alias: string; normalizedAlias?: string; languageCode?: string }[];
}

/** `POST`/`PUT /api/v1/ingredients` — BE `IngredientRequest` has no `unit`: the unit lives on each
 * recipe row (`IngredientEmbeddedRequest.unit` / `RecipeIngredientItem.unit`), not on the catalog. */
export interface IngredientRequest {
  name: string;
  aliases?: { alias: string; languageCode?: string }[];
}

/** Flat catalog entity — `recipe/controller/ToolController.java` (`/api/v1/tools`). */
export interface Tool {
  id: string;
  /** Only set when this response describes a tool in the context of one recipe. */
  recipeToolId?: string;
  recipeId?: string;
  name: string;
  rawName?: string;
  note?: string;
  quantity?: number;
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
  rawName?: string;
  quantity: number;
  unit: string;
  note?: string;
}

/** `ApiRecipe.ingredients[]` — BE `RecipeIngredientItemResponse`. `id` is the `RecipeIngredient` row id
 * (send it as `recipeIngredientId` to the standalone step endpoints — Luồng A); `ingredientId` is the
 * catalog id (send it as `ingredientId` in `POST`/`PUT /recipes` — Luồng B). The display name is
 * `ingredientName` (catalog name, or `rawName` when the row has no catalog entry). */
export interface RecipeIngredientItem {
  id: string;
  ingredientId: string;
  ingredientName: string;
  rawName?: string;
  note?: string;
  unit: string;
  quantity: number;
}

/** `ApiRecipe.tools[]` — BE `RecipeToolItemResponse`. `id` = `RecipeTool` row id (→ `recipeToolId`, Luồng A);
 * `toolId` = catalog id (→ `toolId` in `POST`/`PUT /recipes`, Luồng B). Display name is `toolName`. */
export interface RecipeToolItem {
  id: string;
  toolId: string;
  toolName: string;
  rawName?: string;
  note?: string;
  quantity: number;
}

export interface RecipeIngredientLinkRequest {
  recipeId: string;
  ingredientId: string;
  quantity: number;
  note?: string;
}

/** recipe↔tool link — `RecipeToolController` (`/api/v1/recipe-tools`); also the shape embedded at
 * `ApiRecipe.tools[]`, where `recipeId` is omitted (redundant with the parent recipe). */
export interface RecipeToolLink {
  id: string;
  recipeId?: string;
  toolId: string;
  toolName: string;
  rawName?: string;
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
 * `ApiRecipe.ingredients[].id` (recipe-level row) — do not confuse the two. `rawName` is the ingredient name
 * as typed on the step (may differ from the catalog `ingredientName`). */
export interface RecipeStepIngredientLink {
  id: string;
  recipeStepId?: string;
  recipeIngredientId: string;
  ingredientId: string;
  ingredientName: string;
  rawName?: string;
  quantity: number;
  unit: string;
  note?: string;
}

/** step↔tool link — `RecipeStepToolController` (`/api/v1/recipe-step-tools`) and `ApiRecipeStep.tools[]`
 * (BE `RecipeStepToolItemResponse`, no `recipeStepId`). `id` is this STEP-link row's own id; `recipeToolId`
 * is the FK back to `ApiRecipe.tools[].id` — do not confuse the two. `rawName` is the tool name as typed on
 * the step (may differ from the catalog `toolName`). */
export interface RecipeStepToolLink {
  id: string;
  recipeStepId?: string;
  recipeToolId: string;
  toolId: string;
  toolName: string;
  rawName?: string;
  quantity: number;
  note?: string;
}

/** [Luồng B] embedded in `RecipeRequest.ingredients` / `RecipeRequest.steps[].ingredients` — references the flat
 * ingredient catalog by id. Nested recipe-steps keep this shape (not `StepIngredientEmbeddedRequest`)
 * because at that point the recipe (and its `recipe-ingredients` rows) don't exist yet.
 * BE: `unit`/`note` only apply on recipe-level rows and are ignored on step rows. */
export interface IngredientEmbeddedRequest {
  ingredientId: string;
  quantity: number;
  unit?: string;
  note?: string;
}

/** [Luồng B] embedded in `RecipeRequest.tools` / `RecipeRequest.steps[].tools` — references the flat tool catalog
 * by id. See `IngredientEmbeddedRequest` for why nested steps don't use `StepToolEmbeddedRequest`. */
export interface ToolEmbeddedRequest {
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
  /** recipe-level tool rows (`RecipeToolItemResponse`) — not the flat catalog `Tool`, not `RecipeToolLink`. */
  tools: RecipeToolItem[];
  /** recipe-level ingredient rows (`RecipeIngredientItemResponse`) — not the flat catalog `Ingredient`, not `RecipeIngredientLink`. */
  ingredients: RecipeIngredientItem[];
  steps: ApiRecipeStep[];
}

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

/** One row-level validation failure from `POST /api/v1/recipes/import` (either `dryRun`). */
export interface RecipeImportRowError {
  sheetName: string;
  rowNumber: number;
  column: string;
  message: string;
}

/** `POST /api/v1/recipes/import` response body (both `dryRun=true` preview and `dryRun=false` commit). */
export interface RecipeImportResult {
  dryRun: boolean;
  importedCount: number;
  recipes: ApiRecipe[];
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

export interface ApiRecipeComment {
  id: string;
  recipeId: string;
  userId: string;
  user?: ApiUserSummary;
  content: string;
  parentId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface RecipeCommentRequest {
  recipeId: string;
  content: string;
  parentId?: string;
}

export interface ApiRecipeRating {
  id: string;
  recipeId: string;
  customerId: string;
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

/** `status` is a free-form string from the BE (`PROCESSING\|DONE\|FAILED`), not a closed enum in the DTO. */
export interface RecipeVideoRenderResponse {
  id: string;
  recipeId: string;
  renderId: string;
  status: string;
  videoUrl?: string;
}

// ─── Ingredient catalog management (BAKER_STAFF-only) ───
// `recipe/ingredientcatalog/controller/IngredientCatalogManagementController.java`, base `/api/v1/management/ingredient-catalog`.

export interface IngredientCatalogEntry {
  id: string;
  canonicalName: string;
  normalizedName: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SaveIngredientCatalogRequest {
  canonicalName: string;
}

export interface UpdateIngredientCatalogActiveRequest {
  active: boolean;
}

export interface IngredientAlias {
  id: string;
  catalogIngredientId: string;
  alias: string;
  normalizedAlias: string;
  languageCode?: string;
  createdAt: string;
}

export interface SaveIngredientAliasRequest {
  alias: string;
  languageCode?: string;
}

export const IngredientCatalogMatchType = {
  Exact: "EXACT",
  Partial: "PARTIAL",
  Fuzzy: "FUZZY",
} as const;

export type IngredientCatalogMatchType = (typeof IngredientCatalogMatchType)[keyof typeof IngredientCatalogMatchType];

export interface IngredientCatalogCandidate {
  catalogIngredientId: string;
  canonicalName: string;
  matchedName: string;
  similarity: number;
  matchType: IngredientCatalogMatchType | null;
}

export interface UnlinkedIngredientGroup {
  name: string;
  normalizedName: string;
  rowCount: number;
  spellings: string[];
  candidates: IngredientCatalogCandidate[];
}

export interface LinkByNameRequest {
  name: string;
  catalogIngredientId: string;
}

export interface LinkByNameResponse {
  catalogIngredientId: string;
  canonicalName: string;
  name: string;
  aliasCreated: boolean;
  linkedIngredientCount: number;
}
