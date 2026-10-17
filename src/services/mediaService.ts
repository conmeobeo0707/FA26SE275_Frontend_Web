import type { ApiEnvelope, Media } from "@/types";
import api from "./api";

async function upload(path: string, file: File): Promise<Media> {
  const formData = new FormData();
  formData.append("file", file);
  const res = await api.post<ApiEnvelope<Media>>(path, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data.data;
}

export const mediaService = {
  async uploadImage(file: File): Promise<Media> {
    return upload("/api/v1/media/images", file);
  },

  async uploadVideo(file: File): Promise<Media> {
    return upload("/api/v1/media/videos", file);
  },
};
