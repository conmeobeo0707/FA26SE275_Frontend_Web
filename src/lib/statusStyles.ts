/**
 * Shared semantic colors for status badges, trend indicators, and chart fills.
 * Every page mapping an enum (order status, user status, stock status, ...) to a
 * badge class should point into `STATUS_TONE_CLASS` instead of writing its own
 * Tailwind palette string, so the same meaning always renders the same color.
 */
export type StatusTone = "neutral" | "warning" | "info" | "progress" | "active" | "success" | "danger"

export const STATUS_TONE_CLASS: Record<StatusTone, string> = {
  neutral: "bg-muted text-muted-foreground border border-border",
  warning: "bg-warning/10 text-warning border border-warning/30",
  info: "bg-primary/10 text-primary border border-primary/30",
  progress: "bg-secondary/20 text-secondary-foreground border border-secondary/30",
  active: "bg-accent/15 text-accent border border-accent/30",
  success: "bg-success/10 text-success border border-success/30",
  danger: "bg-destructive/10 text-destructive border border-destructive/30",
}

/** For "up/down" trend text and icons (revenue +X%, stock -X...). Always this pair, never emerald/rose. */
export const TREND_TONE_CLASS = {
  up: "text-success",
  down: "text-destructive",
} as const

/** Star rating fill, shared by every recipe/rating display instead of each file repeating it. */
export const RATING_STAR_CLASS = "fill-warning text-warning"

/**
 * Hex equivalents of STATUS_TONE_CLASS's success/danger, for contexts that need a literal color
 * (SVG `fill`, recharts) rather than a Tailwind class. Kept in sync with the --success/--destructive
 * tokens in globals.css (light mode values — recharts can't consume CSS vars for fill).
 */
export const CHART_HEX = {
  success: "#3e6b42", // --success light-mode oklch(0.455 0.1050 152.0)
  danger: "#9c2e2e", // --destructive light-mode oklch(0.506 0.1926 27.7)
} as const
