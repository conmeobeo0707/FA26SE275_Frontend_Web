import { useRef, useState, type ChangeEvent, type DragEvent, type KeyboardEvent } from "react";
import { Camera, Loader2, X } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface AvatarUploadProps {
  src?: string;
  name: string;
  onFileSelect: (file: File) => void;
  onRemove?: () => void;
  isUploading?: boolean;
  disabled?: boolean;
  accept?: string;
  maxSizeBytes?: number;
  onError?: (message: string) => void;
  avatarClassName?: string;
  className?: string;
  uploadLabel?: string;
  changeLabel?: string;
  removeLabel?: string;
  hint?: string;
}

function getInitials(name: string) {
  return name.split(" ").filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("");
}

/** Circular avatar with click-to-upload, drag & drop, and an inline change/remove action pair. */
export function AvatarUpload({
  src,
  name,
  onFileSelect,
  onRemove,
  isUploading = false,
  disabled = false,
  accept = "image/*",
  maxSizeBytes,
  onError,
  avatarClassName,
  className,
  uploadLabel = "Tải ảnh đại diện",
  changeLabel = "Đổi ảnh đại diện",
  removeLabel = "Xóa",
  hint,
}: AvatarUploadProps) {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isBusy = disabled || isUploading;

  function processFile(file: File | null | undefined) {
    if (!file) return;
    if (maxSizeBytes && file.size > maxSizeBytes) {
      onError?.(`Hình ảnh phải nhỏ hơn ${Math.round(maxSizeBytes / (1024 * 1024))}MB.`);
      return;
    }
    onFileSelect(file);
  }

  function openPicker() {
    if (!isBusy) fileInputRef.current?.click();
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    processFile(file);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openPicker();
    }
  }

  function handleDragEnter(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    if (!isBusy) setIsDragging(true);
  }

  function handleDragLeave(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    if (isBusy) return;
    processFile(event.dataTransfer.files?.[0]);
  }

  return (
    <div className={cn("flex items-center gap-4", className)}>
      <div
        role="button"
        tabIndex={0}
        aria-label={src ? changeLabel : uploadLabel}
        aria-disabled={isBusy}
        onClick={openPicker}
        onKeyDown={handleKeyDown}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={(event) => event.preventDefault()}
        onDrop={handleDrop}
        className={cn("group relative shrink-0 rounded-full", isBusy ? "cursor-not-allowed" : "cursor-pointer")}
      >
        <Avatar
          className={cn(
            "size-16 outline-2 outline-offset-2 outline-transparent transition-all",
            isDragging && "outline-primary",
            avatarClassName
          )}
        >
          <AvatarImage src={src} alt={name} />
          <AvatarFallback className="text-lg">{getInitials(name)}</AvatarFallback>
        </Avatar>

        <div
          className={cn(
            "absolute inset-0 flex items-center justify-center rounded-full bg-black/50 opacity-0 transition-opacity",
            !isBusy && "group-hover:opacity-100",
            isDragging && "opacity-100"
          )}
        >
          <Camera className="size-5 text-white" />
        </div>

        {isUploading && (
          <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/50">
            <Loader2 className="size-5 animate-spin text-white" />
          </div>
        )}

        {src && onRemove && !isUploading && (
          <button
            type="button"
            aria-label={removeLabel}
            onClick={(event) => {
              event.stopPropagation();
              onRemove();
            }}
            className="absolute right-0 bottom-0 z-10 flex size-6 items-center justify-center rounded-full border bg-background text-muted-foreground ring-2 ring-background transition-colors hover:text-destructive"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>

      <div className="flex flex-col gap-1">
        <div className="flex gap-2">
          <Button type="button" variant="outline" size="sm" disabled={isBusy} onClick={openPicker}>
            {isUploading ? "Đang tải lên..." : src ? changeLabel : uploadLabel}
          </Button>
          {src && onRemove && (
            <Button type="button" variant="ghost" size="sm" disabled={isBusy} onClick={onRemove}>
              {removeLabel}
            </Button>
          )}
        </div>
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      </div>

      <input ref={fileInputRef} type="file" accept={accept} className="hidden" onChange={handleFileChange} disabled={isBusy} />
    </div>
  );
}
