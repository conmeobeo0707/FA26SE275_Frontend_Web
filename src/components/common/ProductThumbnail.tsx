import { useState } from "react"
import { Package } from "lucide-react"

import { cn } from "@/lib/utils"

interface ProductThumbnailProps {
  src?: string | null
  alt: string
  /** Size/shape classes, applied to both the image and the placeholder (e.g. `size-8 rounded`). */
  className?: string
}

/** A product photo with a built-in placeholder when there is none or its URL fails to load. */
export function ProductThumbnail({ src, alt, className }: ProductThumbnailProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)

  if (!src || failedSrc === src) {
    return (
      <span role="img" aria-label={alt || undefined} aria-hidden={alt ? undefined : true} className={cn("flex shrink-0 items-center justify-center bg-muted text-muted-foreground", className)}>
        <Package className="size-1/2 max-h-10 max-w-10" strokeWidth={1.5} />
      </span>
    )
  }
  return <img src={src} alt={alt} loading="lazy" className={cn("shrink-0 object-cover", className)} onError={() => setFailedSrc(src)} />
}
