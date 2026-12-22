import { useRef, type ChangeEvent } from "react"
import { Camera, Video } from "lucide-react"

import { RecipeCoverImage } from "@/components/common/RecipeCoverImage"
import { UploadOverlay } from "@/components/recipeEditor/UploadOverlay"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { IMAGE_ACCEPT, VIDEO_ACCEPT } from "@/services/mediaService"

interface MediaCardProps {
  /** Upload progress (0-100); `null` = idle. */
  uploadPercent: number | null
  onUpload: (file: File) => void
  onRemove: () => void
}

/** Clears the input so picking the same file again still fires a change. */
function pickFile(event: ChangeEvent<HTMLInputElement>, onUpload: (file: File) => void) {
  const file = event.target.files?.[0]
  event.target.value = ""
  if (file) onUpload(file)
}

interface RecipeCoverCardProps extends MediaCardProps {
  imageUrl: string
  hasImage: boolean
}

export function RecipeCoverCard({ imageUrl, hasImage, uploadPercent, onUpload, onRemove }: RecipeCoverCardProps) {
  const inputRef = useRef<HTMLInputElement>(null)

  return (
    <Card className="overflow-hidden py-0">
      <div className="group relative aspect-video overflow-hidden bg-muted">
        <RecipeCoverImage src={imageUrl} alt="Ảnh bìa" label="Chưa có ảnh bìa" className="size-full" />
        <div className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
          <Button type="button" size="sm" variant="secondary" onClick={() => inputRef.current?.click()}>
            <Camera className="size-4" /> {hasImage ? "Thay ảnh bìa" : "Tải ảnh bìa"}
          </Button>
        </div>
        <UploadOverlay percent={uploadPercent} label="Đang tải ảnh bìa" />
        <input ref={inputRef} type="file" accept={IMAGE_ACCEPT} className="hidden" onChange={(e) => pickFile(e, onUpload)} />
      </div>
      <div className="flex items-center justify-between gap-2 px-4 pb-3">
        <p className="text-xs text-muted-foreground">Ảnh bìa — tỉ lệ 16:9 hiển thị đẹp nhất.</p>
        {hasImage && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="shrink-0"
            disabled={uploadPercent !== null}
            onClick={onRemove}
          >
            Gỡ
          </Button>
        )}
      </div>
    </Card>
  )
}

interface RecipeVideoCardProps extends MediaCardProps {
  /** Empty when a video is attached but its URL isn't known. */
  videoUrl: string
  hasVideo: boolean
}

export function RecipeVideoCard({ videoUrl, hasVideo, uploadPercent, onUpload, onRemove }: RecipeVideoCardProps) {
  const inputRef = useRef<HTMLInputElement>(null)

  return (
    <Card className="overflow-hidden py-0">
      <div className="relative aspect-video overflow-hidden bg-muted">
        {videoUrl ? (
          <video src={videoUrl} controls preload="metadata" className="size-full bg-black object-contain" />
        ) : hasVideo ? (
          <div className="flex size-full items-center justify-center px-4 text-center text-sm text-muted-foreground">
            Công thức đã gắn video. Lưu để xem lại.
          </div>
        ) : (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="flex size-full flex-col items-center justify-center gap-1 text-sm text-muted-foreground hover:bg-muted/60"
          >
            <Video className="size-5" aria-hidden="true" /> Tải video lên
          </button>
        )}
        <UploadOverlay percent={uploadPercent} label="Đang tải video" />
        <input ref={inputRef} type="file" accept={VIDEO_ACCEPT} className="hidden" onChange={(e) => pickFile(e, onUpload)} />
      </div>
      <div className="flex items-center justify-between gap-2 px-4 pb-3">
        <p className="text-xs text-muted-foreground">Video — MP4, MOV hoặc WebM, tối đa 250 MB.</p>
        {hasVideo && (
          <div className="flex shrink-0 gap-1">
            <Button type="button" size="sm" variant="outline" onClick={() => inputRef.current?.click()}>Thay</Button>
            <Button type="button" size="sm" variant="outline" onClick={onRemove}>Gỡ</Button>
          </div>
        )}
      </div>
    </Card>
  )
}
