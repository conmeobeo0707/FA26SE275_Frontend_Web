/**
 * Shared semantic colors for status badges, trend indicators, and chart fills.
 * Every page mapping an enum (order status, user status, stock status, ...) to a
 * badge class should point into `STATUS_TONE_CLASS` instead of writing its own
 * Tailwind palette string, so the same meaning always renders the same color.
 */
export type StatusTone = "neutral" | "warning" | "info" | "progress" | "active" | "success" | "danger" | "returned"

export const STATUS_TONE_CLASS: Record<StatusTone, string> = {
  neutral: "bg-muted text-muted-foreground border border-border",
  warning: "bg-warning/10 text-warning border border-warning/30",
  info: "bg-primary/10 text-primary border border-primary/30",
  progress: "bg-secondary/20 text-secondary-foreground border border-secondary/30",
  active: "bg-active/10 text-active border border-active/30",
  success: "bg-success/10 text-success border border-success/30",
  danger: "bg-destructive/10 text-destructive border border-destructive/30",
  returned: "bg-returned/10 text-returned border border-returned/30",
}

/** For "up/down" trend text and icons (revenue +X%, stock -X...). Always this pair, never emerald/rose. */
export const TREND_TONE_CLASS = {
  up: "text-success",
  down: "text-destructive",
} as const

/** Star rating fill, shared by every recipe/rating display instead of each file repeating it. */
export const RATING_STAR_CLASS = "fill-warning text-warning"

/** Solid, high-contrast recipe status badges: readable over photos and tinted card backgrounds. */
export const RECIPE_STATUS_SOLID_CLASS = {
  PUBLISHED: "bg-success text-white border-transparent shadow-sm",
  DRAFT: "bg-foreground/80 text-background border-transparent shadow-sm",
  HIDDEN: "bg-warning text-white border-transparent shadow-sm",
  PERSONAL: "bg-primary text-primary-foreground border-transparent shadow-sm",
} as const
