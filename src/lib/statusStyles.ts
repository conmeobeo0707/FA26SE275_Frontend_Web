/**
 * Shared semantic colors for status badges, trend indicators, and chart fills.
 * Every page mapping an enum (order status, user status, stock status, ...) to a
 * badge class should point into `STATUS_TONE_CLASS` instead of writing its own
 * Tailwind palette string, so the same meaning always renders the same color.
 */
export type StatusTone = "neutral" | "warning" | "info" | "progress" | "active" | "success" | "danger"

export const STATUS_TONE_CLASS: Record<StatusTone, string> = {
  neutral: "bg-gray-500/10 text-gray-600 border border-gray-500/30",
  warning: "bg-amber-500/10 text-amber-600 border border-amber-500/30",
  info: "bg-blue-500/10 text-blue-600 border border-blue-500/30",
  progress: "bg-indigo-500/10 text-indigo-600 border border-indigo-500/30",
  active: "bg-purple-500/10 text-purple-600 border border-purple-500/30",
  success: "bg-green-500/10 text-green-600 border border-green-500/30",
  danger: "bg-red-500/10 text-red-600 border border-red-500/30",
}

/** For "up/down" trend text and icons (revenue +X%, stock -X...). Always this pair, never emerald/rose. */
export const TREND_TONE_CLASS = {
  up: "text-green-600",
  down: "text-red-600",
} as const

/** Star rating fill, shared by every recipe/rating display instead of each file repeating it. */
export const RATING_STAR_CLASS = "fill-amber-400 text-amber-400"

/**
 * Hex equivalents of STATUS_TONE_CLASS's success/danger, for contexts that need a literal color
 * (SVG `fill`, recharts) rather than a Tailwind class.
 */
export const CHART_HEX = {
  success: "#22c55e", // green-500
  danger: "#ef4444", // red-500
} as const
