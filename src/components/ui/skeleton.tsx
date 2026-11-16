import { cn } from "@/lib/utils"

function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      className={cn(
        // Neutral surface that matches the app's warm/cream palette (not the
        // moss-green `accent`, which is a UI accent color, not a background).
        "relative overflow-hidden rounded-md bg-muted",
        // Shimmer: a soft light band sweeps left-to-right instead of pulsing.
        "before:absolute before:inset-0 before:-translate-x-full before:animate-shimmer",
        "before:bg-gradient-to-r before:from-transparent before:via-white/60 before:to-transparent dark:before:via-white/10",
        "motion-reduce:before:animate-none",
        className,
      )}
      {...props}
    />
  )
}

export { Skeleton }
