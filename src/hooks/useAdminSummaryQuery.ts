import { useDashboardQuery } from "@/hooks/useDashboardQuery"
import { adminDashboardService } from "@/services/adminDashboardService"

/** `GET /api/v1/admin/dashboard/summary`, shared by the KPI row and the staff-by-role card so it is fetched once. */
export function useAdminSummaryQuery() {
  return useDashboardQuery(["admin-summary"], () => adminDashboardService.summary())
}
