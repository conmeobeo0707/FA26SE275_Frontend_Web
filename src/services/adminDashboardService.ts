import type { AdminDashboardSummary, ApiEnvelope } from "@/types";
import api from "./api";

export const adminDashboardService = {
  /** ADMIN only. Snapshot counts straight from the DB (no cache). See ADMIN_DASHBOARD_SUMMARY_API_SPEC.md. */
  async summary(): Promise<AdminDashboardSummary> {
    const res = await api.get<ApiEnvelope<AdminDashboardSummary>>("/api/v1/admin/dashboard/summary");
    return res.data.data;
  },
};
