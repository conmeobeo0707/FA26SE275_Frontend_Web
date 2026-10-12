import type { PaginatedResponse } from "./common";

export interface Comment {
  id: string;
  recipeId: string;
  authorName: string;
  content: string;
  createdAt: string;
  reply?: string;
  repliedAt?: string;
}

export interface CommentCreateDTO {
  recipeId: string;
  content: string;
}

export interface CommentUpdateDTO {
  reply?: string;
}

export interface Rating {
  recipeId: string;
  average: number;
  count: number;
  distribution: Record<1 | 2 | 3 | 4 | 5, number>;
}

export type CommentListResponse = PaginatedResponse<Comment>;
