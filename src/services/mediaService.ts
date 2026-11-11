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
  // `POST /api/v1/media/images` takes a repeatable multipart field `files` and returns `Media[]`
  // (changed from a single `file` -> `Media`). Videos are still a single `file` -> `Media`.
  async uploadImages(files: File[]): Promise<Media[]> {
    const formData = new FormData();
    files.forEach((file) => formData.append("files", file));
    const res = await api.post<ApiEnvelope<Media[]>>("/api/v1/media/images", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data.data;
  },

  async uploadImage(file: File): Promise<Media> {
    const [media] = await mediaService.uploadImages([file]);
    if (!media) throw new Error("Image upload returned no media");
    return media;
  },

  async deleteImage(id: string): Promise<void> {
    await api.delete(`/api/v1/media/${id}`);
  },

  async uploadVideo(file: File): Promise<Media> {
    return upload("/api/v1/media/videos", file);
  },
};
