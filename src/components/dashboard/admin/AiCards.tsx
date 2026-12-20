import { BarList } from "@/components/dashboard/BarList"
import { DailyAreaChart } from "@/components/dashboard/DailyAreaChart"
import { DashboardCard } from "@/components/dashboard/DashboardCard"
import { Figure } from "@/components/dashboard/Figure"
import { Progress } from "@/components/ui/progress"
import { BarChartSkeleton, LinesSkeleton } from "@/components/ui/skeleton-patterns"
import { useDashboardQuery } from "@/hooks/useDashboardQuery"
import { formatRate } from "@/lib/dashboardRange"
import { formatNumber } from "@/lib/format"
import { roleDashboardService } from "@/services/roleDashboardService"
import type { AiErrorGroup, AiReliability } from "@/types"

const HEIGHT = 240

type Feature = AiReliability["features"][number]

const FEATURE_LABEL: Record<Feature["feature"], string> = {
  RECIPE_VIDEO: "Trích công thức từ video",
  INGREDIENT_IMAGE: "Nhận diện nguyên liệu từ ảnh",
}

const ERROR_LABEL: Record<AiErrorGroup, string> = {
  CAPACITY: "Hết quota, quá tải",
  SYSTEM: "Lỗi AI, hệ thống",
  INPUT: "Video không phù hợp",
  UNKNOWN: "Chưa rõ nguyên nhân",
}

/** The BE lists errors by code; one bar per group, with the codes under it for looking up logs. */
function errorItems(errors: Feature["errors"]) {
  const groups = new Map<AiErrorGroup, { count: number; codes: string[] }>()
  for (const { group, code, count } of errors) {
    const entry = groups.get(group) ?? { count: 0, codes: [] }
    entry.count += count
    if (code) entry.codes.push(`${code} (${formatNumber(count)})`)
    groups.set(group, entry)
  }
  return [...groups]
    .sort(([, a], [, b]) => b.count - a.count)
    .map(([group, { count, codes }]) => ({
      key: group,
      label: ERROR_LABEL[group] ?? group,
      value: count,
      display: formatNumber(count),
      hint: codes.join(", ") || undefined,
    }))
}

/** Numbers on the left, error causes on the right; stacked when the card itself is narrow. */
function FeatureReliability({ feature }: { feature: Feature }) {
  return (
    <section className="flex min-w-0 flex-col gap-4 py-5 first:pt-0 last:pb-0">
      <h3 className="text-sm font-medium">{FEATURE_LABEL[feature.feature] ?? feature.feature}</h3>
      <div className="grid gap-x-6 gap-y-4 @md:grid-cols-2">
        <div className="grid grid-cols-2 gap-4">
          <Figure
            label="Thành công"
            value={formatRate(feature.successRate)}
            note={`${formatNumber(feature.succeeded)}/${formatNumber(feature.succeeded + feature.failed)} lượt`}
          />
          <Figure
            label="Thời gian xử lý"
            value={feature.medianSeconds === null ? "—" : `${formatNumber(feature.medianSeconds)} giây`}
            note={feature.medianSeconds === null ? "Chưa có số đo" : "Trung vị"}
          />
        </div>
        {feature.errors.length === 0 ? (
          <p className="text-sm text-muted-foreground">Không có lượt lỗi.</p>
        ) : (
          <BarList items={errorItems(feature.errors)} />
        )}
      </div>
    </section>
  )
}

export function AiCards({ range }: { range: { from: string; to: string } }) {
  const usage = useDashboardQuery(["ai-usage", range], () => roleDashboardService.aiUsage(range))
  const reliability = useDashboardQuery(["ai-reliability", range], () => roleDashboardService.aiReliability(range))
  const conversion = useDashboardQuery(["ai-conversion", range], () => roleDashboardService.aiConversion(range))
  const windowDays = conversion.data?.windowDays

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <DashboardCard
        title="Lượt dùng AI"
        description="Không gồm lượt bị chặn vì hết điểm hoặc hết hạn mức ngày"
        query={usage}
        skeleton={<BarChartSkeleton height={HEIGHT} />}
        isEmpty={(data) => data.points.every((point) => point.ingredientImage === 0 && point.recipeVideo === 0)}
        emptyText="Chưa có lượt dùng AI nào trong khoảng này."
      >
        {(data) => (
          <div className="flex flex-col gap-5">
            <div className="grid grid-cols-3 gap-4">
              <Figure label="Nhận diện ảnh" value={formatNumber(data.totals.ingredientImage)} note="lượt" />
              <Figure label="Trích video" value={formatNumber(data.totals.recipeVideo)} note="lượt" />
              <Figure label="Khách dùng AI" value={formatNumber(data.totals.aiCustomers)} note="khách" />
            </div>
            <DailyAreaChart
              data={data.points}
              dateKey="date"
              series={[
                { key: "ingredientImage", name: "Nhận diện ảnh", color: "var(--color-series-3)" },
                { key: "recipeVideo", name: "Trích video", color: "var(--color-series-1)" },
              ]}
              stacked
              height={HEIGHT}
            />
          </div>
        )}
      </DashboardCard>

      <DashboardCard
        title="Độ ổn định của AI"
        description="Số lượt lỗi theo nguyên nhân. Hệ thống chưa lưu nguyên nhân lỗi nhận diện ảnh"
        query={reliability}
        skeleton={<LinesSkeleton lines={6} className="h-10 w-full" />}
        isEmpty={(data) => data.features.every((feature) => feature.succeeded + feature.failed === 0)}
        emptyText="Chưa có lượt dùng AI nào trong khoảng này."
      >
        {(data) => (
          <div className="@container flex flex-col divide-y">
            {data.features.map((feature) => (
              <FeatureReliability key={feature.feature} feature={feature} />
            ))}
          </div>
        )}
      </DashboardCard>

      <DashboardCard
        className="lg:col-span-2"
        title="Mua hàng sau khi dùng AI"
        description={
          windowDays === undefined
            ? "Khách có đơn đã giao, đặt sau khi dùng AI"
            : `Khách có đơn đã giao, đặt trong ${windowDays} ngày sau khi dùng AI`
        }
        query={conversion}
        skeleton={<LinesSkeleton lines={3} />}
        // The BE only judges a use once the window after it is over, so a short range is nearly always empty.
        isEmpty={(data) => data.aiCustomers === 0}
        emptyText={`Chưa đủ dữ liệu: lượt dùng AI chỉ được tính sau ${windowDays} ngày. Hãy thử chọn kỳ dài hơn.`}
      >
        {(data) => (
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <p className="text-2xl font-semibold">{formatRate(data.conversionRate)}</p>
              <p className="text-sm text-muted-foreground">
                {formatNumber(data.purchasedCustomers)}/{formatNumber(data.aiCustomers)} khách
              </p>
            </div>
            <Progress value={data.conversionRate ?? 0} aria-label="Tỷ lệ khách mua hàng sau khi dùng AI" />
            <p className="text-xs text-muted-foreground">
              Chưa tính lượt dùng AI trong {data.windowDays} ngày gần nhất. Đây là mối liên hệ, chưa chứng minh AI khiến
              khách mua hàng.
            </p>
          </div>
        )}
      </DashboardCard>
    </div>
  )
}
