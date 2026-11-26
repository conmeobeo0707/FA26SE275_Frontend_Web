import { Skeleton } from "@/components/ui/skeleton"

type ColumnKind = "text" | "avatar" | "badge" | "icon-text" | "actions"

interface TableRowsSkeletonProps {
  /** Shape of each column, left to right, matching the real <TableHead> order. */
  columns: ColumnKind[]
  rows?: number
}

/**
 * Mimics a <Table> body while it loads: one row per `rows`, one cell per
 * entry in `columns`, shaped like what will actually render there (an
 * avatar circle, a badge pill, a right-aligned action, or a plain text bar)
 * instead of a single full-width bar standing in for the whole row.
 */
export function TableRowsSkeleton({ columns, rows = 5 }: TableRowsSkeletonProps) {
  return (
    <div className="flex flex-col gap-3 p-4">
      {Array.from({ length: rows }).map((_, row) => (
        <div key={row} className="flex items-center gap-4">
          {columns.map((kind, col) => {
            if (kind === "avatar") return <Skeleton key={col} className="size-8 shrink-0 rounded-full" />
            if (kind === "badge") return <Skeleton key={col} className="h-5 w-16 flex-1 max-w-20 rounded-full" />
            if (kind === "icon-text")
              return (
                <div key={col} className="flex flex-1 max-w-24 items-center gap-1.5">
                  <Skeleton className="size-3.5 shrink-0 rounded-full" />
                  <Skeleton className="h-4 flex-1" />
                </div>
              )
            if (kind === "actions") return <Skeleton key={col} className="ml-auto h-8 w-16 flex-1 max-w-24" />
            return <Skeleton key={col} className="h-4 flex-1" />
          })}
        </div>
      ))}
    </div>
  )
}

interface BarChartSkeletonProps {
  bars?: number
  height?: number
}

/** Mimics a bar chart: uneven bars on a baseline, instead of one flat block. */
export function BarChartSkeleton({ bars = 12, height = 280 }: BarChartSkeletonProps) {
  // Deterministic pseudo-random heights (no Math.random — stays stable across re-renders).
  const heights = Array.from({ length: bars }, (_, i) => 28 + ((i * 37) % 65))
  return (
    <div className="flex flex-col gap-2" style={{ height }}>
      <div className="flex flex-1 items-end gap-2">
        {heights.map((h, i) => (
          <Skeleton key={i} className="w-full rounded-b-none" style={{ height: `${h}%` }} />
        ))}
      </div>
      <Skeleton className="h-px w-full rounded-none" />
    </div>
  )
}

/** Mimics a product grid card: square image, title, subtitle, two badge pills. */
export function ProductCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <Skeleton className="aspect-square w-full rounded-none" />
      <div className="flex flex-col gap-2 p-4">
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-3 w-1/3" />
        <div className="flex gap-2 pt-1">
          <Skeleton className="h-5 w-16 rounded-full" />
          <Skeleton className="h-5 w-20 rounded-full" />
        </div>
      </div>
    </div>
  )
}

/** Mimics a detail panel: status badges, a bordered info block, then a few text lines. */
export function DetailPaneSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-2">
        <Skeleton className="h-5 w-20 rounded-full" />
        <Skeleton className="h-5 w-24 rounded-full" />
      </div>
      <div className="flex flex-col gap-2 rounded-lg border p-3">
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-3 w-1/3" />
        <Skeleton className="h-3 w-2/3" />
      </div>
      <div className="flex flex-col gap-2">
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-5/6" />
        <Skeleton className="h-3 w-4/6" />
      </div>
    </div>
  )
}

/** Mimics a list of cards with a title/subtitle on the left and a value on the right (e.g. payment history). */
export function ListItemCardSkeleton({ items = 3 }: { items?: number }) {
  return (
    <div className="flex flex-col gap-3">
      {Array.from({ length: items }).map((_, i) => (
        <div key={i} className="flex items-center justify-between rounded-lg border p-3">
          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-3 w-20" />
          </div>
          <Skeleton className="h-4 w-16" />
        </div>
      ))}
    </div>
  )
}

/** Mimics a <StatCard>: label + icon badge on top, a big number, an optional subtitle line. */
export function StatCardSkeleton() {
  return (
    <div className="rounded-xl border bg-card p-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="size-9 rounded-lg" />
      </div>
      <Skeleton className="mt-3 h-8 w-16" />
    </div>
  )
}

/** Mimics a handful of plain text lines (e.g. a short detail list inside an expanded row). */
export function LinesSkeleton({ lines = 2, className }: { lines?: number; className?: string }) {
  return (
    <div className="flex flex-col gap-2">
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} className={className ?? "h-4 w-full"} />
      ))}
    </div>
  )
}
