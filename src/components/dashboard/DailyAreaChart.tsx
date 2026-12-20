import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts"

import { GRID_PROPS, LEGEND_PROPS, X_AXIS_PROPS, Y_AXIS_PROPS } from "@/components/dashboard/chartProps"
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import { formatDate, formatNumber } from "@/lib/format"

interface DailyAreaChartProps<T extends object> {
  /** One point per day, empty days included. */
  data: T[]
  /** Field holding the yyyy-MM-dd day. */
  dateKey: keyof T & string
  series: { key: keyof T & string; name: string; color: string }[]
  /** Only when adding the series up means something. */
  stacked?: boolean
  height?: number
  formatValue?: (value: number) => string
  formatTick?: (value: number) => string
}

export function DailyAreaChart<T extends object>({
  data,
  dateKey,
  series,
  stacked = false,
  height = 240,
  formatValue = formatNumber,
  formatTick = formatValue,
}: DailyAreaChartProps<T>) {
  const config: ChartConfig = Object.fromEntries(
    series.map((item) => [item.key, { label: item.name, color: item.color }]),
  )

  return (
    <ChartContainer config={config} className="aspect-auto w-full" style={{ height }}>
      <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
        <CartesianGrid {...GRID_PROPS} />
        <XAxis
          {...X_AXIS_PROPS}
          dataKey={dateKey as string}
          tickFormatter={(day: string) => formatDate(day).slice(0, 5)}
          minTickGap={24}
        />
        <YAxis {...Y_AXIS_PROPS} width={52} tickFormatter={formatTick} />
        <ChartTooltip
          content={
            <ChartTooltipContent labelFormatter={(label) => formatDate(String(label))} valueFormatter={formatValue} />
          }
        />
        {series.length > 1 && <ChartLegend {...LEGEND_PROPS} content={<ChartLegendContent />} />}
        {series.map((item) => (
          <Area
            key={item.key}
            dataKey={item.key as string}
            stackId={stacked ? "total" : undefined}
            type="linear"
            stroke={`var(--color-${item.key})`}
            strokeWidth={2}
            fill={`var(--color-${item.key})`}
            fillOpacity={0.12}
            activeDot={{ r: 4, stroke: "var(--color-card)", strokeWidth: 2 }}
            isAnimationActive={false}
          />
        ))}
      </AreaChart>
    </ChartContainer>
  )
}
