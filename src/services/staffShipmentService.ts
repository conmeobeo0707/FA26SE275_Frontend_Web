import type { ApiEnvelope, ApiShipment } from "@/types";
import api from "./api";

export const staffShipmentService = {
  async get(orderId: string): Promise<ApiShipment> {
    const res = await api.get<ApiEnvelope<ApiShipment>>(`/api/v1/staff/orders/${orderId}/shipment`);
    return res.data.data;
  },
};
