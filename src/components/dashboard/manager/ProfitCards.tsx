import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  XAxis,
  YAxis,
} from "recharts"
import { Link } from "react-router-dom"

import { GRID_PROPS, X_AXIS_PROPS, Y_AXIS_PROPS } from "@/components/dashboard/chartProps"
import { DashboardCard } from "@/components/dashboard/DashboardCard"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import { BarChartSkeleton } from "@/components/ui/skeleton-patterns"
import { ROUTES } from "@/config/routes"
import { useDashboardQuery } from "@/hooks/useDashboardQuery"
import { formatCompactVND, formatMonth, lastMonths } from "@/lib/dashboardRange"
import { formatVND } from "@/lib/format"
import { financialReportService } from "@/services/financialReportService"
import type { FinancialReportMonth } from "@/types"

const HEIGHT = 260
const MONTHS = 6

const WATERFALL_CONFIG = { span: { label: "Số tiền" } } satisfies ChartConfig
const NET_PROFIT_CONFIG = {
  netProfit: { label: "Lợi nhuận", color: "var(--color-series-1)" },
} satisfies ChartConfig

/** Both cards are month-based, so they ignore the 7/30/90-day filter. */
const MONTHLY_BADGE = <Badge variant="outline">Theo tháng</Badge>

interface WaterfallStep {
  label: string
  /** Signed amount shown to the reader; `span` is where the bar sits on the axis. */
  amount: number
  span: [number, number]
  /** Read by Recharts for the bar and by the tooltip swatch. */
  fill: string
}

/**
 * "Doanh thu" here is `netRevenue`, the same sum of `orders.revenue` over delivered NORMAL orders as the revenue
 * report behind the KPI row, so it carries the same name.
 */
function toWaterfall(month: FinancialReportMonth): WaterfallStep[] {
  const total = (label: string, amount: number): WaterfallStep => ({
    label,
    amount,
    span: [Math.min(0, amount), Math.max(0, amount)],
    fill: "var(--color-series-1)",
  })
  const deduct = (label: string, from: number, amount: number): WaterfallStep => ({
    label,
    amount: -amount,
    span: [Math.min(from, from - amount), Math.max(from, from - amount)],
    fill: "var(--color-series-2)",
  })
  return [
    total("Bán hàng", month.grossSales),
    deduct("Giảm giá", month.grossSales, month.discounts),
    total("Doanh thu", month.netRevenue),
    deduct("Giá vốn", month.netRevenue, month.cogs),
    deduct("Chi phí", month.grossProfit, month.operatingExpenses),
    deduct("Hao hụt", month.grossProfit - month.operatingExpenses, month.totalShrinkage),
    total("Lợi nhuận", month.netProfit),
  ]
}

const hasNumbers = (month: FinancialReportMonth) =>
  month.grossSales !== 0 || month.operatingExpenses !== 0 || month.totalShrinkage !== 0

/** Shared by both cards (same key), so the report is fetched once. */
function useMonthlyReport() {
  const months = lastMonths(MONTHS)
  const report = useDashboardQuery(["financial", months], async () => {
    const data = await financialReportService.getMonthlyReport(months.from, months.to)
    return data.months
  })
  return { months, report }
}

export function ProfitWaterfallCard({ className }: { className?: string }) {
  const { months, report } = useMonthlyReport()

  return (
    <DashboardCard
      className={className}
      title={`Từ doanh thu đến lợi nhuận, tháng ${formatMonth(months.to)}`}
      info="Tính từ đầu tháng đến hôm nay."
      action={
        <div className="flex items-center gap-3">
          {MONTHLY_BADGE}
          <Button asChild variant="link" size="sm" className="h-auto p-0">
            <Link to={ROUTES.MANAGER.financialReport}>Xem báo cáo</Link>
          </Button>
        </div>
      }
      query={report}
      skeleton={<BarChartSkeleton bars={7} height={HEIGHT} />}
      isEmpty={(data) => !data.some((month) => month.month === months.to && hasNumbers(month))}
    >
      {(data) => {
        const steps = toWaterfall(data.find((month) => month.month === months.to)!)
        return (
          <>
            <ChartContainer config={WATERFALL_CONFIG} className="aspect-auto w-full" style={{ height: HEIGHT }}>
              <BarChart data={steps} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                <CartesianGrid {...GRID_PROPS} />
                <XAxis {...X_AXIS_PROPS} dataKey="label" />
                <YAxis {...Y_AXIS_PROPS} width={56} tickFormatter={formatCompactVND} />
                <ChartTooltip
                  content={
                    <ChartTooltipContent
                      valueFormatter={(_value, point) => formatVND((point as WaterfallStep).amount)}
                    />
                  }
                />
                <ReferenceLine y={0} stroke="var(--color-border)" />
                <Bar dataKey="span" maxBarSize={40} radius={4} isAnimationActive={false} />
              </BarChart>
            </ChartContainer>
            <ul className="mt-4 flex flex-wrap justify-center gap-x-4 gap-y-1 border-t pt-4 text-xs">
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
  )
}

export function NetProfitCard({ className }: { className?: string }) {
  const { report } = useMonthlyReport()

  return (
    <DashboardCard
      className={className}
      title={`Lợi nhuận ${MONTHS} tháng`}
      info="Tháng này mới tính đến hôm nay."
      action={MONTHLY_BADGE}
      query={report}
      skeleton={<BarChartSkeleton bars={MONTHS} height={HEIGHT} />}
      isEmpty={(data) => !data.some(hasNumbers)}
    >
      {(data) => (
        <ChartContainer config={NET_PROFIT_CONFIG} className="aspect-auto w-full" style={{ height: HEIGHT }}>
          <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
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
            <ReferenceLine y={0} stroke="var(--color-muted-foreground)" />
            <Line
              dataKey="netProfit"
              type="linear"
              stroke="var(--color-netProfit)"
              strokeWidth={2}
              dot={{ r: 4, fill: "var(--color-netProfit)", stroke: "var(--color-card)", strokeWidth: 2 }}
              isAnimationActive={false}
            />
          </LineChart>
        </ChartContainer>
      )}
    </DashboardCard>
  )
}
