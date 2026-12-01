import type { ApiRecipe, ApiRecipeDifficulty, ApiRecipeSummary, Recipe, RecipeDifficulty } from "@/types";

export const RECIPE_PLACEHOLDER_IMAGE = "https://placehold.co/800x450/f5e6d3/8b4513?text=Recipe";

const DIFFICULTY_MAP: Record<ApiRecipeDifficulty, RecipeDifficulty> = {
  EASY: "easy",
  MEDIUM: "medium",
  HARD: "hard",
};

export function apiDifficultyToUi(difficulty?: ApiRecipeDifficulty): RecipeDifficulty {
  return difficulty ? DIFFICULTY_MAP[difficulty] : "medium";
}

/**
 * Adapts the real `ApiRecipe` DTO onto the mock-era `Recipe` shape that
 * `RecipeCard` renders, so the existing card component doesn't need to
 * change. Fields the backend doesn't expose on this DTO (author display
 * name, aggregate rating/review count, category display name) fall back to
 * honest defaults rather than fabricated values — see inline notes.
 */
export function mapApiRecipeToCard(recipe: ApiRecipe | ApiRecipeSummary, categoryName?: string): Recipe {
  return {
    id: recipe.id,
    title: recipe.title,
    description: recipe.description ?? "",
    imageUrl: recipe.imageUrls?.[0] ?? RECIPE_PLACEHOLDER_IMAGE,
    authorId: recipe.userId,
    // Backend only returns the author's userId here, not a display name —
    // resolving that would need a separate user lookup per recipe.
    authorName: recipe.userId,
    category: categoryName ?? "",
    difficulty: apiDifficultyToUi(recipe.difficulty),
    // "HIDDEN" (admin-moderated) and "PERSONAL" (customer's private video-extracted recipe) have
    // no FE card equivalent; treat both like a draft rather than showing them as published.
    status: recipe.recipeStatus === "PUBLISHED" ? "published" : "draft",
    durationMinutes: (recipe.prepTimeMinutes ?? 0) + (recipe.cookTimeMinutes ?? 0),
    // Search results (`ApiRecipeSummary`) carry no ingredients/steps; the card doesn't show them anyway.
    ingredients:
      "ingredients" in recipe
        ? recipe.ingredients.map((ingredient) =>
            [ingredient.quantity, ingredient.unitName, ingredient.ingredientName].filter(Boolean).join(" "),
          )
        : [],
    steps:
      "steps" in recipe
        ? recipe.steps
            .slice()
            .sort((a, b) => a.stepNumber - b.stepNumber)
            .map((step) => ({
              order: step.stepNumber,
              // Backend steps only have an instruction, no separate title.
              title: `Step ${step.stepNumber}`,
              description: step.instruction,
              imageUrl: step.imageUrls?.[0],
            }))
        : [],
    // No aggregate rating on this DTO — recipeRatingService has the raw
    // per-user scores if a page needs a real average (see RecipeDetails.tsx).
    rating: 0,
    reviewCount: 0,
    videoStatus: recipe.videoUrl ? "ready" : "not_generated",
    videoUrl: recipe.videoUrl,
    createdAt: recipe.createdAt,
  };
}
