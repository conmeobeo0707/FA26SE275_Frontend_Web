import { Bar, CartesianGrid, ComposedChart, Line, ReferenceLine, XAxis, YAxis } from "recharts"

import { GRID_PROPS, LEGEND_PROPS, X_AXIS_PROPS, Y_AXIS_PROPS } from "@/components/dashboard/chartProps"
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import { formatCompactVND, formatMonth, lastMonths } from "@/lib/dashboardRange"
import { formatVND } from "@/lib/format"
import type { CashFlowReport } from "@/types"

const CONFIG = {
  cashIn: { label: "Tiền thu", color: "var(--color-series-3)" },
  expenses: { label: "Phiếu chi", color: "var(--color-series-2)" },
  supplierPayments: { label: "Trả nhà cung cấp", color: "var(--color-series-1)" },
  net: { label: "Ròng", color: "var(--color-foreground)" },
} satisfies ChartConfig

// The card-colored stroke leaves a thin gap between stacked parts.
const BAR_PROPS = { stroke: "var(--color-card)", strokeWidth: 1, maxBarSize: 20, isAnimationActive: false } as const

/** Money in next to money out (split by kind), with the net as a line. Months that have not started stay blank. */
export function CashFlowChart({ months }: { months: CashFlowReport["months"] }) {
  const thisMonth = lastMonths(1).to
  const data = months.map((month) => (month.month > thisMonth ? { month: month.month } : month))

  return (
    <ChartContainer config={CONFIG} className="aspect-auto h-70 w-full">
      <ComposedChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
        <CartesianGrid {...GRID_PROPS} />
        <XAxis {...X_AXIS_PROPS} dataKey="month" tickFormatter={(month: string) => `T${Number(month.slice(5))}`} />
        <YAxis {...Y_AXIS_PROPS} width={56} tickFormatter={formatCompactVND} />
        <ChartTooltip
          content={
            <ChartTooltipContent
              labelFormatter={(label) => `Tháng ${formatMonth(String(label))}`}
              valueFormatter={formatVND}
            />
          }
        />
        <ChartLegend {...LEGEND_PROPS} content={<ChartLegendContent />} />
        <ReferenceLine y={0} stroke="var(--color-muted-foreground)" />
        <Bar {...BAR_PROPS} dataKey="cashIn" stackId="in" fill="var(--color-cashIn)" />
        <Bar {...BAR_PROPS} dataKey="expenses" stackId="out" fill="var(--color-expenses)" />
        <Bar {...BAR_PROPS} dataKey="supplierPayments" stackId="out" fill="var(--color-supplierPayments)" />
        <Line
          dataKey="net"
          type="linear"
          stroke="var(--color-net)"
          strokeWidth={2}
          dot={{ r: 4, fill: "var(--color-net)", stroke: "var(--color-card)", strokeWidth: 2 }}
          isAnimationActive={false}
        />
      </ComposedChart>
    </ChartContainer>
  )
}
