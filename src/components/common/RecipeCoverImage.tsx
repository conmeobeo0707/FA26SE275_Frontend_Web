import { useState } from "react"
import { ChefHat } from "lucide-react"

import { cn } from "@/lib/utils"

interface RecipeCoverImageProps {
  src?: string | null
  alt: string
  /** sizing/aspect classes — applied to both the image and the placeholder */
  className?: string
  /** text under the icon; pass "" to show the icon only */
  label?: string
}

/**
 * Recipe cover with a built-in placeholder (no external placeholder service) when the recipe has no image
 * or the image URL fails to load.
 */
export function RecipeCoverImage({ src, alt, className, label = "Chưa có ảnh" }: RecipeCoverImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)

  if (!src || failedSrc === src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={cn(
          "flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-primary/5 via-muted to-primary/10 text-muted-foreground",
          className,
        )}
      >
        <ChefHat className="size-10 opacity-40" strokeWidth={1.5} />
        {label && <span className="text-xs font-medium opacity-70">{label}</span>}
      </div>
    )
  }

  return <img src={src} alt={alt} loading="lazy" className={cn("object-cover", className)} onError={() => setFailedSrc(src)} />
}
