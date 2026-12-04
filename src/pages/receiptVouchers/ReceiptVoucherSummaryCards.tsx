import { useEffect, useState } from "react";
import { Calculator, Receipt, User, Wallet } from "lucide-react";

import { StatCard } from "@/components/common/StatCard";
import { StatCardSkeleton } from "@/components/ui/skeleton-patterns";
import { getApiErrorMessage } from "@/lib/apiError";
import { formatVND } from "@/lib/format";
import { receiptVoucherService } from "@/services/receiptVoucherService";
import type { ReceiptVoucherSummary } from "@/types";

/** Receipt voucher stat cards (`/manager|staff/receipt-vouchers`). Snapshot, no time filter — see `RECEIPT_VOUCHER_SUMMARY_API_SPEC.md`. */
interface ReceiptVoucherSummaryCardsProps {
  /** Bump after an action that changes the numbers, so the snapshot is reloaded. */
  refreshKey?: number;
}

export function ReceiptVoucherSummaryCards({ refreshKey = 0 }: ReceiptVoucherSummaryCardsProps) {
  const [summary, setSummary] = useState<ReceiptVoucherSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    receiptVoucherService
      .summary()
      .then((data) => {
        if (!cancelled) setSummary(data);
      })
      .catch((e) => {
        if (!cancelled) setError(getApiErrorMessage(e, "Không tải được thống kê phiếu thu."));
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
            <StatCard label="Tổng phiếu thu" value={summary.totalVouchers} icon={Receipt} />
            <StatCard label="Tổng tiền thu" value={formatVND(summary.totalAmount)} icon={Wallet} />
            <StatCard label="TB/phiếu" value={formatVND(summary.averagePerVoucher)} icon={Calculator} />
            <StatCard label="Phiếu của tôi" value={summary.myVoucherCount} icon={User} />
          </>
        )}
      </div>
    </div>
  );
}
