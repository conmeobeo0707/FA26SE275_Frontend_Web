import type { ApiEnvelope, Media } from "@/types";
import api from "./api";

type OnUploadProgress = (percent: number) => void;

function toProgressPercent(progressEvent: { loaded: number; total?: number }): number {
  if (!progressEvent.total) return 0;
  return Math.round((progressEvent.loaded / progressEvent.total) * 100);
}

async function upload(path: string, file: File, onProgress?: OnUploadProgress): Promise<Media> {
  const formData = new FormData();
  formData.append("file", file);
  const res = await api.post<ApiEnvelope<Media>>(path, formData, {
    headers: { "Content-Type": "multipart/form-data" },
    onUploadProgress: onProgress ? (event) => onProgress(toProgressPercent(event)) : undefined,
  });
  return res.data.data;
}

export const mediaService = {
  // `POST /api/v1/media/images` takes a repeatable multipart field `files` and returns `Media[]`
  // (changed from a single `file` -> `Media`). Videos are still a single `file` -> `Media`.
  async uploadImages(files: File[], onProgress?: OnUploadProgress): Promise<Media[]> {
    const formData = new FormData();
    files.forEach((file) => formData.append("files", file));
    const res = await api.post<ApiEnvelope<Media[]>>("/api/v1/media/images", formData, {
      headers: { "Content-Type": "multipart/form-data" },
      onUploadProgress: onProgress ? (event) => onProgress(toProgressPercent(event)) : undefined,
    });
    return res.data.data;
  },

  async uploadImage(file: File): Promise<Media> {
    const [image] = await mediaService.uploadImages([file]);
    if (!image?.url) throw new Error("Image upload returned no URL.");
    return image;
  },

  async uploadVideo(file: File, onProgress?: OnUploadProgress): Promise<Media> {
    return upload("/api/v1/media/videos", file, onProgress);
  },
};
