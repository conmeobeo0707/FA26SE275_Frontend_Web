import { useEffect, useState } from "react";
import { Calculator, Receipt, Wallet, XCircle } from "lucide-react";

import { StatCard } from "@/components/common/StatCard";
import { StatCardSkeleton } from "@/components/ui/skeleton-patterns";
import { getApiErrorMessage } from "@/lib/apiError";
import { formatVND } from "@/lib/format";
import { expenseVoucherService } from "@/services/expenseVoucherService";
import type { ExpenseVoucherSummary } from "@/types";

interface ExpenseVoucherSummaryCardsProps {
  /** Inclusive, `yyyy-MM-dd`. */
  from: string;
  /** Exclusive, `yyyy-MM-dd`. */
  to: string;
  /** Period label shown on the "Tổng chi" card, e.g. "năm 2026". */
  periodLabel: string;
  /** Bump after creating / editing / cancelling a voucher, so the totals are reloaded. */
  refreshKey?: number;
}

/**
 * Expense voucher stat cards for the selected period (`/manager/expense-vouchers`).
 * All counting/summing is done by the backend — see `EXPENSE_VOUCHER_SUMMARY_API_SPEC.md`.
 */
export function ExpenseVoucherSummaryCards({ from, to, periodLabel, refreshKey = 0 }: ExpenseVoucherSummaryCardsProps) {
  const [summary, setSummary] = useState<ExpenseVoucherSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError(null);
    expenseVoucherService
      .summary(from, to)
      .then((data) => {
        if (!cancelled) setSummary(data);
      })
      .catch((e) => {
        if (!cancelled) setError(getApiErrorMessage(e, "Không tải được thống kê phiếu chi."));
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [from, to, refreshKey]);

  return (
    <div className="flex flex-col gap-3">
      {error && <p className="text-sm text-destructive">{error}</p>}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {isLoading || !summary ? (
          Array.from({ length: 4 }).map((_, i) => <StatCardSkeleton key={i} />)
        ) : (
          <>
            <StatCard label="Số phiếu chi" value={summary.voucherCount} icon={Receipt} />
            <StatCard label={`Tổng chi ${periodLabel}`} value={formatVND(summary.totalAmount)} icon={Wallet} />
            <StatCard label="TB/phiếu" value={formatVND(summary.averagePerVoucher)} icon={Calculator} />
            <StatCard label="Đã hủy" value={summary.cancelledCount} icon={XCircle} />
          </>
        )}
      </div>
    </div>
  );
}
