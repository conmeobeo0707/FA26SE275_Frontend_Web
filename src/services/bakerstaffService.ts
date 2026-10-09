import { mockRecipes } from "@/mockdata/recipes";
import { mockComments, mockRatings } from "@/mockdata/comments";
import type { Comment, Rating, Recipe, RecipeVideoStatus } from "@/types";

/**
 * Mock bakerstaff service (recipe authoring, AI video generation, comments,
 * ratings). Replace internals with real API calls once the backend is
 * available.
 */
export const bakerstaffService = {
  async listRecipes(authorId: string): Promise<Recipe[]> {
    return Promise.resolve(mockRecipes.filter((recipe) => recipe.authorId === authorId));
  },
  async getRecipe(id: string): Promise<Recipe | undefined> {
    return Promise.resolve(mockRecipes.find((recipe) => recipe.id === id));
  },
  async createRecipe(input: Omit<Recipe, "id" | "rating" | "reviewCount" | "videoStatus" | "createdAt">): Promise<Recipe> {
    const recipe: Recipe = {
      ...input,
      id: `recipe-${Date.now()}`,
      rating: 0,
      reviewCount: 0,
      videoStatus: "not_generated",
      createdAt: new Date().toISOString(),
    };
    mockRecipes.push(recipe);
    return recipe;
  },
  async updateRecipe(id: string, changes: Partial<Recipe>): Promise<Recipe> {
    const recipe = mockRecipes.find((candidate) => candidate.id === id);
    if (!recipe) throw new Error("Recipe not found");
    Object.assign(recipe, changes);
    return recipe;
  },
  async deleteRecipe(id: string): Promise<void> {
    const index = mockRecipes.findIndex((candidate) => candidate.id === id);
    if (index !== -1) mockRecipes.splice(index, 1);
  },

  async triggerAiVideoGeneration(recipeId: string): Promise<RecipeVideoStatus> {
    const recipe = mockRecipes.find((candidate) => candidate.id === recipeId);
    if (!recipe) throw new Error("Recipe not found");
    recipe.videoStatus = "queued";
    // Mock-only: a real backend would enqueue an async generation job here.
    setTimeout(() => {
      recipe.videoStatus = "processing";
    }, 1500);
    return recipe.videoStatus;
  },

  async listComments(recipeId: string): Promise<Comment[]> {
    return Promise.resolve(mockComments.filter((comment) => comment.recipeId === recipeId));
  },
  async replyToComment(id: string, reply: string): Promise<Comment> {
    const comment = mockComments.find((candidate) => candidate.id === id);
    if (!comment) throw new Error("Comment not found");
    comment.reply = reply;
    comment.repliedAt = new Date().toISOString();
    return comment;
  },

  async getRating(recipeId: string): Promise<Rating | undefined> {
    return Promise.resolve(mockRatings.find((rating) => rating.recipeId === recipeId));
  },
};
