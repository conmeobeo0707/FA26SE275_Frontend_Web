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
    const formData = new FormData();
    // The backend image endpoint accepts a list under the `files` part,
    // even when the user uploads only one image.
    formData.append("files", file);
    const res = await api.post<ApiEnvelope<Media[]>>(
      "/api/v1/media/images",
      formData,
      { headers: { "Content-Type": "multipart/form-data" } },
    );
    const uploadedMedia = res.data.data?.[0];
    if (!uploadedMedia) {
      throw new Error("The image upload response did not contain an uploaded image.");
    }
    return uploadedMedia;
  },

  async uploadVideo(file: File): Promise<Media> {
    return upload("/api/v1/media/videos", file);
  },
};
