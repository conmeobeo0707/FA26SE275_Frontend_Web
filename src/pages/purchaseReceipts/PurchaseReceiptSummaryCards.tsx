import { useEffect, useState } from "react";
import { ClipboardList, Clock, Wallet, XCircle } from "lucide-react";

import { StatCard } from "@/components/common/StatCard";
import { StatCardSkeleton } from "@/components/ui/skeleton-patterns";
import { getApiErrorMessage } from "@/lib/apiError";
import { formatVND } from "@/lib/format";
import { stockInService, type StockInStatusSummary } from "@/services/stockInService";

/** Receipt (stock-in) note status summary cards for the staff purchase receipt page. Snapshot, no time filter. */
interface PurchaseReceiptSummaryCardsProps {
  /** Bump after an action that changes the numbers, so the snapshot is reloaded. */
  refreshKey?: number;
}

export function PurchaseReceiptSummaryCards({ refreshKey = 0 }: PurchaseReceiptSummaryCardsProps) {
  const [summary, setSummary] = useState<StockInStatusSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    stockInService
      .summary()
      .then((data) => {
        if (!cancelled) setSummary(data);
      })
      .catch((e) => {
        if (!cancelled) setError(getApiErrorMessage(e, "Không tải được thống kê phiếu nhập."));
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  return (
    <div className="flex flex-col gap-3">
      {error && <p className="text-sm text-destructive">{error}</p>}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {isLoading || !summary ? (
          Array.from({ length: 4 }).map((_, i) => <StatCardSkeleton key={i} />)
        ) : (
          <>
            <StatCard label="Tổng phiếu nhập" value={summary.totalNotes} icon={ClipboardList} />
            <StatCard label="Chờ xử lý" value={summary.pending} icon={Clock} />
            <StatCard label="Tổng dư nợ" value={formatVND(summary.totalDebt)} icon={Wallet} />
            <StatCard label="Đã hủy" value={summary.cancelled} icon={XCircle} />
          </>
        )}
      </div>
    </div>
  );
}
