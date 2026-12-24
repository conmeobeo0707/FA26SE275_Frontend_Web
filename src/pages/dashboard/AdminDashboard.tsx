import { AiResultsCard, AiUsageCard } from "@/components/dashboard/admin/AiCards";
import { CustomerActivityCard, FunnelCard } from "@/components/dashboard/admin/CustomerCards";
import { RecommendationCard } from "@/components/dashboard/admin/RecommendationCards";
import { StaffRoleCard } from "@/components/dashboard/admin/StaffRoleCard";
import { RangeFilter } from "@/components/dashboard/RangeFilter";
import { useDashboardRange } from "@/hooks/useDashboardRange";
import { AdminDashboardSummaryCards } from "./AdminDashboardSummaryCards";

/**
 * Admin dashboard. KPI row and the staff-by-role card come from `GET /api/v1/admin/dashboard/summary` (snapshot);
 * every other card follows the 7/30/90-day filter.
 *
 * Below the KPI row is a 12-column bento grid that alternates wide and narrow cards (8/4, 4/8, 8/4) so the rows
 * do not look like one even stack. Cards in a row stretch to the same height.
 */
export function AdminDashboard() {
  const { days, setDays, range } = useDashboardRange();

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium text-muted-foreground">Tổng quan</h2>
        <AdminDashboardSummaryCards />
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-medium text-muted-foreground">Chi tiết</h2>
          <RangeFilter value={days} onChange={setDays} />
        </div>
        <div className="grid gap-4 lg:grid-cols-12">
          <CustomerActivityCard range={range} className="lg:col-span-8" />
          <StaffRoleCard className="lg:col-span-4" />

          <FunnelCard range={range} className="lg:col-span-4" />
          <AiUsageCard range={range} className="lg:col-span-8" />

          <RecommendationCard range={range} className="lg:col-span-8" />
          <AiResultsCard range={range} className="lg:col-span-4" />
        </div>
      </section>
    </div>
  );
}
