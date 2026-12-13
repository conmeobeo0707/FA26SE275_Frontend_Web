import { differenceInCalendarDays, eachDayOfInterval, format, parseISO, subDays, subMonths } from "date-fns"

import type { DashboardStat, RevenuePoint } from "@/types"

const DAY = "yyyy-MM-dd"

export const DASHBOARD_RANGES = ["7", "30", "90"] as const
export type DashboardRange = (typeof DASHBOARD_RANGES)[number]

/** The last `days` days up to today, both ends included. */
export function lastDays(days: number): { from: string; to: string } {
  const today = new Date()
  return { from: format(subDays(today, days - 1), DAY), to: format(today, DAY) }
}

/** The last `count` months up to this one, as yyyy-MM. */
export function lastMonths(count: number): { from: string; to: string } {
  const today = new Date()
  return { from: format(subMonths(today, count - 1), "yyyy-MM"), to: format(today, "yyyy-MM") }
}

/** The equally long range right before `from`. */
export function previousRange(from: string, to: string): { from: string; to: string } {
  const days = differenceInCalendarDays(parseISO(to), parseISO(from)) + 1
  return { from: format(subDays(parseISO(from), days), DAY), to: format(subDays(parseISO(from), 1), DAY) }
}

const round1 = (n: number) => Math.round(n * 10) / 10
const signed = (n: number) => `${n > 0 ? "+" : ""}${n.toLocaleString("vi-VN")}`

/** Trend line of a stat card. `unit`: "percent" compares counts and money, "points" compares two percentages. */
export function compareWithPrevious(
  current: number | null | undefined,
  previous: number | null | undefined,
  { unit = "percent", upIsGood = true }: { unit?: "percent" | "points"; upIsGood?: boolean } = {},
): DashboardStat["trend"] {
  if (current == null || previous == null) return undefined
  if (unit === "percent" && previous === 0) return undefined
  const change = round1(unit === "percent" ? ((current - previous) / previous) * 100 : current - previous)
  const suffix = unit === "percent" ? "%" : " điểm %"
  return {
    value: `${signed(change)}${suffix} so với kỳ trước`,
    // StatCard only uses the direction for the color: "up" is the good one.
    direction: change === 0 ? "neutral" : change > 0 === upIsGood ? "up" : "down",
  }
}

/** "24,5%", or "—" when the BE had too little data to compute the rate. The value is already a percentage. */
export const formatRate = (rate: number | null) =>
  rate === null ? "—" : `${rate.toLocaleString("vi-VN", { maximumFractionDigits: 1 })}%`

/** Short money for chart axes: "850k", "12,5 tr", "1,2 tỷ". */
export function formatCompactVND(n: number): string {
  const short = (value: number, unit: string) =>
    `${value.toLocaleString("vi-VN", { maximumFractionDigits: 1 })}${unit}`
  const abs = Math.abs(n)
  if (abs >= 1e9) return short(n / 1e9, " tỷ")
  if (abs >= 1e6) return short(n / 1e6, " tr")
  if (abs >= 1e3) return short(n / 1e3, "k")
  return short(n, "")
}

/** "2026-12" → "12/2026". */
export const formatMonth = (month: string) => `${month.slice(5)}/${month.slice(0, 4)}`

/** Only for `/staff/orders/revenue` with type=DAY, which skips days without orders. The dashboard APIs never do. */
export function fillRevenueDays(points: RevenuePoint[], from: string, to: string): RevenuePoint[] {
  const byDay = new Map(points.map((point) => [point.period, point]))
  return eachDayOfInterval({ start: parseISO(from), end: parseISO(to) }).map((day) => {
    const period = format(day, DAY)
    return byDay.get(period) ?? { period, revenue: 0, orderCount: 0 }
  })
}
