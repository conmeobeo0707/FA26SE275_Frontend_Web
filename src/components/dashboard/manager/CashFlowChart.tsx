import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"

import { GRID_PROPS, LEGEND_PROPS, TOOLTIP_PROPS, X_AXIS_PROPS, Y_AXIS_PROPS } from "@/components/dashboard/chartProps"
import { formatCompactVND, formatMonth, lastMonths } from "@/lib/dashboardRange"
import { formatVND } from "@/lib/format"
import type { CashFlowReport } from "@/types"

// The card-colored stroke leaves a thin gap between stacked parts.
const BAR_PROPS = { stroke: "var(--color-card)", strokeWidth: 1, maxBarSize: 20, isAnimationActive: false } as const

/** Money in next to money out (split by kind), with the net as a line. Months that have not started stay blank. */
export function CashFlowChart({ months }: { months: CashFlowReport["months"] }) {
  const thisMonth = lastMonths(1).to
  const data = months.map((month) => (month.month > thisMonth ? { month: month.month } : month))

  return (
    <ResponsiveContainer width="100%" height={280}>
      <ComposedChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
        <CartesianGrid {...GRID_PROPS} />
        <XAxis {...X_AXIS_PROPS} dataKey="month" tickFormatter={(month: string) => `T${Number(month.slice(5))}`} />
        <YAxis {...Y_AXIS_PROPS} width={56} tickFormatter={formatCompactVND} />
        <Tooltip
          {...TOOLTIP_PROPS}
          labelFormatter={(label) => `Tháng ${formatMonth(String(label))}`}
          formatter={(value, name) => [formatVND(Number(value)), name]}
        />
        <Legend {...LEGEND_PROPS} />
        <ReferenceLine y={0} stroke="var(--color-muted-foreground)" />
        <Bar {...BAR_PROPS} dataKey="cashIn" name="Tiền thu" stackId="in" fill="var(--color-series-3)" />
        <Bar {...BAR_PROPS} dataKey="expenses" name="Phiếu chi" stackId="out" fill="var(--color-series-2)" />
        <Bar
          {...BAR_PROPS}
          dataKey="supplierPayments"
          name="Trả nhà cung cấp"
          stackId="out"
          fill="var(--color-series-1)"
        />
        <Line
          dataKey="net"
          name="Ròng"
          type="linear"
          stroke="var(--color-foreground)"
          strokeWidth={2}
          dot={{ r: 4, fill: "var(--color-foreground)", stroke: "var(--color-card)", strokeWidth: 2 }}
          isAnimationActive={false}
        />
      </ComposedChart>
    </ResponsiveContainer>
  )
}
