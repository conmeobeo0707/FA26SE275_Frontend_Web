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

export interface RecipeCategory {
  id: string;
  name: string;
}

export interface RecipeCategoryRequest {
  name: string;
}

export interface Ingredient {
  id: string;
  recipeId: string;
  name: string;
  unit: string;
  quantity: number;
}

export interface IngredientRequest {
  recipeId: string;
  name: string;
  unit: string;
  quantity: number;
}

export interface IngredientEmbeddedRequest {
  name: string;
  unit: string;
  quantity: number;
}

export interface ApiRecipeStep {
  id: string;
  recipeId: string;
  stepNumber: number;
  instruction: string;
  imageIds?: string[];
  imageUrls?: string[];
}

export interface RecipeStepRequest {
  recipeId: string;
  stepNumber: number;
  instruction: string;
  imageIds?: string[];
}

export interface RecipeStepEmbeddedRequest {
  stepNumber: number;
  instruction: string;
  imageIds?: string[];
}

export interface Tool {
  id: string;
  recipeId: string;
  name: string;
}

export interface ToolRequest {
  recipeId: string;
  name: string;
}

export interface ToolEmbeddedRequest {
  name: string;
}

export interface ApiRecipe {
  id: string;
  userId: string;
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
  recipeStatus?: ApiRecipeStatus;
  createdAt: string;
  tools: Tool[];
  ingredients: Ingredient[];
  steps: ApiRecipeStep[];
}

export interface RecipeRequest {
  categoryId?: string;
  title: string;
  description?: string;
  videoId?: string;
  imageIds?: string[];
  difficulty?: ApiRecipeDifficulty;
  prepTimeMinutes?: number;
  cookTimeMinutes?: number;
  servings?: number;
  recipeStatus?: ApiRecipeStatus;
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
  avatar_url?: string;
  full_name?: string;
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
}

export interface RecipeBookmark {
  id: string;
  recipeId: string;
  customerId: string;
  createdAt: string;
}

export interface RecipeBookmarkRequest {
  recipeId: string;
}
