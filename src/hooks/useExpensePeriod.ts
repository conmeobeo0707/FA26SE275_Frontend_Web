import { useUrlNumberState, useUrlState } from "@/hooks/useUrlState"
import { parseIsoWeekValue, toIsoWeekValue } from "@/lib/isoWeek"

export type PeriodMode = "year" | "month" | "week"
const PERIOD_MODES: PeriodMode[] = ["year", "month", "week"]

export type ExpensePeriodState = ReturnType<typeof useExpensePeriod>

/** The year / month / week filter. Kept in the URL, so it survives reload/Back and can be shared. */
export function useExpensePeriod() {
  const [mode, setMode] = useUrlState<PeriodMode>("period", "year", PERIOD_MODES)
  const [month, setMonth] = useUrlNumberState("month", new Date().getMonth() + 1)
  const [year, setYear] = useUrlNumberState("year", new Date().getFullYear())
  const [weekValue, setWeekValue] = useUrlState("week", toIsoWeekValue(new Date()))

  /** `to` is exclusive. */
  function range(): { from: Date; to: Date; label: string } {
    if (mode === "year") {
      return { from: new Date(year, 0, 1), to: new Date(year + 1, 0, 1), label: `năm ${year}` }
    }
    if (mode === "week") {
      const from = parseIsoWeekValue(weekValue) ?? new Date()
      const to = new Date(from)
      to.setDate(to.getDate() + 7)
      const [wy, ww] = weekValue.split("-W")
      return { from, to, label: `tuần ${ww}/${wy}` }
    }
    return { from: new Date(year, month - 1, 1), to: new Date(year, month, 1), label: `T${month}` }
  }

  return { mode, setMode, month, setMonth, year, setYear, weekValue, setWeekValue, range }
}
