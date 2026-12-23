import { Label, Pie, PieChart } from "recharts"

import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import { Skeleton } from "@/components/ui/skeleton"
import { formatRate } from "@/lib/dashboardRange"

export const DONUT_SIZE = 160

export interface DonutSegment {
  key: string
  label: string
  value: number
  color: string
}

interface DonutChartProps {
  /** Parts of one meaningful whole, in drawing order. */
  segments: DonutSegment[]
  /** Big text in the hole, e.g. the total or a rate. */
  center: string
  /** Small text under `center`. */
  centerLabel: string
  formatValue: (value: number) => string
  /** Read by screen readers in place of the chart. */
  label: string
}

/**
 * Donut with text (rule C1): the center holds the total or a rate, the legend under it lists every part that has
 * data with its value and share. Percentages are of the sum of the segments.
 */
export function DonutChart({ segments, center, centerLabel, formatValue, label }: DonutChartProps) {
  const total = segments.reduce((sum, segment) => sum + segment.value, 0)
  const shown = segments.filter((segment) => segment.value > 0)
  const config: ChartConfig = Object.fromEntries(
    segments.map((segment) => [segment.key, { label: segment.label, color: segment.color }]),
  )

  return (
    <div className="flex flex-col items-center gap-4">
      <ChartContainer config={config} className="aspect-square" style={{ height: DONUT_SIZE, width: DONUT_SIZE }} aria-label={label}>
        <PieChart>
          <ChartTooltip
            cursor={false}
            content={<ChartTooltipContent hideLabel nameKey="key" valueFormatter={(value) => formatValue(Number(value))} />}
          />
          <Pie
            data={shown.map((segment) => ({ key: segment.key, value: segment.value, fill: segment.color }))}
            dataKey="value"
            nameKey="key"
            innerRadius={52}
            outerRadius={76}
            strokeWidth={3}
            isAnimationActive={false}
          >
            <Label
              content={({ viewBox }) =>
                viewBox && "cx" in viewBox && "cy" in viewBox ? (
                  <text x={viewBox.cx} y={viewBox.cy} textAnchor="middle" dominantBaseline="middle">
                    <tspan x={viewBox.cx} y={viewBox.cy} className="fill-foreground text-xl font-semibold">
                      {center}
                    </tspan>
                    <tspan x={viewBox.cx} y={(viewBox.cy ?? 0) + 22} className="fill-muted-foreground text-xs">
                      {centerLabel}
                    </tspan>
                  </text>
                ) : null
              }
            />
          </Pie>
        </PieChart>
      </ChartContainer>
      <ul className="flex w-full flex-col gap-2 border-t pt-4">
        {shown.map((segment) => (
          <li key={segment.key} className="flex items-center gap-2 text-sm">
            <span aria-hidden="true" className="size-2.5 shrink-0 rounded-sm" style={{ backgroundColor: segment.color }} />
            <span className="min-w-0 flex-1 truncate font-medium">{segment.label}</span>
            <span className="shrink-0 tabular-nums text-muted-foreground">
              {formatValue(segment.value)} · {formatRate((segment.value / total) * 100)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Same height as a loaded <DonutChart> with `rows` legend lines. */
export function DonutChartSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="flex flex-col items-center gap-4">
      <Skeleton className="rounded-full" style={{ height: DONUT_SIZE, width: DONUT_SIZE }} />
      <div className="flex w-full flex-col gap-2 border-t pt-4">
        {Array.from({ length: rows }).map((_, i) => (
          <Skeleton key={i} className="h-5 w-full" />
        ))}
      </div>
    </div>
  )
}
