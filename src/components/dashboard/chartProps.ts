import { createElement } from "react"

/** Shared Recharts props, so every dashboard chart has the same quiet grid, axes and tooltip in both themes. */
const TICK = { fill: "var(--color-muted-foreground)", fontSize: 12 }

export const GRID_PROPS = { vertical: false, stroke: "var(--color-border)" } as const

export const X_AXIS_PROPS = { tickLine: false, axisLine: false, tick: TICK, tickMargin: 8 } as const

export const Y_AXIS_PROPS = { tickLine: false, axisLine: false, tick: TICK, allowDecimals: false } as const

export const TOOLTIP_PROPS = {
  contentStyle: {
    background: "var(--color-popover)",
    border: "1px solid var(--color-border)",
    borderRadius: 8,
    fontSize: 12,
  },
  labelStyle: { color: "var(--color-popover-foreground)", fontWeight: 600 },
  itemStyle: { color: "var(--color-popover-foreground)" },
  cursor: { stroke: "var(--color-border)", fill: "var(--color-muted)", fillOpacity: 0.5 },
} as const

/** Series in drawing order. Names stay in the text color; only the swatch carries the series color. */
export const LEGEND_PROPS = {
  wrapperStyle: { fontSize: 12 },
  iconSize: 10,
  itemSorter: null,
  formatter: (name: string) => createElement("span", { className: "text-foreground" }, name),
} as const
