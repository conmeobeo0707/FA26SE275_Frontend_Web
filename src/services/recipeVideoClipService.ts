import type { ApiEnvelope, VideoClip } from "@/types";
import api from "./api";

/**
 * Shared AI clip library of `RecipeVideoController`: the per-action clips every recipe video is cut from.
 * The list is not paginated. A regenerate costs credits and only affects videos rendered afterwards.
 */
export const recipeVideoClipService = {
  async list(): Promise<VideoClip[]> {
    const res = await api.get<ApiEnvelope<VideoClip[]>>("/api/v1/recipes/videos/clips");
    return res.data.data ?? [];
  },

  /**
   * 202 with the clip back in PENDING. Without `prompt` (blank) the BE rewords the current one; a new prompt is
   * English, without the camera angle, at least 8 characters and 2 words.
   */
  async regenerate(clipId: string, prompt?: string): Promise<VideoClip> {
    const text = prompt?.trim();
    const res = await api.post<ApiEnvelope<VideoClip>>(
      `/api/v1/recipes/videos/clips/${clipId}/regenerate`,
      text ? { prompt: text } : undefined,
    );
    return res.data.data;
  },
};
