import { format, formatDistanceToNow, parseISO } from "date-fns";
import { vi } from "date-fns/locale";

export const formatVND = (n: number) => n.toLocaleString("vi-VN") + " ₫";

/** Plain number with vi-VN grouping, up to 2 decimals — for quantities and counts, e.g. "1.234,5". */
export const formatNumber = (n: number) => n.toLocaleString("vi-VN", { maximumFractionDigits: 2 });

/**
 * `parseISO` resolves a zoneless string (BE's `LocalDateTime`, e.g. `"2026-10-07T23:41:57"`)
 * as local wall-clock time, and an offset/`Z` string (a real `Instant`) as UTC converted to
 * local — so both of our two BE date shapes parse correctly through the same call.
 */
const parseServerDate = (s: string) => parseISO(s);

/** dd/MM/yyyy — for a `LocalDate`/`LocalDateTime` field; never locale-dependent. */
export function formatDate(s: string): string {
  return format(parseServerDate(s), "dd/MM/yyyy");
}

/** dd/MM/yyyy HH:mm — for a `LocalDateTime` field (server wall-clock, no timezone). */
export function formatDateTime(s: string): string {
  return format(parseServerDate(s), "dd/MM/yyyy HH:mm");
}

/**
 * dd/MM/yyyy HH:mm — for a real `Instant` field (carries a timezone/offset). Same output as
 * `formatDateTime`; kept as its own name so a call site documents which BE field shape it expects.
 */
export const formatInstant = formatDateTime;

/** "5 phút trước" — relative time for UX contexts like notification feeds. */
export function formatRelativeTime(s: string): string {
  return formatDistanceToNow(parseServerDate(s), { addSuffix: true, locale: vi });
}
