import { STATUS_TONE_CLASS } from "@/lib/statusStyles";
import type { ApiStockLot } from "@/types";

/**
 * The lots page only ever gets lots that still hold stock in STORAGE or EXPIRED (the BE filters
 * the rest out), so these two are the only states shown.
 */
export type LotViewStatus = "STORAGE" | "EXPIRED";

export const LOT_STATUS_LABEL: Record<LotViewStatus, string> = {
  STORAGE: "Đang lưu kho",
  EXPIRED: "Đã hết hạn",
};

export const LOT_STATUS_CLASS: Record<LotViewStatus, string> = {
  STORAGE: STATUS_TONE_CLASS.success,
  EXPIRED: STATUS_TONE_CLASS.danger,
};

/** Whole days from today to the lot's expiry date: negative once past it, null without one. */
export function daysUntilExpiry(lot: Pick<ApiStockLot, "expiryDate">): number | null {
  if (!lot.expiryDate) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const expiry = new Date(`${lot.expiryDate}T00:00:00`);
  return Math.round((expiry.getTime() - today.getTime()) / 86_400_000);
}

/** A STORAGE lot whose date has passed but which the BE job has not flagged yet still shows as expired. */
export function lotViewStatus(lot: ApiStockLot): LotViewStatus {
  if (lot.status === "EXPIRED") return "EXPIRED";
  const days = daysUntilExpiry(lot);
  return days !== null && days < 0 ? "EXPIRED" : "STORAGE";
}
