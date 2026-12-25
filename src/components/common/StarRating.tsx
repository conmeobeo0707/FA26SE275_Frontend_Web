import { Star } from "lucide-react"

import { RATING_STAR_CLASS } from "@/lib/statusStyles"
import { cn } from "@/lib/utils"

const SIZE_CLASS = { sm: "size-3.5", md: "size-4" } as const

/**
 * Read-only 1–5 stars for a rating. The last star is filled in proportion to the fraction (4,7 → four full stars and
 * one filled 70%), so the stars match the number beside them. The one way to draw a rating, so the same average
 * shows the same stars on every page.
 */
export function StarRating({ value, size = "sm", className }: { value: number; size?: keyof typeof SIZE_CLASS; className?: string }) {
  return (
    <span
      role="img"
      aria-label={`Đánh giá ${value.toFixed(1).replace(".", ",")} trên 5 sao`}
      className={cn("inline-flex items-center gap-0.5", className)}
    >
      {[1, 2, 3, 4, 5].map((i) => {
        const share = Math.min(1, Math.max(0, value - (i - 1)))
        return (
          <span key={i} aria-hidden="true" className={cn("relative inline-flex", SIZE_CLASS[size])}>
            <Star className={cn("absolute inset-0 size-full", "text-muted-foreground/30")} />
            {share > 0 && (
              <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${share * 100}%` }}>
                <Star className={cn(SIZE_CLASS[size], "max-w-none", RATING_STAR_CLASS)} />
              </span>
            )}
          </span>
        )
      })}
    </span>
  )
}
