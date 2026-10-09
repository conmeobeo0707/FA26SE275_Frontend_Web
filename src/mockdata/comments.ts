import type { Comment, Rating } from "@/types";

export const mockComments: Comment[] = [
  { id: "comment-1", recipeId: "recipe-1", authorName: "Jordan K.", content: "Came out perfectly crusty! Best sourdough recipe I've tried.", createdAt: "2025-01-20T00:00:00.000Z" },
  { id: "comment-2", recipeId: "recipe-1", authorName: "Priya S.", content: "Great instructions, though my crumb was a bit denser than expected.", createdAt: "2025-02-02T00:00:00.000Z", reply: "Try increasing hydration slightly next time!", repliedAt: "2025-02-03T00:00:00.000Z" },
  { id: "comment-3", recipeId: "recipe-2", authorName: "Alex T.", content: "Kids loved these cookies.", createdAt: "2025-02-15T00:00:00.000Z" },
];

export const mockRatings: Rating[] = [
  { recipeId: "recipe-1", average: 4.8, count: 132, distribution: { 1: 1, 2: 2, 3: 6, 4: 28, 5: 95 } },
  { recipeId: "recipe-2", average: 4.6, count: 89, distribution: { 1: 1, 2: 2, 3: 8, 4: 25, 5: 53 } },
];
