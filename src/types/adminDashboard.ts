/** `GET /api/v1/admin/dashboard/summary` (ADMIN only). Snapshot counts, all computed by BE. See ADMIN_DASHBOARD_SUMMARY_API_SPEC.md. */
export interface AdminDashboardSummary {
  customers: {
    /** All Customer accounts, any status. */
    total: number;
    /** Customers whose account `createdAt` falls in the last 7 days. */
    newLast7Days: number;
  };
  staffAccounts: {
    /** MANAGER + STAFF + BAKER_STAFF accounts, any status (ADMIN excluded). */
    total: number;
    byRole: { MANAGER: number; STAFF: number; BAKER_STAFF: number };
  };
  recipes: {
    /** Recipes with status PUBLISHED. */
    published: number;
  };
}
