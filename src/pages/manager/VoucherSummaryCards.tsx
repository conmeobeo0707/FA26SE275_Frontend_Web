import { useQueries } from "@tanstack/react-query";
import { CalendarClock, CheckCircle2, TicketPercent, TicketX } from "lucide-react";

import { StatCard } from "@/components/common/StatCard";
import { StatCardSkeleton } from "@/components/ui/skeleton-patterns";
import { getApiErrorMessage } from "@/lib/apiError";
import { managerVoucherService } from "@/services/managerVoucherService";
import type { VoucherDisplayStatus } from "@/types";

// BE has no voucher summary endpoint yet: each count is the `totalElements` of a size=1 list call.
// TODO: replace with a single GET /manager/vouchers/summary once BE provides it.
const COUNT_STATUSES: Array<VoucherDisplayStatus | undefined> = [
  undefined,
  "RUNNING",
  "UPCOMING",
  "EXPIRED",
  "OUT_OF_STOCK",
];

/** Voucher stat cards (`/manager/vouchers`). Snapshot, no filter. Refreshed via the `["manager-vouchers"]` query prefix. */
export function VoucherSummaryCards() {
  const results = useQueries({
    queries: COUNT_STATUSES.map((status) => ({
      queryKey: ["manager-vouchers", "summary", status ?? "ALL"],
      queryFn: () => managerVoucherService.list({ page: 0, size: 1, status }),
    })),
  });

  const isLoading = results.some((r) => r.isPending);
  const failed = results.find((r) => r.error);
  const [total, running, upcoming, expired, outOfStock] = results.map((r) => r.data?.totalElements ?? 0);

  return (
    <div className="flex flex-col gap-3">
      {failed && <p className="text-sm text-destructive">{getApiErrorMessage(failed.error, "Không tải được thống kê voucher.")}</p>}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => <StatCardSkeleton key={i} />)
        ) : (
          <>
            <StatCard label="Tổng voucher" value={total} icon={TicketPercent} />
            <StatCard label="Đang chạy" value={running} icon={CheckCircle2} />
            <StatCard label="Sắp diễn ra" value={upcoming} icon={CalendarClock} />
            <StatCard label="Hết hạn / Hết lượt" value={expired + outOfStock} icon={TicketX} />
          </>
        )}
      </div>
    </div>
  );
}
