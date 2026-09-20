import { mockRecipeComments, mockRecipes } from "@/mockdata/recipes";
import type { Recipe, RecipeComment } from "@/types";

/**
 * Mock recipe service. Replace bodies with real `api` (axios) calls once
 * the backend is available — signatures are designed to stay stable.
 */
export const recipeService = {
  async list(): Promise<Recipe[]> {
    return Promise.resolve(mockRecipes);
  },

  async getById(id: string): Promise<Recipe | undefined> {
    return Promise.resolve(mockRecipes.find((recipe) => recipe.id === id));
  },

  async getComments(recipeId: string): Promise<RecipeComment[]> {
    return Promise.resolve(mockRecipeComments.filter((comment) => comment.recipeId === recipeId));
  },
};
