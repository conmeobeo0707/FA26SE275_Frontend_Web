import type { ApiEnvelope, ApiProduct, ApiStockLot } from "@/types";
import api from "./api";

// Note: backend route has no `/v1` segment (`/api/warehouse/inventory`), like the product module.
export const inventoryService = {
  async lots(productId: string): Promise<ApiStockLot[]> {
    const res = await api.get<ApiEnvelope<ApiStockLot[]>>("/api/warehouse/inventory/lots", {
      params: { productId },
    });
    return res.data.data;
  },

  async lowStock(): Promise<ApiProduct[]> {
    const res = await api.get<ApiEnvelope<ApiProduct[]>>("/api/warehouse/inventory/low-stock");
    return res.data.data;
  },

  async expiringLots(withinDays?: number): Promise<ApiStockLot[]> {
    const res = await api.get<ApiEnvelope<ApiStockLot[]>>("/api/warehouse/inventory/expiring-lots", {
      params: { withinDays },
    });
    return res.data.data;
  },
};
