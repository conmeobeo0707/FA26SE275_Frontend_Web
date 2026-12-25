import { useQueries } from "@tanstack/react-query";

import { managerVoucherService } from "@/services/managerVoucherService";
import type { VoucherDisplayStatus } from "@/types";

export type VoucherCountKey = VoucherDisplayStatus | "ALL";

const COUNT_KEYS: VoucherCountKey[] = ["ALL", "RUNNING", "UPCOMING", "OUT_OF_STOCK", "EXPIRED", "DISABLED"];

/**
 * Number of vouchers in each display status, for the stat cards and the status tabs.
 * BE has no voucher summary endpoint yet: each count is the `totalElements` of a size=1 list call.
 * TODO: replace with a single GET /manager/vouchers/summary once BE provides it.
 * Shares the `["manager-vouchers"]` key prefix, so reloading the list reloads the counts.
 */
export function useVoucherStatusCounts() {
  const results = useQueries({
    queries: COUNT_KEYS.map((key) => ({
      queryKey: ["manager-vouchers", "summary", key],
      queryFn: () =>
        managerVoucherService.list({ page: 0, size: 1, status: key === "ALL" ? undefined : key }),
    })),
  });

  const counts = Object.fromEntries(
    COUNT_KEYS.map((key, i) => [key, results[i].data?.totalElements]),
  ) as Record<VoucherCountKey, number | undefined>;

  return {
    counts,
    isLoading: results.some((r) => r.isPending),
    error: results.find((r) => r.error)?.error ?? null,
  };
}
