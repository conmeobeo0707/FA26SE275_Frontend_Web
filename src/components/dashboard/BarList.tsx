export interface BarListItem {
  key: string
  label: string
  value: number
  /** Formatted value shown at the end of the row. */
  display: string
  /** Second line with supporting numbers. */
  hint?: string
  /** Overrides the list color for this row, e.g. grey for "unknown". */
  color?: string
}

/**
 * Horizontal bars with every name and value written out, for short ranked lists.
 * `color` is a CSS color for the bars, so a card can keep one meaning per color on its page (defaults to series 1).
 */
export function BarList({
  items,
  color = "var(--color-series-1)",
  total,
}: {
  items: BarListItem[]
  color?: string
  /** Full-bar value, so each bar is its share of a whole (e.g. ratings). Default: the largest item fills the bar. */
  total?: number
}) {
  const max = total ?? Math.max(...items.map((item) => item.value), 0)
  return (
    <ul className="flex flex-col gap-3">
      {items.map((item) => (
        <li key={item.key} className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate font-medium" title={item.label}>
              {item.label}
            </span>
            <span className="shrink-0 tabular-nums">{item.display}</span>
          </div>
          <div className="h-2" aria-hidden="true">
            <div
              className="h-full rounded-r-sm"
              style={{ width: `${max > 0 ? Math.min(100, (item.value / max) * 100) : 0}%`, backgroundColor: item.color ?? color }}
            />
          </div>
          {item.hint && <p className="text-xs text-muted-foreground">{item.hint}</p>}
        </li>
      ))}
    </ul>
  )
}
