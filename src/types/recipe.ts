export type RecipeDifficulty = "easy" | "medium" | "hard";

export type RecipeStatus = "draft" | "published" | "reported";

export type RecipeVideoStatus = "not_generated" | "queued" | "processing" | "ready" | "failed";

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

export interface RecipeComment {
  id: string;
  recipeId: string;
  authorName: string;
  content: string;
  rating: number;
  createdAt: string;
}
