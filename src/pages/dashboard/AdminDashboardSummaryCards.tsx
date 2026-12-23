import { useEffect, useState } from "react";
import { BookOpen, UserCog, UserPlus, Users } from "lucide-react";

import { StatCard } from "@/components/common/StatCard";
import { StatCardSkeleton } from "@/components/ui/skeleton-patterns";
import { formatNumber } from "@/lib/format";
import { adminDashboardService } from "@/services/adminDashboardService";
import type { AdminDashboardSummary } from "@/types";

const PENDING_DESCRIPTION = "Chờ dữ liệu từ hệ thống";

/**
 * Admin dashboard stat cards. All counting is done by the backend —
 * see `ADMIN_DASHBOARD_SUMMARY_API_SPEC.md`. Until BE ships the endpoint the
 * call fails and every card shows "—" instead of a number.
 */
export function AdminDashboardSummaryCards() {
  const [summary, setSummary] = useState<AdminDashboardSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    adminDashboardService
      .summary()
      .then((data) => {
        if (!cancelled) setSummary(data);
      })
      .catch(() => {
        if (!cancelled) setSummary(null);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (isLoading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <StatCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  const staff = summary?.staffAccounts;

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        label="Tổng người dùng"
        value={summary ? formatNumber(summary.customers.total) : "—"}
        icon={Users}
        description={summary ? "Tài khoản khách hàng" : PENDING_DESCRIPTION}
      />
      <StatCard
        label="Tổng nhân viên"
        value={staff ? formatNumber(staff.total) : "—"}
        icon={UserCog}
        description={
          staff
            ? `${formatNumber(staff.byRole.MANAGER)} quản lý · ${formatNumber(staff.byRole.STAFF)} nhân viên · ${formatNumber(staff.byRole.BAKER_STAFF)} làm bánh`
            : PENDING_DESCRIPTION
        }
      />
      <StatCard
        label="Tổng công thức"
        value={summary ? formatNumber(summary.recipes.published) : "—"}
        icon={BookOpen}
        description={summary ? "Đã publish" : PENDING_DESCRIPTION}
      />
      <StatCard
        label="Khách mới 7 ngày"
        value={summary ? formatNumber(summary.customers.newLast7Days) : "—"}
        icon={UserPlus}
        description={summary ? "Đăng ký trong 7 ngày qua" : PENDING_DESCRIPTION}
      />
    </div>
  );
}
