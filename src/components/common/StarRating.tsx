import { Star } from "lucide-react"

import { RATING_STAR_CLASS } from "@/lib/statusStyles"
import { cn } from "@/lib/utils"

const SIZE_CLASS = { sm: "size-3.5", md: "size-4" } as const

/**
 * Read-only 1–5 stars for a rating, rounded to the nearest whole star (3.5 → 4). The one way to draw a
 * rating, so the same average shows the same stars on every page.
 */
export function StarRating({ value, size = "sm", className }: { value: number; size?: keyof typeof SIZE_CLASS; className?: string }) {
  const filled = Math.round(value)
  return (
    <span
      role="img"
      aria-label={`Đánh giá ${value.toFixed(1).replace(".", ",")} trên 5 sao`}
      className={cn("inline-flex items-center gap-0.5", className)}
    >
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} aria-hidden="true" className={cn(SIZE_CLASS[size], i <= filled ? RATING_STAR_CLASS : "text-muted-foreground/30")} />
      ))}
    </span>
  )
}
