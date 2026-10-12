import type { PaginatedResponse } from "./common";

export const RecipeDifficulty = {
  Easy: "easy",
  Medium: "medium",
  Hard: "hard",
} as const;

export type RecipeDifficulty = (typeof RecipeDifficulty)[keyof typeof RecipeDifficulty];

export const RecipeStatus = {
  Draft: "draft",
  Published: "published",
  Reported: "reported",
} as const;

export type RecipeStatus = (typeof RecipeStatus)[keyof typeof RecipeStatus];

export const RecipeVideoStatus = {
  NotGenerated: "not_generated",
  Queued: "queued",
  Processing: "processing",
  Ready: "ready",
  Failed: "failed",
} as const;

export type RecipeVideoStatus = (typeof RecipeVideoStatus)[keyof typeof RecipeVideoStatus];

export interface RecipeStep {
  order: number;
  title: string;
  description: string;
  imageUrl?: string;
  videoUrl?: string;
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
  status: RecipeStatus;
  durationMinutes: number;
  ingredients: string[];
  steps: RecipeStep[];
  rating: number;
  reviewCount: number;
  videoStatus: RecipeVideoStatus;
  videoUrl?: string;
  createdAt: string;
}

export interface RecipeCreateDTO {
  title: string;
  description: string;
  imageUrl: string;
  category: string;
  difficulty: RecipeDifficulty;
  durationMinutes: number;
  ingredients: string[];
  steps: RecipeStep[];
}

export interface RecipeUpdateDTO {
  title?: string;
  description?: string;
  imageUrl?: string;
  category?: string;
  difficulty?: RecipeDifficulty;
  status?: RecipeStatus;
  durationMinutes?: number;
  ingredients?: string[];
  steps?: RecipeStep[];
}

export interface RecipeComment {
  id: string;
  recipeId: string;
  authorName: string;
  content: string;
  rating: number;
  createdAt: string;
}

export interface RecipeCommentCreateDTO {
  recipeId: string;
  content: string;
  rating: number;
}

export type RecipeListResponse = PaginatedResponse<Recipe>;
export type RecipeCommentListResponse = PaginatedResponse<RecipeComment>;
