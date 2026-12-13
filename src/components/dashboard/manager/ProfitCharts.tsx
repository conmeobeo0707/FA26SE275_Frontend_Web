import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import { Link } from "react-router-dom"

import { GRID_PROPS, TOOLTIP_PROPS, X_AXIS_PROPS, Y_AXIS_PROPS } from "@/components/dashboard/chartProps"
import { DashboardCard } from "@/components/dashboard/DashboardCard"
import { Button } from "@/components/ui/button"
import { BarChartSkeleton } from "@/components/ui/skeleton-patterns"
import { ROUTES } from "@/config/routes"
import { useDashboardQuery } from "@/hooks/useDashboardQuery"
import { formatCompactVND, formatMonth, lastMonths } from "@/lib/dashboardRange"
import { formatVND } from "@/lib/format"
import { financialReportService } from "@/services/financialReportService"
import type { FinancialReportMonth } from "@/types"

const HEIGHT = 260
const MONTHS = 6

interface WaterfallStep {
  label: string
  /** Signed amount shown to the reader; `span` is where the bar sits on the axis. */
  amount: number
  span: [number, number]
  isTotal: boolean
}

function toWaterfall(month: FinancialReportMonth): WaterfallStep[] {
  const total = (label: string, amount: number): WaterfallStep => ({
    label,
    amount,
    span: [Math.min(0, amount), Math.max(0, amount)],
    isTotal: true,
  })
  const deduct = (label: string, from: number, amount: number): WaterfallStep => ({
    label,
    amount: -amount,
    span: [Math.min(from, from - amount), Math.max(from, from - amount)],
    isTotal: false,
  })
  return [
    total("Bán hàng", month.grossSales),
    deduct("Giảm giá", month.grossSales, month.discounts),
    total("DT thuần", month.netRevenue),
    deduct("Giá vốn", month.netRevenue, month.cogs),
    deduct("Chi phí", month.grossProfit, month.operatingExpenses),
    deduct("Hao hụt", month.grossProfit - month.operatingExpenses, month.totalShrinkage),
    total("Lợi nhuận", month.netProfit),
  ]
}

const hasNumbers = (month: FinancialReportMonth) =>
  month.grossSales !== 0 || month.operatingExpenses !== 0 || month.totalShrinkage !== 0

/** Month-based, so it does not follow the 7/30/90-day filter. */
export function ProfitCharts() {
  const months = lastMonths(MONTHS)
  const report = useDashboardQuery(["financial", months], async () => {
    const data = await financialReportService.getMonthlyReport(months.from, months.to)
    return data.months
  })

  return (
    <div className="grid gap-4 lg:grid-cols-5">
      <DashboardCard
        className="lg:col-span-3"
        title={`Từ doanh thu đến lợi nhuận, tháng ${formatMonth(months.to)}`}
        description="Tính từ đầu tháng đến nay, không theo bộ lọc ngày"
        action={
          <Button asChild variant="link" size="sm" className="h-auto p-0">
            <Link to={ROUTES.MANAGER.financialReport}>Xem báo cáo</Link>
          </Button>
        }
        query={report}
        skeleton={<BarChartSkeleton bars={7} height={HEIGHT} />}
        isEmpty={(data) => !data.some((month) => month.month === months.to && hasNumbers(month))}
        emptyText="Tháng này chưa có doanh thu hay chi phí."
      >
        {(data) => {
          const steps = toWaterfall(data.find((month) => month.month === months.to)!)
          return (
            <>
              <ResponsiveContainer width="100%" height={HEIGHT}>
                <BarChart data={steps} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                  <CartesianGrid {...GRID_PROPS} />
                  <XAxis {...X_AXIS_PROPS} dataKey="label" />
                  <YAxis {...Y_AXIS_PROPS} width={56} tickFormatter={formatCompactVND} />
                  <Tooltip
                    {...TOOLTIP_PROPS}
                    formatter={(_value, _name, item) => [formatVND((item.payload as WaterfallStep).amount), "Số tiền"]}
                  />
                  <ReferenceLine y={0} stroke="var(--color-border)" />
                  <Bar dataKey="span" maxBarSize={40} radius={4} isAnimationActive={false}>
                    {steps.map((step) => (
                      <Cell key={step.label} fill={step.isTotal ? "var(--color-series-1)" : "var(--color-series-2)"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
              <ul className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs">
                <li className="flex items-center gap-1.5">
                  <span className="size-2.5 rounded-sm bg-series-1" aria-hidden="true" /> Còn lại
                </li>
                <li className="flex items-center gap-1.5">
                  <span className="size-2.5 rounded-sm bg-series-2" aria-hidden="true" /> Khoản trừ
                </li>
              </ul>
            </>
          )
        }}
      </DashboardCard>

      <DashboardCard
        className="lg:col-span-2"
        title={`Lợi nhuận thuần ${MONTHS} tháng`}
        description="Tháng này chưa trọn tháng"
        query={report}
        skeleton={<BarChartSkeleton bars={MONTHS} height={HEIGHT} />}
        isEmpty={(data) => !data.some(hasNumbers)}
      >
        {(data) => (
          <ResponsiveContainer width="100%" height={HEIGHT}>
            <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
              <CartesianGrid {...GRID_PROPS} />
              <XAxis {...X_AXIS_PROPS} dataKey="month" tickFormatter={(month: string) => `T${Number(month.slice(5))}`} />
              <YAxis {...Y_AXIS_PROPS} width={56} tickFormatter={formatCompactVND} />
              <Tooltip
                {...TOOLTIP_PROPS}
                labelFormatter={(label) => `Tháng ${formatMonth(String(label))}`}
                formatter={(value) => [formatVND(Number(value)), "Lợi nhuận thuần"]}
              />
              <ReferenceLine y={0} stroke="var(--color-muted-foreground)" />
              <Line
                dataKey="netProfit"
                type="linear"
                stroke="var(--color-series-1)"
                strokeWidth={2}
                dot={{ r: 4, fill: "var(--color-series-1)", stroke: "var(--color-card)", strokeWidth: 2 }}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </DashboardCard>
    </div>
  )
}
