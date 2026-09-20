import { mockStoreDashboard } from "@/mockdata/dashboard";

/**
 * Mock campaign service (store advertising campaigns). Replace with real
 * API calls once the backend is available.
 */
export const campaignService = {
  async list() {
    return Promise.resolve(mockStoreDashboard.campaignPerformance);
  },
};
