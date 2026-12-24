import { BookOpen, Eye, MessageCircleQuestion, VideoOff } from "lucide-react"

import { ErrorState } from "@/components/common/ErrorState"
import { StatCard } from "@/components/common/StatCard"
import { StatCardSkeleton } from "@/components/ui/skeleton-patterns"
import { useAuth } from "@/hooks/useAuth"
import { useDashboardQuery } from "@/hooks/useDashboardQuery"
import { compareWithPrevious } from "@/lib/dashboardRange"
import { formatNumber } from "@/lib/format"
import { recipeApiService } from "@/services/recipeApiService"
import { roleDashboardService } from "@/services/roleDashboardService"
import { ApiRecipeStatus, type BakerTodoKey, type RecipeDashboardScope } from "@/types"

const UNAVAILABLE = "Không tải được số liệu"

interface BakerstaffDashboardSummaryCardsProps {
  scope: RecipeDashboardScope
  range: { from: string; to: string }
  previous: { from: string; to: string }
}

/** BAKER_STAFF stat cards. Every number comes from the BE; a failed source shows "—" on its own card only. */
export function BakerstaffDashboardSummaryCards({ scope, range, previous }: BakerstaffDashboardSummaryCardsProps) {
  const { user } = useAuth()
  const userId = scope === "MINE" ? user?.id : undefined

  // No summary endpoint for recipes: the total of a one-row page is the count.
  const published = useDashboardQuery(["published-recipes", userId ?? "ALL"], () =>
    recipeApiService.search({ userId, recipeStatus: ApiRecipeStatus.Published, page: 0, size: 1 }),
  )
  const engagement = useDashboardQuery(["engagement", scope, range], () =>
    roleDashboardService.engagement(scope, range),
  )
  const before = useDashboardQuery(["engagement", scope, previous], () =>
    roleDashboardService.engagement(scope, previous),
  )
  const todo = useDashboardQuery(["baker-todo", scope], () => roleDashboardService.bakerTodo(scope))
  const countOf = (key: BakerTodoKey) => todo.data?.items.find((item) => item.key === key)?.count ?? 0

  const anyError = published.isError || engagement.isError || todo.isError
  const isRetrying = published.isFetching || engagement.isFetching || todo.isFetching
  const retryAll = () => {
    void published.refetch()
    void engagement.refetch()
    void before.refetch()
    void todo.refetch()
  }

  return (
    <div className="space-y-3">
      {anyError && (
        <ErrorState
          inline
          message="Một số số liệu tổng quan chưa tải được."
          onRetry={retryAll}
          isRetrying={isRetrying}
        />
      )}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {published.isPending ? (
        <StatCardSkeleton />
      ) : (
        <StatCard
          label="Công thức đã xuất bản"
          value={published.data ? formatNumber(published.data.totalElements) : "—"}
          icon={BookOpen}
          description={published.data ? "Hiện tại" : UNAVAILABLE}
        />
      )}
      {engagement.isPending ? (
        <StatCardSkeleton />
      ) : (
        <StatCard
          label="Khách đã xem"
          value={engagement.data ? formatNumber(engagement.data.totals.viewers) : "—"}
          icon={Eye}
          description={engagement.data ? "Mỗi khách chỉ đếm một lần" : UNAVAILABLE}
          trend={compareWithPrevious(engagement.data?.totals.viewers, before.data?.totals.viewers)}
        />
      )}
      {todo.isPending ? (
        <>
          <StatCardSkeleton />
          <StatCardSkeleton />
        </>
      ) : (
        <>
          <StatCard
            label="Bình luận chưa trả lời"
            value={todo.data ? formatNumber(countOf("UNANSWERED_COMMENT")) : "—"}
            icon={MessageCircleQuestion}
            description={todo.data ? "Hiện tại" : UNAVAILABLE}
          />
          <StatCard
            label="Video tạo lỗi"
            value={todo.data ? formatNumber(countOf("VIDEO_FAILED")) : "—"}
            icon={VideoOff}
            description={todo.data ? "Lần tạo gần nhất bị lỗi" : UNAVAILABLE}
          />
        </>
      )}
      </div>
    </div>
  )
}
