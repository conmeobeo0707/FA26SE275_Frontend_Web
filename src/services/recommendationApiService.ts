import type { ApiEnvelope, KnowledgeResponse, RecipeRecommendationResponse, TrainingResponse } from "@/types";
import api from "./api";

export const recommendationApiService = {
  /** CUSTOMER only. `count` is 1-20, default 10. */
  async getRecommendations(count?: number): Promise<RecipeRecommendationResponse> {
    const res = await api.get<ApiEnvelope<RecipeRecommendationResponse>>("/api/v1/recommendations/recipes", {
      params: count ? { count } : undefined,
    });
    return res.data.data;
  },

  /**
   * ADMIN only. `k` is 1-20, default 10. Synchronous and slow, so it gets a long timeout and must not be retried.
   * 201 on success (check `active`); 400 `INVALID_K` / `NOT_ENOUGH_TRAINING_DATA`; 422 `TRAINING_FAILED`.
   */
  async trainModel(k?: number): Promise<TrainingResponse> {
    const res = await api.post<ApiEnvelope<TrainingResponse>>(
      "/api/v1/admin/recommendations/models/train",
      undefined,
      { params: k ? { k } : undefined, timeout: 120_000 },
    );
    return res.data.data;
  },

  /** ADMIN only. Data lags up to 5 minutes behind the latest likes/ratings. */
  async getKnowledge(): Promise<KnowledgeResponse> {
    const res = await api.get<ApiEnvelope<KnowledgeResponse>>("/api/v1/admin/recommendations/knowledge");
    return res.data.data;
  },
};
