// UI-facing display shape rendered by `RecipeCard` (public "Recipes" browse page), adapted from
// `ApiRecipe` by `src/lib/recipeAdapters.ts` — not the wire format, see `ApiRecipe` in `recipeApi.ts`.

import type { VegetarianStatus } from "./recipeApi";

export type RecipeDifficulty = "easy" | "medium" | "hard";

export type RecipeVideoStatus = "not_generated" | "ready";

export interface RecipeStepDisplay {
  order: number;
  title: string;
  description: string;
  imageUrl?: string;
}

export interface Recipe {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  authorId: string;
  authorName: string;
  category: string;
  difficulty: RecipeDifficulty;
  status: "draft" | "published";
  durationMinutes: number;
  ingredients: string[];
  steps: RecipeStepDisplay[];
  rating: number;
  reviewCount: number;
  vegetarianStatus?: VegetarianStatus;
  videoStatus: RecipeVideoStatus;
  videoUrl?: string;
  createdAt: string;
}
