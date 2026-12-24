import { queryOptions } from "@tanstack/react-query";
import { inventoryService } from "@/services/inventoryService";

/** Prefix of every lot query below: invalidate it after a lot changes. */
export const INVENTORY_LOTS_KEY = ["inventory"] as const;

/** Window of the "sắp hết hạn" warning, in days. */
export const EXPIRING_WITHIN_DAYS = 30;

export const expiredLotsQuery = queryOptions({
  queryKey: [...INVENTORY_LOTS_KEY, "expired-lots"],
  queryFn: inventoryService.expiredLots,
});

export const expiringLotsQuery = queryOptions({
  queryKey: [...INVENTORY_LOTS_KEY, "expiring-lots", EXPIRING_WITHIN_DAYS],
  queryFn: () => inventoryService.expiringLots(EXPIRING_WITHIN_DAYS),
});

export const LOT_EXPIRY_FILTERS = ["ALL", "EXPIRED", "EXPIRING"] as const;
export type LotExpiryFilter = (typeof LOT_EXPIRY_FILTERS)[number];

/**
 * URL query keys of the lots page filters. Prefixed with `lot` because on the manager
 * "Kho hàng" page the lots tab shares the URL with the overview tab (`q`, `product`, `page`).
 * Links may set them, e.g. `?expiry=EXPIRING`.
 */
export const LOT_URL_KEYS = {
  product: "lotProduct",
  keyword: "lotQ",
  expiry: "expiry",
  page: "lotPage",
} as const;
