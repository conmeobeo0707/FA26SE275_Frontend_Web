import { DailyAreaChart } from "@/components/dashboard/DailyAreaChart"
import { DashboardCard } from "@/components/dashboard/DashboardCard"
import { BarChartSkeleton, LinesSkeleton } from "@/components/ui/skeleton-patterns"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { useDashboardQuery } from "@/hooks/useDashboardQuery"
import { formatRate } from "@/lib/dashboardRange"
import { formatNumber } from "@/lib/format"
import { roleDashboardService } from "@/services/roleDashboardService"
import type { AiErrorGroup, AiReliability } from "@/types"

const HEIGHT = 240

type Feature = AiReliability["features"][number]

const FEATURE_LABEL: Record<Feature["feature"], string> = {
  RECIPE_VIDEO: "Trích xuất từ video",
  INGREDIENT_IMAGE: "Nhận diện ảnh",
}

const ERROR_LABEL: Record<AiErrorGroup, string> = {
  CAPACITY: "Quá tải",
  SYSTEM: "Lỗi hệ thống",
  INPUT: "Đầu vào không hợp lệ",
  UNKNOWN: "Khác",
}

type Segment = "SUCCESS" | AiErrorGroup

/**
 * Drawing and legend order. Blue and terracotta are left out on purpose: the usage card next to this one uses them
 * for the two features, so the same colour must not mean "success" or "system error" here.
 */
const SEGMENTS: { key: Segment; label: string; color: string }[] = [
  { key: "SUCCESS", label: "Thành công", color: "var(--chart-3)" },
  { key: "SYSTEM", label: ERROR_LABEL.SYSTEM, color: "var(--color-series-2)" },
  { key: "CAPACITY", label: ERROR_LABEL.CAPACITY, color: "var(--chart-5)" },
  { key: "INPUT", label: ERROR_LABEL.INPUT, color: "var(--chart-4)" },
  { key: "UNKNOWN", label: ERROR_LABEL.UNKNOWN, color: "var(--color-muted-foreground)" },
]

/** Success plus one entry per error group; codes are kept for the tooltip, to look up logs. */
function segmentsOf(feature: Feature) {
  const counts = new Map<Segment, { count: number; codes: string[] }>([
    ["SUCCESS", { count: feature.succeeded, codes: [] }],
  ])
  for (const { group, code, count } of feature.errors) {
    const entry = counts.get(group) ?? { count: 0, codes: [] }
    entry.count += count
    if (code) entry.codes.push(`${code} (${formatNumber(count)})`)
    counts.set(group, entry)
  }
  return SEGMENTS.flatMap((segment) => {
    const entry = counts.get(segment.key)
    return entry && entry.count > 0 ? [{ ...segment, ...entry }] : []
  })
}

/** One 100% stacked bar per feature, so both success rates sit on the same scale. */
function FeatureReliability({ feature }: { feature: Feature }) {
  const total = feature.succeeded + feature.failed
  const segments = segmentsOf(feature)

  return (
    <div className="flex min-w-0 flex-col gap-2">
      {/* Same three lines for every feature: name + success rate, bar, then volume and time. */}
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="min-w-0 truncate text-sm font-medium">{FEATURE_LABEL[feature.feature] ?? feature.feature}</h3>
        <p className="shrink-0 text-xs text-muted-foreground">
          <span className="text-base font-semibold text-foreground tabular-nums">{formatRate(feature.successRate)}</span>{" "}
          thành công
        </p>
      </div>
      {total === 0 ? (
        <div className="h-4 rounded-sm bg-muted" aria-label="Chưa có lượt dùng" />
      ) : (
        <div className="flex h-4 gap-0.5 overflow-hidden rounded-sm" role="img" aria-label={segments.map((s) => `${s.label} ${s.count}`).join(", ")}>
          {segments.map((segment) => (
            <Tooltip key={segment.key}>
              <TooltipTrigger asChild>
                <span
                  tabIndex={0}
                  className="h-full min-w-1 outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  style={{ flexGrow: segment.count, flexBasis: 0, backgroundColor: segment.color }}
                />
              </TooltipTrigger>
              <TooltipContent>
                <p className="font-medium">{segment.label}</p>
                <p>
                  {formatNumber(segment.count)} lượt · {formatRate((segment.count / total) * 100)}
                </p>
                {segment.codes.length > 0 && <p className="opacity-80">{segment.codes.join(", ")}</p>}
              </TooltipContent>
            </Tooltip>
          ))}
        </div>
      )}
      <p className="text-xs text-muted-foreground tabular-nums">
        {formatNumber(total)} lượt
        {feature.medianSeconds !== null && ` · xử lý ${formatNumber(feature.medianSeconds)} giây`}
      </p>
    </div>
  )
}

/** Legend for the groups that actually appear, in drawing order. */
function ReliabilityLegend({ features }: { features: Feature[] }) {
  const present = new Set(features.flatMap((feature) => segmentsOf(feature).map((s) => s.key)))
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1.5 border-t pt-4 text-xs text-muted-foreground">
      {SEGMENTS.filter((segment) => present.has(segment.key)).map((segment) => (
        <li key={segment.key} className="flex items-center gap-1.5">
          <span aria-hidden className="size-2.5 rounded-sm" style={{ backgroundColor: segment.color }} />
          {segment.label}
        </li>
      ))}
    </ul>
  )
}

export function AiUsageCard({ range, className }: { range: { from: string; to: string }; className?: string }) {
  const usage = useDashboardQuery(["ai-usage", range], () => roleDashboardService.aiUsage(range))

  return (
    <DashboardCard
      className={className}
      title="Lượt dùng AI"
      // Total for the range, next to the title instead of a lone figure above the chart.
      action={
        usage.data && (
          <p className="text-xs text-muted-foreground">
            <span className="text-base font-semibold text-foreground tabular-nums">
              {formatNumber(usage.data.totals.aiCustomers)}
            </span>{" "}
            khách dùng AI
          </p>
        )
      }
      query={usage}
      skeleton={<BarChartSkeleton height={HEIGHT} />}
      isEmpty={(data) => data.points.every((point) => point.ingredientImage === 0 && point.recipeVideo === 0)}
    >
      {(data) => (
        <DailyAreaChart
          data={data.points}
          dateKey="date"
          series={[
            { key: "ingredientImage", name: FEATURE_LABEL.INGREDIENT_IMAGE, color: "var(--color-series-3)" },
            { key: "recipeVideo", name: FEATURE_LABEL.RECIPE_VIDEO, color: "var(--color-series-1)" },
          ]}
          // Not stacked: each line shows its own count, the same number as the tooltip.
          height={HEIGHT}
        />
      )}
    </DashboardCard>
  )
}

export function AiResultsCard({ range, className }: { range: { from: string; to: string }; className?: string }) {
  const reliability = useDashboardQuery(["ai-reliability", range], () => roleDashboardService.aiReliability(range))

  return (
    <DashboardCard
      className={className}
      contentClassName="flex flex-1 flex-col justify-center"
      title="Kết quả xử lý AI"
      query={reliability}
      skeleton={<LinesSkeleton lines={3} className="h-10 w-full" />}
      isEmpty={(data) => data.features.every((feature) => feature.succeeded + feature.failed === 0)}
    >
      {(data) => (
        <TooltipProvider>
          <div className="flex flex-col gap-5">
            {data.features.map((feature) => (
              <FeatureReliability key={feature.feature} feature={feature} />
            ))}
            <ReliabilityLegend features={data.features} />
          </div>
        </TooltipProvider>
      )}
    </DashboardCard>
  )
}
