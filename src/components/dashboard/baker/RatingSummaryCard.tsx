import { Link } from "react-router-dom"

import { BarList } from "@/components/dashboard/BarList"
import { DashboardCard } from "@/components/dashboard/DashboardCard"
import { LinesSkeleton } from "@/components/ui/skeleton-patterns"
import { ROUTES } from "@/config/routes"
import { useDashboardQuery } from "@/hooks/useDashboardQuery"
import { formatNumber } from "@/lib/format"
import { roleDashboardService } from "@/services/roleDashboardService"
import type { RecipeDashboardScope } from "@/types"

export function RatingSummaryCard({ scope }: { scope: RecipeDashboardScope }) {
  const query = useDashboardQuery(["rating-summary", scope], () => roleDashboardService.ratingSummary(scope))

  return (
    <DashboardCard
      title="Đánh giá của khách"
      description="Đánh giá hiện tại, không theo bộ lọc ngày"
      query={query}
      skeleton={<LinesSkeleton lines={5} className="h-8 w-full" />}
      isEmpty={(data) => data.distribution.every((item) => item.count === 0)}
      emptyText="Chưa có đánh giá nào."
    >
      {(data) => (
        <div className="flex flex-col gap-5">
          <BarList
            items={[...data.distribution]
              .sort((a, b) => b.score - a.score)
              .map((item) => ({
                key: String(item.score),
                label: `${item.score} sao`,
                value: item.count,
                display: formatNumber(item.count),
              }))}
          />
          <div>
            <h3 className="mb-2 text-sm font-medium">Công thức điểm thấp, nên sửa</h3>
            {data.lowRated.length === 0 ? (
              <p className="text-sm text-muted-foreground">Không có công thức nào điểm thấp.</p>
            ) : (
              <ul className="flex max-h-72 flex-col gap-2 overflow-y-auto">
                {data.lowRated.map((recipe) => (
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
          </div>
        </div>
      )}
    </DashboardCard>
  )
}
