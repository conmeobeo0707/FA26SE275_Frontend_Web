import { useEffect, useState } from "react";

import { CalendarDays, CalendarRange } from "lucide-react";

import { Banner } from "@/components/common/Banner";
import { StatCard } from "@/components/common/StatCard";
import { formatVND } from "@/lib/format";
import { stockOutService } from "@/services/stockOutService";
import type { ApiStockOutNote } from "@/types";

interface WastePeriodSummary { noteCount: number; totalCost: number }

function getPeriodSummaries(notes: ApiStockOutNote[]): { week: WastePeriodSummary; month: WastePeriodSummary } {
  const now = new Date();
  const weekStart = new Date(now);
  weekStart.setHours(0, 0, 0, 0);
  weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7));
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const summaries = {
    week: { noteCount: 0, totalCost: 0 },
    month: { noteCount: 0, totalCost: 0 },
  };

  for (const stockOutNote of notes) {
    // A disposal affects inventory when it is completed, so use updatedAt
    // rather than the note creation date (which may have been PENDING).
    const completedAt = new Date(stockOutNote.updatedAt);
    if (Number.isNaN(completedAt.getTime()) || completedAt > now) continue;
    if (completedAt >= weekStart) {
      summaries.week.noteCount += 1;
      summaries.week.totalCost += stockOutNote.totalCost;
    }
    if (completedAt >= monthStart) {
      summaries.month.noteCount += 1;
      summaries.month.totalCost += stockOutNote.totalCost;
    }
  }
  return summaries;
}

/** Cost of the goods disposed of this week and this month (Manager). `refreshKey` reloads it after an action. */
export function DamagedGoodsSummaryCards({ refreshKey = 0 }: { refreshKey?: number }) {
  const [summaries, setSummaries] = useState(() => getPeriodSummaries([]));
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError(null);
    fetchCompletedDisposals()
      .then((notes) => {
        if (!cancelled) setSummaries(getPeriodSummaries(notes));
      })
      .catch(() => {
        if (!cancelled) setError("Không thể tải báo cáo xuất hủy theo tuần và tháng.");
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  return (
    <>
      {error && <Banner tone="danger">{error}</Banner>}
      <section className="grid gap-4 sm:grid-cols-2" aria-label="Báo cáo tổn thất (giá vốn hàng hủy, tính theo ngày hoàn tất phiếu)">
        {([ ["week", "Tổn thất tuần này", CalendarDays], ["month", "Tổn thất tháng này", CalendarRange] ] as const).map(([period, title, icon]) => (
          <StatCard
            key={period}
            label={title}
            icon={icon}
            value={formatVND(summaries[period].totalCost)}
            description={`Giá vốn của ${summaries[period].noteCount} phiếu xuất hủy đã hoàn tất`}
            isLoading={isLoading}
          />
        ))}
      </section>
    </>
  );
}

async function fetchCompletedDisposals(): Promise<ApiStockOutNote[]> {
  const firstPage = await stockOutService.list({ type: "DISPOSAL", status: "COMPLETED", page: 0, size: 100, sort: "updatedAt,desc" });
  const remainingPages = await Promise.all(
    Array.from({ length: Math.max(0, firstPage.totalPages - 1) }, (_, index) =>
      stockOutService.list({ type: "DISPOSAL", status: "COMPLETED", page: index + 1, size: 100, sort: "updatedAt,desc" }),
    ),
  );
  return [firstPage, ...remainingPages].flatMap((result) => result.content);
}
