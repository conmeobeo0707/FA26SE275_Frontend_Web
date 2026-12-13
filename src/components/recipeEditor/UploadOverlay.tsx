import { Loader2 } from "lucide-react"

/** Covers an upload target while its file is in flight, so the user knows the click worked. */
export function UploadOverlay({ percent, label }: { percent: number | null; label: string }) {
  if (percent === null) return null
  return (
    <div role="status" aria-live="polite" className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-background/80 px-4 text-sm font-medium backdrop-blur-[1px]">
      <Loader2 className="size-5 animate-spin text-primary" aria-hidden="true" />
      <span>{label} {percent > 0 && percent < 100 ? `${percent}%` : "..."}</span>
      <div className="h-1.5 w-2/3 max-w-48 overflow-hidden rounded-full bg-muted">
        <div className="h-full bg-primary transition-[width]" style={{ width: `${percent}%` }} />
      </div>
    </div>
  )
}
