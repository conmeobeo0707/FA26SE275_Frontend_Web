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
  recipeId?: string;
  name: string;
  unit: string;
  quantity?: number;
  catalogIngredientId?: string;
}

export interface IngredientRequest {
  name: string;
  unit: string;
}

/** Flat catalog entity — `recipe/controller/ToolController.java` (`/api/v1/tools`). */
export interface Tool {
  id: string;
  recipeId?: string;
  name: string;
  quantity?: number;
}

export interface ToolRequest {
  name: string;
}

/** recipe↔ingredient link — `RecipeIngredientController` (`/api/v1/recipe-ingredients`). */
export interface RecipeIngredientLink {
  id: string;
  recipeId: string;
  ingredientId: string;
  ingredientName: string;
  quantity: number;
  unit: string;
}

export interface RecipeIngredientLinkRequest {
  recipeId: string;
  ingredientId: string;
  quantity: number;
}

/** recipe↔tool link — `RecipeToolController` (`/api/v1/recipe-tools`). */
export interface RecipeToolLink {
  id: string;
  recipeId: string;
  toolId: string;
  toolName: string;
  quantity: number;
}

export interface RecipeToolLinkRequest {
  recipeId: string;
  toolId: string;
  quantity: number;
}

/** step↔ingredient link — `RecipeStepIngredientController` (`/api/v1/recipe-step-ingredients`). */
export interface RecipeStepIngredientLink {
  id: string;
  recipeStepId: string;
  ingredientId: string;
  ingredientName: string;
  quantity: number;
  unit: string;
}

/** step↔tool link — `RecipeStepToolController` (`/api/v1/recipe-step-tools`). */
export interface RecipeStepToolLink {
  id: string;
  recipeStepId: string;
  toolId: string;
  toolName: string;
  quantity: number;
}

/** embedded in `RecipeRequest.ingredients` / `RecipeStepRequest.ingredients` — references the flat ingredient catalog by id. */
export interface IngredientEmbeddedRequest {
  ingredientId: string;
  quantity: number;
}

/** embedded in `RecipeRequest.tools` / `RecipeStepRequest.tools` — references the flat tool catalog by id. */
export interface ToolEmbeddedRequest {
  toolId: string;
  quantity: number;
}

export interface ApiRecipeStep {
  id: string;
  recipeId: string;
  stepNumber: number;
  instruction: string;
  durationMinutes: number;
  notes?: string;
  recipeStepType: ApiRecipeStepType;
  imageIds?: string[];
  imageUrls?: string[];
  ingredients: RecipeStepIngredientLink[];
  tools: RecipeStepToolLink[];
}

export interface RecipeStepEmbeddedRequest {
  stepNumber: number;
  instruction: string;
  durationMinutes: number;
  notes?: string;
  recipeStepType: ApiRecipeStepType;
  imageIds?: string[];
  ingredients?: IngredientEmbeddedRequest[];
  tools?: ToolEmbeddedRequest[];
}

/** full request shape for `POST /recipe-steps`; `PUT /recipe-steps/{id}` uses the same shape minus `recipeId`. */
export interface RecipeStepRequest extends RecipeStepEmbeddedRequest {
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
  /** catalog-shaped, NOT the link entity — see API_REFERENCE.md anomaly #16. */
  tools: Tool[];
  /** catalog-shaped, NOT the link entity — see API_REFERENCE.md anomaly #16. */
  ingredients: Ingredient[];
  steps: ApiRecipeStep[];
}

export interface RecipeRequest {
  categoryId?: string;
  title: string;
  description?: string;
  videoId?: string;
  imageIds?: string[];
  difficulty: ApiRecipeDifficulty;
  prepTimeMinutes: number;
  cookTimeMinutes: number;
  servings: number;
  recipeStatus: ApiRecipeStatus;
  tools: ToolEmbeddedRequest[];
  ingredients: IngredientEmbeddedRequest[];
  steps: RecipeStepEmbeddedRequest[];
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
