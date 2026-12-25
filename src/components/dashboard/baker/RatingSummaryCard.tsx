import { Link } from "react-router-dom"

import { BarList } from "@/components/dashboard/BarList"
import { DashboardCard } from "@/components/dashboard/DashboardCard"
import { DASHBOARD_LIST_MIN_HEIGHT, DASHBOARD_LIST_ROWS } from "@/components/dashboard/listProps"
import { Badge } from "@/components/ui/badge"
import { LinesSkeleton } from "@/components/ui/skeleton-patterns"
import { ROUTES } from "@/config/routes"
import { useDashboardQuery } from "@/hooks/useDashboardQuery"
import { formatNumber } from "@/lib/format"
import { roleDashboardService } from "@/services/roleDashboardService"
import type { RecipeDashboardScope } from "@/types"

const CURRENT_BADGE = <Badge variant="outline">Hiện tại</Badge>
const EMPTY_TEXT = "Chưa có dữ liệu."

interface RatingCardProps {
  scope: RecipeDashboardScope
  className?: string
}

/** Same key in both cards, so the rating endpoint is fetched once for the page. */
function useRatingSummary(scope: RecipeDashboardScope) {
  return useDashboardQuery(["rating-summary", scope], () => roleDashboardService.ratingSummary(scope))
}

export function RatingSummaryCard({ scope, className }: RatingCardProps) {
  const query = useRatingSummary(scope)

  return (
    <DashboardCard
      className={className}
      contentClassName="flex flex-1 flex-col justify-center"
      title="Đánh giá của khách"
      action={CURRENT_BADGE}
      query={query}
      skeleton={<LinesSkeleton lines={5} className="h-8 w-full" />}
      isEmpty={(data) => data.distribution.every((item) => item.count === 0)}
      emptyText={EMPTY_TEXT}
    >
      {(data) => (
        <BarList
          total={data.distribution.reduce((sum, item) => sum + item.count, 0)}
          items={[...data.distribution]
            .sort((a, b) => b.score - a.score)
            .map((item) => ({
              key: String(item.score),
              label: `${item.score} sao`,
              value: item.count,
              display: formatNumber(item.count),
            }))}
        />
      )}
    </DashboardCard>
  )
}

export function LowRatedCard({ scope, className }: RatingCardProps) {
  const query = useRatingSummary(scope)

  return (
    <DashboardCard
      className={className}
      title="Công thức điểm thấp"
      info="Điểm trung bình dưới 3,5 và có từ 3 đánh giá, thấp nhất xếp trước."
      action={CURRENT_BADGE}
      reserveClassName={DASHBOARD_LIST_MIN_HEIGHT}
      query={query}
      skeleton={<LinesSkeleton lines={5} className="h-11 w-full" />}
      isEmpty={(data) => data.lowRated.length === 0}
      emptyText={EMPTY_TEXT}
    >
      {(data) => (
        <ul className="flex flex-col gap-2">
          {data.lowRated.slice(0, DASHBOARD_LIST_ROWS).map((recipe) => (
            <li key={recipe.recipeId}>
              <Link
                to={ROUTES.BAKERSTAFF.recipeDetail(recipe.recipeId)}
                className="flex min-h-11 items-center justify-between gap-3 rounded-lg border px-3 py-2 text-sm transition-colors hover:bg-muted"
              >
                <span className="min-w-0 truncate font-medium">{recipe.title}</span>
                <span className="shrink-0 tabular-nums">
                  {formatNumber(recipe.averageRating)} sao · {formatNumber(recipe.ratingCount)} đánh giá
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </DashboardCard>
  )
}
