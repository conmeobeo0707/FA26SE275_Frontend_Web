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

/** A date field as BE may send it: rows inserted outside the app can have `null` timestamps. */
type ServerDate = string | null | undefined;

/** dd/MM/yyyy — for a `LocalDate`/`LocalDateTime` field; never locale-dependent. */
export function formatDate(s: ServerDate): string {
  return s ? format(parseServerDate(s), "dd/MM/yyyy") : "";
}

/** dd/MM/yyyy HH:mm — for a `LocalDateTime` field (server wall-clock, no timezone). */
export function formatDateTime(s: ServerDate): string {
  return s ? format(parseServerDate(s), "dd/MM/yyyy HH:mm") : "";
}

/**
 * dd/MM/yyyy HH:mm — for a real `Instant` field (carries a timezone/offset). Same output as
 * `formatDateTime`; kept as its own name so a call site documents which BE field shape it expects.
 */
export const formatInstant = formatDateTime;

/** "5 phút trước" — relative time for UX contexts like notification feeds. */
export function formatRelativeTime(s: ServerDate): string {
  return s ? formatDistanceToNow(parseServerDate(s), { addSuffix: true, locale: vi }) : "";
}

/**
 * For a zoneless `LocalDateTime` the BE fills with UTC wall-clock (`LocalDateTime.now(ZoneOffset.UTC)`,
 * e.g. `User.createdAt`): treat it as UTC instead of local time. Strings that already carry
 * `Z`/an offset are left as-is.
 */
const parseUtcLocalDateTime = (s: string) => parseISO(/(Z|[+-]\d{2}:?\d{2})$/.test(s) ? s : `${s}Z`);

/** dd/MM/yyyy HH:mm in local (VN) time for a UTC wall-clock `LocalDateTime` (see `parseUtcLocalDateTime`). */
export function formatDateTimeUtc(s: ServerDate): string {
  return s ? format(parseUtcLocalDateTime(s), "dd/MM/yyyy HH:mm") : "";
}

/** Relative time for a UTC wall-clock `LocalDateTime` (see `parseUtcLocalDateTime`). */
export function formatRelativeTimeUtc(s: ServerDate): string {
  return s ? formatDistanceToNow(parseUtcLocalDateTime(s), { addSuffix: true, locale: vi }) : "";
}

/** Lower-case without Vietnamese diacritics, for client-side search: "Đậu phộng" → "dau phong". */
export function normalizeForSearch(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");
}

/** Initials for an avatar fallback, e.g. "Nguyễn Văn A" → "NA". */
export function initialsOf(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return "?"
  const first = parts[0][0] ?? ""
  const last = parts.length > 1 ? parts[parts.length - 1][0] ?? "" : ""
  return (first + last).toUpperCase()
}
