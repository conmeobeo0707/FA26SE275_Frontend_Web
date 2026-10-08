export interface Comment {
  id: string;
  recipeId: string;
  authorName: string;
  content: string;
  createdAt: string;
  reply?: string;
  repliedAt?: string;
}

export interface Rating {
  recipeId: string;
  average: number;
  count: number;
  distribution: Record<1 | 2 | 3 | 4 | 5, number>;
}
