import { addDays, format, parseISO } from "date-fns";
import { TZDate } from "react-day-picker";

export const VN_TIME_ZONE = "Asia/Ho_Chi_Minh";

/** A real instant with calendar operations in Vietnam, independent of the browser timezone. */
export function vnNow(): TZDate {
  return new TZDate(Date.now(), VN_TIME_ZONE);
}

/** Product and warehouse APIs return Vietnam wall-clock timestamps and date-only values.
 * Offset-bearing ISO values are also supported and converted to the same timezone.
 */
export function parseVnDate(value: string): TZDate {
  return parseISO(value, { in: (date) => new TZDate(new Date(date), VN_TIME_ZONE) });
}

export function vnDateTimeInput(value: string | Date = vnNow()): string {
  const date = typeof value === "string" ? parseVnDate(value) : new TZDate(value, VN_TIME_ZONE);
  return format(date, "yyyy-MM-dd'T'HH:mm");
}

export function vnToday(daysFromToday = 0): string {
  return format(addDays(vnNow(), daysFromToday), "yyyy-MM-dd");
}

export function formatVnDate(value: string | null | undefined): string {
  return value ? format(parseVnDate(value), "dd/MM/yyyy") : "";
}

export function formatVnDateTime(value: string | null | undefined): string {
  return value ? format(parseVnDate(value), "dd/MM/yyyy HH:mm") : "";
}
