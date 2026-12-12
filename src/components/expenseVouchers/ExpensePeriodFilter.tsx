import { WeekPicker } from "@/components/common/WeekPicker"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import type { ExpensePeriodState, PeriodMode } from "@/hooks/useExpensePeriod"

const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1)
const FIRST_YEAR = 2025

/** Newest last; grows by itself every January. */
const yearsUntilNow = () => Array.from({ length: new Date().getFullYear() - FIRST_YEAR + 1 }, (_, i) => FIRST_YEAR + i)

/** Picks year, month or week, then which one. */
export function ExpensePeriodFilter({ period }: { period: ExpensePeriodState }) {
  const { mode, setMode, month, setMonth, year, setYear, weekValue, setWeekValue } = period

  return (
    <>
      <Select value={mode} onValueChange={(v) => setMode(v as PeriodMode)}>
        <SelectTrigger aria-label="Kiểu lọc thời gian" className="w-full sm:w-32">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="month">Theo tháng</SelectItem>
          <SelectItem value="week">Theo tuần</SelectItem>
          <SelectItem value="year">Theo năm</SelectItem>
        </SelectContent>
      </Select>

      {mode === "month" && (
        <Select value={String(month)} onValueChange={(v) => setMonth(Number(v))}>
          <SelectTrigger aria-label="Tháng" className="w-full sm:w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {MONTHS.map((m) => (
              <SelectItem key={m} value={String(m)}>Tháng {m}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {mode === "week" && (
        <WeekPicker className="sm:w-44" value={weekValue} onChange={setWeekValue} />
      )}

      {mode !== "week" && (
        <Select value={String(year)} onValueChange={(v) => setYear(Number(v))}>
          <SelectTrigger aria-label="Năm" className="w-full sm:w-28">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {yearsUntilNow().map((y) => (
              <SelectItem key={y} value={String(y)}>{y}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </>
  )
}
