import type { ApiRecipe } from "./recipeApi";

/** `recommendation/controller/RecipeRecommendationController.java` (`/api/v1/recommendations/recipes`, CUSTOMER only). */
export interface RecipeRecommendationItem {
  recipe: ApiRecipe;
  /** 0-1. */
  score: number;
  /** 1-2 short reasons the recipe was recommended. */
  reasons: string[];
}

export interface RecipeRecommendationResponse {
  /** null = currently using the default feature weights; an int means a trained model of that version is active. */
  modelVersion: number | null;
  /** Echo back when the customer views/bookmarks/rates a recipe sourced from this list, for attribution. */
  recommId: string;
  recipes: RecipeRecommendationItem[];
}

export interface RecommendationWeights {
  content: number;
  skill: number;
  hobby: number;
  collaborative: number;
  quality: number;
}

export interface RecommendationEvalMetrics {
  hitRate: number;
  mrr: number;
  coverage: number;
}

/** `admin/controller/AdminRecommendationController.java` (`POST /api/v1/admin/recommendations/models/train`, ADMIN only). */
export interface TrainingResponse {
  modelId: string;
  modelVersion: number;
  active: boolean;
  trainingSamples: number;
  positiveSamples: number;
  testCustomers: number;
  k: number;
  finalLoss: number;
  weights: RecommendationWeights;
  baseline: RecommendationEvalMetrics;
  defaultWeights: RecommendationEvalMetrics;
  trained: RecommendationEvalMetrics;
  /** Metrics of the configuration that was in use when training ran, on the same test set. */
  current?: RecommendationEvalMetrics | null;
  /** Model version `current` belongs to; null = default weights. */
  comparedWithVersion?: number | null;
  note: string;
}

export interface SkillFitEntry {
  skillLevel: string;
  difficulty: string;
  fit: number;
}

export interface LearnedHobbyCategory {
  /** null when the recipe category is unknown. */
  category: string | null;
  likes: number;
  /** How many times the likes rate is vs. the average. */
  lift: number;
  /** 0-1 strength used when recommending. */
  score: number;
}

export interface LearnedHobby {
  hobby: string;
  likes: number;
  categories: LearnedHobbyCategory[];
}

/** `GET /api/v1/admin/recommendations/knowledge` (ADMIN only). Data lags up to 5 minutes. */
export interface KnowledgeResponse {
  /** Distinct ingredients across PUBLISHED recipes. */
  ingredients: number;
  ingredientAliases: number;
  publishedRecipes: number;
  /** Bookmarks + 4-5 star ratings. */
  likes: number;
  skillFit: SkillFitEntry[];
  learnedHobbies: LearnedHobby[];
  /** null = currently using the default feature weights. */
  activeModelVersion: number | null;
  weightsInUse: RecommendationWeights;
}
