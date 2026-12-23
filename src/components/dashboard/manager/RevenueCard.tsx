import { useState } from "react"

import { DailyAreaChart } from "@/components/dashboard/DailyAreaChart"
import { DashboardCard } from "@/components/dashboard/DashboardCard"
import { SegmentedFilter } from "@/components/dashboard/SegmentedFilter"
import { BarChartSkeleton } from "@/components/ui/skeleton-patterns"
import { useDashboardQuery } from "@/hooks/useDashboardQuery"
import { fillRevenueDays, formatCompactVND } from "@/lib/dashboardRange"
import { formatVND } from "@/lib/format"
import { staffOrderService } from "@/services/staffOrderService"

const HEIGHT = 260

const METRICS = [
  { value: "revenue", label: "Doanh thu" },
  { value: "orderCount", label: "Số đơn" },
] as const

type Metric = (typeof METRICS)[number]["value"]

interface RevenueCardProps {
  range: { from: string; to: string }
  className?: string
}

/**
 * Revenue or delivered-order count per day, one at a time: their scales are too far apart for one axis.
 * Uses the same query key as the summary cards, so the report is fetched once.
 */
export function RevenueCard({ range, className }: RevenueCardProps) {
  const [metric, setMetric] = useState<Metric>("revenue")
  const revenue = useDashboardQuery(["revenue", range], () => staffOrderService.revenueReport({ type: "DAY", ...range }))

  return (
    <DashboardCard
      className={className}
      title="Doanh thu theo ngày"
      info="Doanh thu sau giảm giá, không gồm phí ship. Tính theo ngày giao, không gồm đơn giao bù."
      action={<SegmentedFilter label="Số liệu hiển thị" options={METRICS} value={metric} onChange={setMetric} />}
      query={revenue}
      skeleton={<BarChartSkeleton height={HEIGHT} />}
      isEmpty={(report) => report.totalOrders === 0}
    >
      {(report) => {
        const data = fillRevenueDays(report.points, range.from, range.to)
        return metric === "revenue" ? (
          <DailyAreaChart
            data={data}
            dateKey="period"
            series={[{ key: "revenue", name: "Doanh thu", color: "var(--color-series-1)" }]}
            height={HEIGHT}
            formatValue={formatVND}
            formatTick={formatCompactVND}
          />
        ) : (
          <DailyAreaChart
            data={data}
            dateKey="period"
            series={[{ key: "orderCount", name: "Đơn đã giao", color: "var(--color-series-3)" }]}
            height={HEIGHT}
          />
        )
      }}
    </DashboardCard>
  )
}
