import { useState } from "react"
import { Bar, BarChart, CartesianGrid, LabelList, XAxis, YAxis } from "recharts"
import { Link } from "react-router-dom"

import { GRID_PROPS, LEGEND_PROPS, X_AXIS_PROPS, Y_AXIS_PROPS } from "@/components/dashboard/chartProps"
import { DailyAreaChart } from "@/components/dashboard/DailyAreaChart"
import { DashboardCard } from "@/components/dashboard/DashboardCard"
import { Figure } from "@/components/dashboard/Figure"
import { Button } from "@/components/ui/button"
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { BarChartSkeleton } from "@/components/ui/skeleton-patterns"
import { ROUTES } from "@/config/routes"
import { useDashboardQuery } from "@/hooks/useDashboardQuery"
import { formatRate } from "@/lib/dashboardRange"
import { formatInstant, formatNumber } from "@/lib/format"
import { roleDashboardService } from "@/services/roleDashboardService"
import type { RecommendationPerformance } from "@/types"

const HEIGHT = 240

const MODEL_CONFIG = {
  baseline: { label: "Baseline", color: "var(--color-series-2)" },
  defaults: { label: "Trọng số mặc định", color: "var(--color-series-3)" },
  trained: { label: "Sau huấn luyện", color: "var(--color-series-1)" },
} satisfies ChartConfig

type Share = RecommendationPerformance["views"]
type Model = RecommendationPerformance["models"][number]

const shareRate = ({ recommended, total }: Share) => (total === 0 ? null : (recommended / total) * 100)

/** Scores are 0-1; shown as percentages like on the training page. */
const formatScore = (score: unknown) => formatRate(Number(score) * 100)

/** Compares scores inside one version only: each version was tested on the data of its own training day. */
function ModelScores({ models }: { models: Model[] }) {
  const [version, setVersion] = useState<number | null>(null)
  const model = models.find((m) => m.version === version) ?? models.find((m) => m.active) ?? models[0]
  const data = [
    { metric: `Hit@${model.evalK}`, ...scoresOf(model, "hitRate") },
    { metric: "MRR", ...scoresOf(model, "mrr") },
  ]
  // Bars are at least as wide as their label ("55,8%"), so neighbouring labels do not overlap (checked from 375px up).
  const bar = { maxBarSize: 48, radius: [4, 4, 0, 0] as [number, number, number, number], isAnimationActive: false }
  const label = (
    <LabelList position="top" formatter={formatScore} fill="var(--color-foreground)" stroke="none" fontSize={11} />
  )

  return (
    <div className="flex flex-col gap-4">
      <Select value={String(model.version)} onValueChange={(value) => setVersion(Number(value))}>
        <SelectTrigger aria-label="Phiên bản model" className="w-full sm:w-56">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {models.map((m) => (
            <SelectItem key={m.version} value={String(m.version)}>
              Model v{m.version}
              {m.active && " (đang dùng)"}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <ChartContainer config={MODEL_CONFIG} className="aspect-auto w-full" style={{ height: HEIGHT }}>
        <BarChart data={data} margin={{ top: 20, right: 8, bottom: 0, left: 0 }} barGap={4} barCategoryGap="6%">
          <CartesianGrid {...GRID_PROPS} />
          <XAxis {...X_AXIS_PROPS} dataKey="metric" />
          <YAxis {...Y_AXIS_PROPS} allowDecimals width={48} tickFormatter={formatScore} />
          <ChartTooltip content={<ChartTooltipContent valueFormatter={formatScore} />} />
          <ChartLegend {...LEGEND_PROPS} content={<ChartLegendContent />} />
          <Bar {...bar} dataKey="baseline" fill="var(--color-baseline)">
            {label}
          </Bar>
          <Bar {...bar} dataKey="defaults" fill="var(--color-defaults)">
            {label}
          </Bar>
          <Bar {...bar} dataKey="trained" fill="var(--color-trained)">
            {label}
          </Bar>
        </BarChart>
      </ChartContainer>
      <p className="text-xs text-muted-foreground">
        Huấn luyện {formatInstant(model.trainedAt)} · Kiểm tra trên {formatNumber(model.testCustomers)} khách
      </p>
    </div>
  )
}

function scoresOf(model: Model, metric: "hitRate" | "mrr") {
  return { baseline: model.baseline[metric], defaults: model.defaults[metric], trained: model.trained[metric] }
}

export function RecommendationCards({ range }: { range: { from: string; to: string } }) {
  const query = useDashboardQuery(["recommendation-performance", range], () =>
    roleDashboardService.recommendationPerformance(range),
  )

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <DashboardCard
        title="Lượt xem công thức đến từ gợi ý"
        description="Tỷ trọng trên tổng lượt xem, không phải tỷ lệ bấm vào gợi ý"
        query={query}
        skeleton={<BarChartSkeleton height={HEIGHT} />}
        isEmpty={(data) => data.views.total === 0 && data.bookmarks.total === 0}
        emptyText="Chưa có lượt xem công thức nào trong khoảng này."
      >
        {(data) => (
          <div className="flex flex-col gap-5">
            <div className="grid grid-cols-2 gap-4">
              <Figure
                label="Lượt xem từ gợi ý"
                value={formatRate(shareRate(data.views))}
                note={`${formatNumber(data.views.recommended)}/${formatNumber(data.views.total)} lượt`}
              />
              <Figure
                label="Lượt lưu từ gợi ý"
                value={formatRate(shareRate(data.bookmarks))}
                note={`${formatNumber(data.bookmarks.recommended)}/${formatNumber(data.bookmarks.total)} lượt`}
              />
            </div>
            <DailyAreaChart
              data={data.points}
              dateKey="date"
              series={[
                { key: "recommendedViews", name: "Từ gợi ý", color: "var(--color-series-1)" },
                { key: "otherViews", name: "Nguồn khác", color: "var(--color-series-3)" },
              ]}
              stacked
              height={HEIGHT}
            />
          </div>
        )}
      </DashboardCard>

      <DashboardCard
        title="Model gợi ý có tốt hơn không"
        description="Càng cao càng tốt. Chỉ so trong cùng một phiên bản, không theo bộ lọc ngày"
        action={
          <Button asChild variant="link" size="sm" className="h-auto p-0">
            <Link to={ROUTES.ADMIN.recommendationTraining}>Huấn luyện</Link>
          </Button>
        }
        query={query}
        skeleton={<BarChartSkeleton bars={6} height={HEIGHT} />}
        isEmpty={(data) => data.models.length === 0}
        emptyText="Chưa huấn luyện model nào."
      >
        {(data) => <ModelScores models={data.models} />}
      </DashboardCard>
    </div>
  )
}
