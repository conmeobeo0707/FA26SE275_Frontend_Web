import {
  ApiRecipeDifficulty,
  ApiRecipeStatus,
  CatalogStatus,
  type ApiRecipe,
  type IngredientEmbeddedRequest,
  type RecipeRequest,
  type ToolEmbeddedRequest,
} from "@/types";

/**
 * Editor-local key for a recipe-level row (step rows carry the same key to say which recipe row they use).
 * Never sent to the BE — the request links step rows to recipe rows by `ingredientId` / `toolId`.
 */
export const rowRef = (prefix: "i" | "t", rowId: string) => `${prefix}-${rowId}`;

/** True when the recipe uses an ingredient/tool whose catalog entry is still `AI_GENERATED` (not approved yet,
 * possible on recipes from video extraction). Such a recipe can't be saved — create/update only accepts
 * PUBLISHED items (400 `NOT_PUBLISHED`) — until each one is approved or swapped for a published item. */
export function hasUnpublishedItems(recipe: Pick<ApiRecipe, "ingredients" | "tools">): boolean {
  return (
    recipe.ingredients.some((row) => row.ingredientStatus === CatalogStatus.AiGenerated) ||
    recipe.tools.some((row) => row.toolStatus === CatalogStatus.AiGenerated)
  );
}

/**
 * `PUT /api/v1/recipes/{id}` is a FULL REPLACE: any list left out (or sent as `[]`) is deleted. This turns a
 * full `RecipeResponse` (from `GET /recipes/{id}`, never a search summary) back into a complete `RecipeRequest`
 * — every image, every row, every recipe-level `unitId` — so a re-save never wipes data. (Status changes
 * use `PATCH /recipes/{id}/status` via `recipeApiService.updateStatus`, not this.)
 * Drops response-only fields (`id`, `*Name`, `*Url`, `*Status`).
 */
export function recipeToRequest(recipe: ApiRecipe, overrides: Partial<RecipeRequest> = {}): RecipeRequest {
  const ingredients: IngredientEmbeddedRequest[] = recipe.ingredients.map((row) => ({
    ingredientId: row.ingredientId,
    quantity: row.quantity ?? 0,
    unitId: row.unitId ?? undefined,
    note: row.note,
  }));
  const tools: ToolEmbeddedRequest[] = recipe.tools.map((row) => ({ toolId: row.toolId, quantity: row.quantity ?? 1, note: row.note }));

  return {
    categoryId: recipe.categoryId,
    title: recipe.title,
    description: recipe.description,
    videoId: recipe.videoId,
    imageIds: recipe.imageIds ?? [],
    difficulty: recipe.difficulty ?? ApiRecipeDifficulty.Easy,
    prepTimeMinutes: recipe.prepTimeMinutes,
    cookTimeMinutes: recipe.cookTimeMinutes,
    servings: recipe.servings,
    recipeStatus: recipe.recipeStatus ?? ApiRecipeStatus.Draft,
    ingredients,
    tools,
    steps: recipe.steps
      .slice()
      .sort((a, b) => a.stepNumber - b.stepNumber)
      .map((step, index) => ({
        // Re-sequenced 1..n: the BE turns a gap/duplicate into a 500, not a 400 (RecipeMediaHelper).
        stepNumber: index + 1,
        instruction: step.instruction,
        durationMinutes: step.durationMinutes ?? 0,
        notes: step.notes,
        recipeStepType: step.recipeStepType,
        imageIds: step.imageIds ?? [],
        // Step quantities must be round-tripped too — the BE checks them against the recipe-level ones.
        ingredients: step.ingredients.map((link) => ({ ingredientId: link.ingredientId, quantity: link.quantity, note: link.note })),
        tools: step.tools.map((link) => ({ toolId: link.toolId, quantity: link.quantity, note: link.note })),
      })),
    ...overrides,
  };
}

/**
 * Media ids may each be used only once per recipe (BE `RecipeMediaHelper`, which answers a duplicate with a
 * 500 rather than a 400) — returns true if any image id repeats across the cover list and every step.
 */
export function hasDuplicateMedia(request: Pick<RecipeRequest, "imageIds" | "videoId" | "steps">): boolean {
  const ids = [...(request.imageIds ?? []), ...request.steps.flatMap((step) => step.imageIds ?? [])];
  if (request.videoId) ids.push(request.videoId);
  return new Set(ids).size !== ids.length;
}
