import { Area, AreaChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"

import { GRID_PROPS, LEGEND_PROPS, TOOLTIP_PROPS, X_AXIS_PROPS, Y_AXIS_PROPS } from "@/components/dashboard/chartProps"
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
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
        <CartesianGrid {...GRID_PROPS} />
        <XAxis
          {...X_AXIS_PROPS}
          dataKey={(point: T) => String(point[dateKey])}
          tickFormatter={(day: string) => formatDate(day).slice(0, 5)}
          minTickGap={24}
        />
        <YAxis {...Y_AXIS_PROPS} width={52} tickFormatter={formatTick} />
        <Tooltip
          {...TOOLTIP_PROPS}
          labelFormatter={(label) => formatDate(String(label))}
          formatter={(value, name) => [formatValue(Number(value)), name]}
        />
        {series.length > 1 && <Legend {...LEGEND_PROPS} />}
        {series.map((item) => (
          <Area
            key={item.key}
            dataKey={(point: T) => Number(point[item.key])}
            name={item.name}
            stackId={stacked ? "total" : undefined}
            type="linear"
            stroke={item.color}
            strokeWidth={2}
            fill={item.color}
            fillOpacity={0.12}
            activeDot={{ r: 4, stroke: "var(--color-card)", strokeWidth: 2 }}
            isAnimationActive={false}
          />
        ))}
      </AreaChart>
    </ResponsiveContainer>
  )
}
