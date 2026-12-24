import axios from "axios";
import type { ApiEnvelope, Media } from "@/types";
import api from "./api";

type OnUploadProgress = (percent: number) => void;

function toProgressPercent(progressEvent: { loaded: number; total?: number }): number {
  if (!progressEvent.total) return 0;
  return Math.round((progressEvent.loaded / progressEvent.total) * 100);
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

/** BE `MediaServiceImpl.createVideoUpload` limits: MP4/MOV/WebM, ≤ 100 MB (checked again at presign and complete). */
export const VIDEO_ACCEPT = "video/mp4,video/quicktime,video/webm";
const VIDEO_TYPES = new Set(VIDEO_ACCEPT.split(","));
const VIDEO_MAX_BYTES = 100 * 1024 * 1024;

/** Video counterpart of `validateImageFile`. */
export function validateVideoFile(file: File): string | null {
  if (!VIDEO_TYPES.has(file.type)) return "Video chỉ nhận định dạng MP4, MOV hoặc WebM.";
  if (file.size > VIDEO_MAX_BYTES) return `Video quá lớn (${(file.size / 1024 / 1024).toFixed(0)} MB) — tối đa 100 MB.`;
  return null;
}

interface VideoUploadUrl {
  uploadId: string;
  uploadUrl: string;
  contentType: string;
  expiresAt: string;
}

/** Plain client for the presigned R2 PUT: no base URL, no token interceptor, no cookies. */
const r2Client = axios.create();

/** Retries `POST /videos/complete` on a network error or 5xx; the uploaded file stays valid for the same `uploadId`. */
async function completeVideoUpload(uploadId: string, retriesLeft = 2): Promise<Media> {
  try {
    const res = await api.post<ApiEnvelope<Media>>("/api/v1/media/videos/complete", { uploadId });
    return res.data.data;
  } catch (err) {
    const status = axios.isAxiosError(err) ? err.response?.status : undefined;
    const transient = axios.isAxiosError(err) && (status === undefined || status >= 500);
    if (!transient || retriesLeft === 0) throw err;
    await new Promise((resolve) => setTimeout(resolve, 1000));
    return completeVideoUpload(uploadId, retriesLeft - 1);
  }
}

export const mediaService = {
  // `POST /api/v1/media/images` takes a repeatable multipart field `files` and returns `Media[]`
  // (changed from a single `file` -> `Media`). Videos go straight to R2, see `uploadVideo`.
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

  /**
   * Presigned upload (the multipart `POST /api/v1/media/videos` is gone): 1) `POST /videos/presign` for a 10-minute
   * R2 URL, 2) PUT the raw file there with exactly the returned `Content-Type` and no `Authorization`, 3) `POST
   * /videos/complete`, which returns the same `Media` as before.
   */
  async uploadVideo(file: File, onProgress?: OnUploadProgress): Promise<Media> {
    const presign = await api.post<ApiEnvelope<VideoUploadUrl>>("/api/v1/media/videos/presign", {
      fileName: file.name,
      contentType: file.type || undefined,
      size: file.size,
    });
    const { uploadId, uploadUrl, contentType } = presign.data.data;

    try {
      await r2Client.put(uploadUrl, file, {
        headers: { "Content-Type": contentType },
        onUploadProgress: onProgress ? (event) => onProgress(toProgressPercent({ loaded: event.loaded, total: file.size })) : undefined,
      });
    } catch {
      // R2 answers in XML (403 = expired URL or wrong type/size), not the BE envelope; a raw 403 would read as
      // "no permission", so let the caller show its generic retry message instead.
      throw new Error("Video upload to storage failed.");
    }

    return completeVideoUpload(uploadId);
  },
};
