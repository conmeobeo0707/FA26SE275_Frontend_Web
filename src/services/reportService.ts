import { mockAdminDashboard } from "@/mockdata/dashboard";

/**
 * Mock report service (recipe/comment/store reports). Replace with real
 * API calls once the backend is available.
 */
export const reportService = {
  async list() {
    return Promise.resolve(mockAdminDashboard.recentReports);
  },
};
