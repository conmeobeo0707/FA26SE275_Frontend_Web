import { Plus } from "lucide-react"
import { Link } from "react-router-dom"

import { ContentGapCard } from "@/components/dashboard/baker/ContentGapCard"
import { BookmarksChartCard, ViewsChartCard } from "@/components/dashboard/baker/EngagementCharts"
import { LowRatedCard, RatingSummaryCard } from "@/components/dashboard/baker/RatingSummaryCard"
import { RecipePerformanceCard } from "@/components/dashboard/baker/RecipePerformanceCard"
import { TodoCard } from "@/components/dashboard/baker/TodoCard"
import { RangeFilter } from "@/components/dashboard/RangeFilter"
import { SegmentedFilter } from "@/components/dashboard/SegmentedFilter"
import { Button } from "@/components/ui/button"
import { ROUTES } from "@/config/routes"
import { useDashboardRange } from "@/hooks/useDashboardRange"
import { useUrlState } from "@/hooks/useUrlState"
import type { RecipeDashboardScope } from "@/types"
import { BakerstaffDashboardSummaryCards } from "./BakerstaffDashboardSummaryCards"

const SCOPES: { value: RecipeDashboardScope; label: string }[] = [
  { value: "MINE", label: "Của tôi" },
  { value: "ALL", label: "Tất cả" },
]
const SCOPE_VALUES = SCOPES.map((scope) => scope.value)

/**
 * BAKER_STAFF dashboard. The range filter sits on "Tổng quan" and drives the KPIs, both charts and the performance
 * table; cards with a "Hiện tại" badge ignore it. Below the KPI row is a 12-column bento grid alternating wide and
 * narrow cards. One column below `lg`.
 */
export function BakerstaffDashboard() {
  const [scope, setScope] = useUrlState<RecipeDashboardScope>("scope", "MINE", SCOPE_VALUES)
  const { days, setDays, range, previous } = useDashboardRange()

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedFilter label="Phạm vi công thức" options={SCOPES} value={scope} onChange={setScope} />
        <Button asChild>
          <Link to={ROUTES.BAKERSTAFF.recipeCreate}>
            <Plus className="size-4" aria-hidden="true" /> Tạo công thức
          </Link>
        </Button>
      </div>

      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-medium text-muted-foreground">Tổng quan</h2>
          <RangeFilter value={days} onChange={setDays} />
        </div>
        <BakerstaffDashboardSummaryCards scope={scope} range={range} previous={previous} />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium text-muted-foreground">Chi tiết</h2>
        <div className="grid gap-4 lg:grid-cols-12">
          <ViewsChartCard scope={scope} range={range} className="lg:col-span-8" />
          <TodoCard scope={scope} className="lg:col-span-4" />

          <RatingSummaryCard scope={scope} className="lg:col-span-4" />
          <BookmarksChartCard scope={scope} range={range} className="lg:col-span-8" />

          <RecipePerformanceCard scope={scope} range={range} className="lg:col-span-8" />
          <LowRatedCard scope={scope} className="lg:col-span-4" />

          <ContentGapCard className="lg:col-span-12" />
        </div>
      </section>
    </div>
  )
}
