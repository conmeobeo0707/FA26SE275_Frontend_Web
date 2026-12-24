import { BookOpen, UserCog, UserPlus, Users } from "lucide-react";

import { ErrorState } from "@/components/common/ErrorState";
import { StatCard } from "@/components/common/StatCard";
import { StatCardSkeleton } from "@/components/ui/skeleton-patterns";
import { formatNumber } from "@/lib/format";
import { useAdminSummaryQuery } from "@/hooks/useAdminSummaryQuery";

const PENDING_DESCRIPTION = "Không tải được dữ liệu";

/**
 * Admin dashboard stat cards. All counting is done by the backend —
 * see `ADMIN_DASHBOARD_SUMMARY_API_SPEC.md`. If the call fails every card
 * shows "—" instead of a number. Shares its query with `StaffRoleCard`.
 */
export function AdminDashboardSummaryCards() {
  const { data: summary, isLoading, isError, refetch, isFetching } = useAdminSummaryQuery();

  if (isLoading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <StatCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (isError) {
    return <ErrorState compact message="Không tải được số liệu tổng quan." onRetry={() => refetch()} isRetrying={isFetching} />;
  }

  const staff = summary?.staffAccounts;
  const description = summary ? undefined : PENDING_DESCRIPTION;

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        label="Khách hàng"
        value={summary ? formatNumber(summary.customers.total) : "—"}
        icon={Users}
        description={description}
      />
      <StatCard
        label="Nhân sự"
        value={staff ? formatNumber(staff.total) : "—"}
        icon={UserCog}
        description={description}
      />
      <StatCard
        label="Công thức"
        value={summary ? formatNumber(summary.recipes.published) : "—"}
        icon={BookOpen}
        description={description}
      />
      <StatCard
        label="Khách mới 7 ngày"
        value={summary ? formatNumber(summary.customers.newLast7Days) : "—"}
        icon={UserPlus}
        description={description}
      />
    </div>
  );
}
