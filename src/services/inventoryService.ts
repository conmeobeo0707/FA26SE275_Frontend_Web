import type { ApiEnvelope, ApiStockLot } from "@/types";
import api from "./api";

// Note: backend route has no `/v1` segment (`/api/warehouse/inventory`), like the product module.
export const inventoryService = {
  async lots(productId: string): Promise<ApiStockLot[]> {
    const res = await api.get<ApiEnvelope<ApiStockLot[]>>("/api/warehouse/inventory/lots", {
      params: { productId },
    });
    return res.data.data;
  },

  async expiringLots(withinDays?: number): Promise<ApiStockLot[]> {
    const res = await api.get<ApiEnvelope<ApiStockLot[]>>("/api/warehouse/inventory/expiring-lots", {
      params: { withinDays },
    });
    return res.data.data;
  },

  async expiredLots(): Promise<ApiStockLot[]> {
    const res = await api.get<ApiEnvelope<ApiStockLot[]>>("/api/warehouse/inventory/expired-lots");
    return res.data.data;
  },
};
