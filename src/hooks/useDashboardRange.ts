import { useMemo } from "react"

import { useUrlState } from "@/hooks/useUrlState"
import { DASHBOARD_RANGES, lastDays, previousRange, type DashboardRange } from "@/lib/dashboardRange"

/** The 7/30/90-day filter of a dashboard, kept in the URL, with the equally long range before it. */
export function useDashboardRange() {
  const [days, setDays] = useUrlState<DashboardRange>("range", "30", DASHBOARD_RANGES)
  const { range, previous } = useMemo(() => {
    const current = lastDays(Number(days))
    return { range: current, previous: previousRange(current.from, current.to) }
  }, [days])
  return { days, setDays, range, previous }
}
