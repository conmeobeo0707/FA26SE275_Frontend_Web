import { Plus } from "lucide-react"
import { Link } from "react-router-dom"

import { ContentGapCard } from "@/components/dashboard/baker/ContentGapCard"
import { EngagementCharts } from "@/components/dashboard/baker/EngagementCharts"
import { RatingSummaryCard } from "@/components/dashboard/baker/RatingSummaryCard"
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

export function BakerstaffDashboard() {
  const [scope, setScope] = useUrlState<RecipeDashboardScope>("scope", "MINE", SCOPE_VALUES)
  const { days, setDays, range, previous } = useDashboardRange()

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <SegmentedFilter label="Phạm vi công thức" options={SCOPES} value={scope} onChange={setScope} />
          <RangeFilter value={days} onChange={setDays} />
        </div>
        <Button asChild>
          <Link to={ROUTES.BAKERSTAFF.recipeCreate}>
            <Plus className="size-4" aria-hidden="true" /> Tạo công thức
          </Link>
        </Button>
      </div>
      <BakerstaffDashboardSummaryCards scope={scope} range={range} previous={previous} />
      <TodoCard scope={scope} />
      <EngagementCharts scope={scope} range={range} />
      <RecipePerformanceCard scope={scope} range={range} />
      <div className="grid items-start gap-4 xl:grid-cols-2">
        <RatingSummaryCard scope={scope} />
        <ContentGapCard />
      </div>
    </div>
  )
}
