import { useState } from "react"

import { getRecipeErrorMessage } from "@/lib/apiError"
import { mediaService, validateImageFile, validateVideoFile } from "@/services/mediaService"
import type { Media } from "@/types"

interface RecipeUploadHandlers {
  onCover: (media: Media) => void
  onVideo: (media: Media) => void
  onStepImage: (stepId: string, media: Media) => void
  /** Validation or upload error; `null` clears the previous one when an upload starts. */
  onError: (message: string | null) => void
}

/** Uploads the recipe editor's cover, video and step images, tracking progress per target. */
export function useRecipeUploads({ onCover, onVideo, onStepImage, onError }: RecipeUploadHandlers) {
  const [uploadingCount, setUploadingCount] = useState(0)
  // Upload progress (0-100) per target: "cover" | "video" | `step:<id>`; absent = idle.
  const [progress, setProgressMap] = useState<Record<string, number>>({})

  const setProgress = (key: string, value: number | null) =>
    setProgressMap((prev) => {
      const next = { ...prev }
      if (value === null) delete next[key]
      else next[key] = value
      return next
    })

  async function run(
    key: string,
    invalid: string | null,
    upload: (onProgress: (percent: number) => void) => Promise<Media>,
    onDone: (media: Media) => void,
    errorFallback: string,
  ) {
    onError(invalid)
    if (invalid) return
    setUploadingCount((n) => n + 1)
    setProgress(key, 0)
    try {
      onDone(await upload((percent) => setProgress(key, percent)))
    } catch (err) {
      onError(getRecipeErrorMessage(err, errorFallback))
    } finally {
      setProgress(key, null)
      setUploadingCount((n) => n - 1)
    }
  }

  return {
    isUploading: uploadingCount > 0,
    progress,
    uploadCover: (file: File) =>
      run(
        "cover",
        validateImageFile(file),
        (onProgress) => mediaService.uploadImage(file, onProgress),
        onCover,
        "Không thể tải ảnh bìa lên. Vui lòng thử lại.",
      ),
    uploadVideo: (file: File) =>
      run(
        "video",
        validateVideoFile(file),
        (onProgress) => mediaService.uploadVideo(file, onProgress),
        onVideo,
        "Không thể tải video lên. Vui lòng thử lại.",
      ),
    uploadStepImage: (stepId: string, file: File) =>
      run(
        `step:${stepId}`,
        validateImageFile(file),
        (onProgress) => mediaService.uploadImage(file, onProgress),
        (media) => onStepImage(stepId, media),
        "Không thể tải ảnh bước lên. Vui lòng thử lại.",
      ),
  }
}
