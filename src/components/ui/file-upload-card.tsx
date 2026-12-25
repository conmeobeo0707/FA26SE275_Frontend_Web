import * as React from "react"
import { CheckCircle2, Trash2, UploadCloud, X } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"

export interface UploadedFile {
  id: string
  file: File
  progress: number
  status: "uploading" | "completed" | "error"
  errorMessage?: string
}

interface FileUploadCardProps extends React.ComponentProps<"div"> {
  files: UploadedFile[]
  onFilesChange: (files: File[]) => void
  onFileRemove: (id: string) => void
  accept?: string
  multiple?: boolean
  title?: string
  description?: string
  hint?: string
}

function formatFileSize(bytes: number) {
  if (bytes === 0) return "0 KB"
  const k = 1024
  const sizes = ["Bytes", "KB", "MB", "GB"]
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`
}

function FilePreviewThumb({ file }: { file: File }) {
  const [previewUrl, setPreviewUrl] = React.useState<string | null>(null)

  React.useEffect(() => {
    if (!file.type.startsWith("image/")) return
    const url = URL.createObjectURL(file)
    setPreviewUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  if (previewUrl) {
    return <img src={previewUrl} alt={file.name} className="size-10 shrink-0 rounded-md object-cover" />
  }

  return (
    <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-muted text-xs font-semibold text-muted-foreground">
      {file.type.split("/")[1]?.toUpperCase().slice(0, 3) || "FILE"}
    </div>
  )
}

function FileUploadCard({
  className,
  files = [],
  onFilesChange,
  onFileRemove,
  accept = "image/*",
  multiple = true,
  title = "Tải lên tệp",
  description = "Chọn hoặc kéo thả tệp bạn muốn tải lên",
  hint = "Hỗ trợ JPG, PNG — tối đa 50MB mỗi tệp",
  ...props
}: FileUploadCardProps) {
  const [isDragging, setIsDragging] = React.useState(false)
  const fileInputRef = React.useRef<HTMLInputElement>(null)

  function handleDragEnter(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault()
    setIsDragging(true)
  }

  function handleDragLeave(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault()
    setIsDragging(false)
  }

  function handleDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault()
    setIsDragging(false)
    const droppedFiles = Array.from(event.dataTransfer.files)
    if (droppedFiles.length > 0) onFilesChange(droppedFiles)
  }

  function handleFileSelect(event: React.ChangeEvent<HTMLInputElement>) {
    const selectedFiles = Array.from(event.target.files ?? [])
    event.target.value = ""
    if (selectedFiles.length > 0) onFilesChange(selectedFiles)
  }

  function handleDropzoneKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault()
      fileInputRef.current?.click()
    }
  }

  return (
    <div
      data-slot="file-upload-card"
      className={cn("w-full rounded-xl border bg-card text-card-foreground shadow-sm", className)}
      {...props}
    >
      <div className="p-6">
        <div className="flex items-center gap-4">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-muted">
            <UploadCloud className="size-6 text-muted-foreground" />
          </div>
          <div>
            <h3 className="text-base font-semibold">{title}</h3>
            <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>
          </div>
        </div>

        <div
          onDragEnter={handleDragEnter}
          onDragLeave={handleDragLeave}
          onDragOver={(event) => event.preventDefault()}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          onKeyDown={handleDropzoneKeyDown}
          role="button"
          tabIndex={0}
          aria-label={title}
          className={cn(
            "mt-6 flex flex-col items-center justify-center rounded-lg border-2 border-dashed p-8 text-center transition-colors duration-200 cursor-pointer",
            isDragging ? "border-primary bg-primary/5" : "border-input hover:border-primary/50"
          )}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept={accept}
            multiple={multiple}
            className="hidden"
            onChange={handleFileSelect}
          />
          <UploadCloud className="size-10 text-muted-foreground" />
          <p className="mt-4 font-medium">Chọn tệp hoặc kéo thả vào đây</p>
          <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
          <Button type="button" variant="outline" size="sm" className="mt-4 pointer-events-none">
            Chọn tệp
          </Button>
        </div>
      </div>

      {files.length > 0 && (
        <div className="border-t p-6">
          <ul className="flex flex-col gap-4">
            {files.map((uploadedFile) => (
              <li key={uploadedFile.id} className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <FilePreviewThumb file={uploadedFile.file} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{uploadedFile.file.name}</p>
                    <div className="text-xs text-muted-foreground">
                      {uploadedFile.status === "uploading" && (
                        <span>
                          {formatFileSize((uploadedFile.file.size * uploadedFile.progress) / 100)} / {formatFileSize(uploadedFile.file.size)}
                        </span>
                      )}
                      {uploadedFile.status !== "uploading" && <span>{formatFileSize(uploadedFile.file.size)}</span>}
                      <span className="mx-1">•</span>
                      <span
                        className={cn(
                          uploadedFile.status === "uploading" && "text-primary",
                          uploadedFile.status === "completed" && "text-success",
                          uploadedFile.status === "error" && "text-destructive"
                        )}
                      >
                        {uploadedFile.status === "uploading" && "Đang tải lên..."}
                        {uploadedFile.status === "completed" && "Hoàn tất"}
                        {uploadedFile.status === "error" && (uploadedFile.errorMessage || "Lỗi tải lên")}
                      </span>
                    </div>
                    {uploadedFile.status === "uploading" && <Progress value={uploadedFile.progress} className="mt-1.5 h-1.5" />}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  {uploadedFile.status === "completed" && <CheckCircle2 className="size-5 text-success" />}
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    className="rounded-full"
                    onClick={() => onFileRemove(uploadedFile.id)}
                    aria-label={uploadedFile.status === "completed" ? `Xóa tệp ${uploadedFile.file.name}` : `Hủy tải tệp ${uploadedFile.file.name}`}
                  >
                    {uploadedFile.status === "completed" ? <Trash2 className="size-4" aria-hidden="true" /> : <X className="size-4" aria-hidden="true" />}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

export { FileUploadCard }
