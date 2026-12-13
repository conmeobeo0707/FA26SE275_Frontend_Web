/** Shared Recharts props, so every dashboard chart has the same quiet grid and axes in both themes. */
const TICK = { fill: "var(--color-muted-foreground)" }

export const GRID_PROPS = { vertical: false, stroke: "var(--color-border)" } as const

export const X_AXIS_PROPS = { tickLine: false, axisLine: false, tick: TICK, tickMargin: 8 } as const

export const Y_AXIS_PROPS = { tickLine: false, axisLine: false, tick: TICK, allowDecimals: false } as const

/** Keeps the legend in drawing order; Recharts sorts it by name otherwise. */
export const LEGEND_PROPS = { itemSorter: null } as const
