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

/** BE `MediaController.uploadImages` limits: JPEG/PNG/WebP, ≤ 5 MB each, 1–10 files, ≤ 25 MB total. */
export const IMAGE_ACCEPT = "image/jpeg,image/png,image/webp";
const IMAGE_TYPES = new Set(IMAGE_ACCEPT.split(","));
const IMAGE_MAX_BYTES = 5 * 1024 * 1024;

/** Vietnamese error for a file the BE would reject, or `null` if it's uploadable. */
export function validateImageFile(file: File): string | null {
  if (!IMAGE_TYPES.has(file.type)) return `"${file.name}" không được hỗ trợ — chỉ nhận ảnh JPEG, PNG hoặc WebP.`;
  if (file.size > IMAGE_MAX_BYTES) return `"${file.name}" quá lớn (${(file.size / 1024 / 1024).toFixed(1)} MB) — tối đa 5 MB mỗi ảnh.`;
  return null;
}

/** BE `MediaController.uploadVideo` limits: MP4/MOV/WebM, ≤ 250 MB. */
export const VIDEO_ACCEPT = "video/mp4,video/quicktime,video/webm";
const VIDEO_TYPES = new Set(VIDEO_ACCEPT.split(","));
const VIDEO_MAX_BYTES = 250 * 1024 * 1024;

/** Video counterpart of `validateImageFile`. */
export function validateVideoFile(file: File): string | null {
  if (!VIDEO_TYPES.has(file.type)) return "Video chỉ nhận định dạng MP4, MOV hoặc WebM.";
  if (file.size > VIDEO_MAX_BYTES) return `Video quá lớn (${(file.size / 1024 / 1024).toFixed(0)} MB) — tối đa 250 MB.`;
  return null;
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

  /** Single-image convenience over `uploadImages` — the BE only has the multi-file `files` → `Media[]` endpoint
   * now (`MediaController.uploadImages`); sending the old single `file` part fails with a 400 (missing `files`). */
  async uploadImage(file: File, onProgress?: OnUploadProgress): Promise<Media> {
    const [media] = await mediaService.uploadImages([file], onProgress);
    if (!media?.url) throw new Error("Image upload returned no URL.");
    return media;
  },

  async uploadVideo(file: File, onProgress?: OnUploadProgress): Promise<Media> {
    return upload("/api/v1/media/videos", file, onProgress);
  },
};
