import { Label, Pie, PieChart } from "recharts"

import { DailyAreaChart } from "@/components/dashboard/DailyAreaChart"
import { DashboardCard } from "@/components/dashboard/DashboardCard"
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import { BarChartSkeleton } from "@/components/ui/skeleton-patterns"
import { useDashboardQuery } from "@/hooks/useDashboardQuery"
import { formatRate } from "@/lib/dashboardRange"
import { formatNumber } from "@/lib/format"
import { roleDashboardService } from "@/services/roleDashboardService"
import type { RecommendationPerformance } from "@/types"

const HEIGHT = 240

type Share = RecommendationPerformance["views"]

const shareRate = ({ recommended, total }: Share) => (total === 0 ? null : (recommended / total) * 100)

const SHARE_SIZE = 140

const SHARE_CONFIG = {
  recommended: { label: "Từ gợi ý", color: "var(--color-series-1)" },
  other: { label: "Nguồn khác", color: "var(--color-series-3)" },
} satisfies ChartConfig

/** Recommended vs other as a donut with the share in the middle; same colours as the daily chart below. */
function ShareDonut({ label, share }: { label: string; share: Share }) {
  const empty = share.total === 0
  const data = empty
    ? [{ key: "empty", value: 1, fill: "var(--color-muted)" }]
    : [
        { key: "recommended", value: share.recommended, fill: "var(--color-recommended)" },
        { key: "other", value: share.total - share.recommended, fill: "var(--color-other)" },
      ]

  return (
    <div className="flex min-w-0 flex-col items-center gap-1 text-center">
      <ChartContainer
        config={SHARE_CONFIG}
        className="aspect-square"
        style={{ height: SHARE_SIZE, width: SHARE_SIZE }}
        aria-label={`${label}: ${formatRate(shareRate(share))}`}
      >
        <PieChart>
          {!empty && (
            <ChartTooltip
              cursor={false}
              content={<ChartTooltipContent hideLabel nameKey="key" valueFormatter={(v) => `${formatNumber(v)} lượt`} />}
            />
          )}
          <Pie
            data={data}
            dataKey="value"
            nameKey="key"
            innerRadius={44}
            outerRadius={64}
            strokeWidth={3}
            isAnimationActive={false}
          >
            <Label
              content={({ viewBox }) =>
                viewBox && "cx" in viewBox && "cy" in viewBox ? (
                  <text x={viewBox.cx} y={viewBox.cy} textAnchor="middle" dominantBaseline="middle">
                    <tspan x={viewBox.cx} y={viewBox.cy} className="fill-foreground text-lg font-semibold">
                      {formatRate(shareRate(share))}
                    </tspan>
                  </text>
                ) : null
              }
            />
          </Pie>
        </PieChart>
      </ChartContainer>
      <p className="text-sm font-medium">{label}</p>
      <p className="text-xs text-muted-foreground">
        {formatNumber(share.recommended)}/{formatNumber(share.total)} lượt
      </p>
    </div>
  )
}

export function RecommendationCard({ range, className }: { range: { from: string; to: string }; className?: string }) {
  const query = useDashboardQuery(["recommendation-performance", range], () =>
    roleDashboardService.recommendationPerformance(range),
  )

  return (
    <DashboardCard
      className={className}
      contentClassName="@container"
      title="Tương tác từ gợi ý"
      query={query}
      skeleton={<BarChartSkeleton height={HEIGHT} />}
      isEmpty={(data) => data.views.total === 0 && data.bookmarks.total === 0}
    >
      {(data) => (
        <div className="flex flex-col gap-5 @2xl:flex-row @2xl:items-center">
          <div className="grid shrink-0 grid-cols-2 gap-4">
            <ShareDonut label="Lượt xem" share={data.views} />
            <ShareDonut label="Lượt lưu" share={data.bookmarks} />
          </div>
          <div className="min-w-0 flex-1">
            <DailyAreaChart
              data={data.points}
              dateKey="date"
              series={[
                { key: "recommendedViews", name: "Từ gợi ý", color: "var(--color-series-1)" },
                { key: "otherViews", name: "Nguồn khác", color: "var(--color-series-3)" },
              ]}
              // Not stacked: each line shows its own count, the same number as the tooltip.
              height={HEIGHT}
            />
          </div>
        </div>
      )}
    </DashboardCard>
  )
}
