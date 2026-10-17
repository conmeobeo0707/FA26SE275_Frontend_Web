import type { ApiAddressOption, ApiEnvelope, ApiShippingRate, ShippingRatesRequest } from "@/types";
import api from "./api";

export const shippingService = {
  async cities(): Promise<ApiAddressOption[]> {
    const res = await api.get<ApiEnvelope<ApiAddressOption[]>>("/api/v1/shipping/cities");
    return res.data.data;
  },

  async districts(cityId: string): Promise<ApiAddressOption[]> {
    const res = await api.get<ApiEnvelope<ApiAddressOption[]>>(`/api/v1/shipping/cities/${cityId}/districts`);
    return res.data.data;
  },

  async wards(districtId: string): Promise<ApiAddressOption[]> {
    const res = await api.get<ApiEnvelope<ApiAddressOption[]>>(`/api/v1/shipping/districts/${districtId}/wards`);
    return res.data.data;
  },

  async rates(payload: ShippingRatesRequest): Promise<ApiShippingRate[]> {
    const res = await api.post<ApiEnvelope<ApiShippingRate[]>>("/api/v1/shipping/rates", payload);
    return res.data.data;
  },
};
