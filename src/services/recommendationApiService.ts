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

  /** ADMIN only. `k` is 1-20, default 10. Returns 201 on success, 400 if there isn't enough training data yet. */
  async trainModel(k?: number): Promise<TrainingResponse> {
    const res = await api.post<ApiEnvelope<TrainingResponse>>(
      "/api/v1/admin/recommendations/models/train",
      undefined,
      { params: k ? { k } : undefined },
    );
    return res.data.data;
  },

  /** ADMIN only. Data lags up to 5 minutes behind the latest likes/ratings. */
  async getKnowledge(): Promise<KnowledgeResponse> {
    const res = await api.get<ApiEnvelope<KnowledgeResponse>>("/api/v1/admin/recommendations/knowledge");
    return res.data.data;
  },
};
