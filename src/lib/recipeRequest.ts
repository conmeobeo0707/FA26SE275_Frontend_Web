import {
  ApiRecipeDifficulty,
  ApiRecipeStatus,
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

/** True when the recipe has an ingredient/tool not matched to the catalog (possible on recipes from video
 * extraction). Such a recipe can't be saved at all — every create/update row needs `ingredientId`/`toolId` —
 * so the user must pick each one from the catalog (or remove it) in the editor first. */
export function hasUnmatchedItems(recipe: Pick<ApiRecipe, "ingredients" | "tools" | "steps">): boolean {
  return (
    recipe.ingredients.some((row) => !row.ingredientId) ||
    recipe.tools.some((row) => !row.toolId) ||
    recipe.steps.some((step) => step.ingredients.some((link) => !link.ingredientId) || step.tools.some((link) => !link.toolId))
  );
}

/**
 * `PUT /api/v1/recipes/{id}` is a FULL REPLACE: any list left out (or sent as `[]`) is deleted. This turns a
 * `RecipeResponse` back into a complete `RecipeRequest` — every image, every row, every recipe-level `unit`
 * (required by the BE) — so a status-only change (Ẩn / Đăng) never wipes data. Drops response-only fields
 * (`id`, `*Name`, `*Url`). Only call when `hasUnmatchedItems(recipe)` is false; an unmatched row would be lost.
 */
export function recipeToRequest(recipe: ApiRecipe, overrides: Partial<RecipeRequest> = {}): RecipeRequest {
  const ingredients: IngredientEmbeddedRequest[] = recipe.ingredients.flatMap((row) =>
    row.ingredientId ? [{ ingredientId: row.ingredientId, quantity: row.quantity ?? 0, unit: row.unit, note: row.note }] : [],
  );
  const tools: ToolEmbeddedRequest[] = recipe.tools.flatMap((row) =>
    row.toolId ? [{ toolId: row.toolId, quantity: row.quantity ?? 1, note: row.note }] : [],
  );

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
        ingredients: step.ingredients.flatMap((link) =>
          link.ingredientId ? [{ ingredientId: link.ingredientId, quantity: link.quantity, note: link.note }] : [],
        ),
        tools: step.tools.flatMap((link) => (link.toolId ? [{ toolId: link.toolId, quantity: link.quantity, note: link.note }] : [])),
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
