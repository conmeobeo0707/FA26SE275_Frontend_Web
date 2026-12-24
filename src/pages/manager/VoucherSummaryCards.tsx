import { CalendarClock, CheckCircle2, TicketPercent, TicketX } from "lucide-react";

import { StatCard } from "@/components/common/StatCard";
import { StatCardSkeleton } from "@/components/ui/skeleton-patterns";
import { useVoucherStatusCounts } from "@/hooks/useVoucherStatusCounts";
import { getApiErrorMessage } from "@/lib/apiError";

/** Voucher stat cards (`/manager/vouchers`). Snapshot, no filter. Refreshed via the `["manager-vouchers"]` query prefix. */
export function VoucherSummaryCards() {
  const { counts, isLoading, error } = useVoucherStatusCounts();

  return (
    <div className="flex flex-col gap-3">
      {error && <p className="text-sm text-destructive">{getApiErrorMessage(error, "Không tải được thống kê voucher.")}</p>}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => <StatCardSkeleton key={i} />)
        ) : (
          <>
            <StatCard label="Tổng voucher" value={counts.ALL ?? 0} icon={TicketPercent} />
            <StatCard label="Đang chạy" value={counts.RUNNING ?? 0} icon={CheckCircle2} />
            <StatCard label="Sắp diễn ra" value={counts.UPCOMING ?? 0} icon={CalendarClock} />
            <StatCard
              label="Hết hạn / Hết lượt"
              value={(counts.EXPIRED ?? 0) + (counts.OUT_OF_STOCK ?? 0)}
              icon={TicketX}
            />
          </>
        )}
      </div>
    </div>
  );
}
