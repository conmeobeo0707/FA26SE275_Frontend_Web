import type { ApiEnvelope, LoyaltyBalance, LoyaltyTransaction, SpringPage } from "@/types";
import api from "./api";

/**
 * ADMIN read-only view of a customer's loyalty points (`/api/v1/admin/customers/{customerId}/loyalty`).
 * `customerId` is the Customer record id (`AdminCustomerResponse.customerId`), not the userId; unknown → 404.
 */
export const adminLoyaltyService = {
  async getBalance(customerId: string): Promise<LoyaltyBalance> {
    const res = await api.get<ApiEnvelope<LoyaltyBalance>>(`/api/v1/admin/customers/${customerId}/loyalty`);
    return res.data.data;
  },

  /** Newest first (BE default sort). */
  async listTransactions(customerId: string, page = 0, size = 10): Promise<SpringPage<LoyaltyTransaction>> {
    const res = await api.get<ApiEnvelope<SpringPage<LoyaltyTransaction>>>(
      `/api/v1/admin/customers/${customerId}/loyalty/transactions`,
      { params: { page, size } },
    );
    return res.data.data;
  },
};
