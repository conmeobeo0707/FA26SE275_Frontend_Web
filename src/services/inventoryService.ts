import type { ApiEnvelope, ApiStockLot, SpringPage } from "@/types";
import api from "./api";

// Note: backend route has no `/v1` segment (`/api/warehouse/inventory`), like the product module.
export const inventoryService = {
  async searchLots(params: { productId?: string; keyword?: string; expiry?: string; page: number; size: number }): Promise<SpringPage<ApiStockLot>> {
    const res = await api.get<ApiEnvelope<SpringPage<ApiStockLot>>>("/api/warehouse/inventory/lots/search", { params });
    return res.data.data;
  },
  async lots(productId: string, includeHistorical = false): Promise<ApiStockLot[]> {
    const res = await api.get<ApiEnvelope<ApiStockLot[]>>("/api/warehouse/inventory/lots", {
      params: { productId, includeHistorical },
    });
    return includeHistorical ? res.data.data : res.data.data.filter(
      (lot) => lot.currentQuantity > 0 && (lot.status === "STORAGE" || lot.status === "EXPIRED"),
    );
  },

  /** Sorted by expiryDate, then createdAt, then lotId. `limit` is 1–100; without it every lot is returned. */
  async expiringLots(withinDays?: number, limit?: number): Promise<ApiStockLot[]> {
    const res = await api.get<ApiEnvelope<ApiStockLot[]>>("/api/warehouse/inventory/expiring-lots", {
      params: { withinDays, limit },
    });
    return res.data.data;
  },

  async expiredLots(): Promise<ApiStockLot[]> {
    const res = await api.get<ApiEnvelope<ApiStockLot[]>>("/api/warehouse/inventory/expired-lots");
    return res.data.data;
  },
};
