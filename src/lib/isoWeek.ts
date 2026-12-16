import { getISOWeek, getISOWeekYear, setISOWeek, setISOWeekYear, startOfISOWeek } from "date-fns"

/** `"yyyy-Www"` (the same shape a native `<input type="week">` produces) for the ISO week containing `date`. */
export function toIsoWeekValue(date: Date): string {
  return `${getISOWeekYear(date)}-W${String(getISOWeek(date)).padStart(2, "0")}`
}

/** Monday (local midnight) of the week encoded by a `"yyyy-Www"` value, or `undefined` if malformed. */
export function parseIsoWeekValue(value: string): Date | undefined {
  const match = /^(\d{4})-W(\d{2})$/.exec(value)
  if (!match) return undefined
  const base = setISOWeek(setISOWeekYear(new Date(), Number(match[1])), Number(match[2]))
  return startOfISOWeek(base)
}
