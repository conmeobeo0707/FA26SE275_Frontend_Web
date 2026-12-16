import type { ApiOrderPaymentMethod, OrderItemRequest } from "./orderApi";

export const ApiShipmentStatus = {
  Pending: "PENDING",
  Picking: "PICKING",
  InTransit: "IN_TRANSIT",
  Delivered: "DELIVERED",
  Failed: "FAILED",
  Returning: "RETURNING",
  Returned: "RETURNED",
  Lost: "LOST",
  Cancelled: "CANCELLED",
} as const;

export type ApiShipmentStatus = (typeof ApiShipmentStatus)[keyof typeof ApiShipmentStatus];

export interface ApiAddressOption {
  code: string;
  name: string;
}

export interface ShippingRatesRequest {
  paymentMethod: ApiOrderPaymentMethod;
  provinceCode: string;
  districtCode: string;
  wardCode: string;
  items: OrderItemRequest[];
}

export interface QuoteShippingRatesRequest extends Omit<ShippingRatesRequest, "items"> {
  requestQuoteId: string;
  priceToken: string;
}

export interface ApiShippingRate {
  id: string;
  carrierName: string;
  carrierLogo: string;
  service: string;
  expected: string;
  codFee: number;
  totalFee: number;
  shippingFee: number;
}

export interface ApiShipment {
  id: string;
  orderId: string;
  provider: string;
  carrier: string;
  trackingCode: string;
  status: ApiShipmentStatus;
  shippingFee: number;
  codAmount: number;
  weightGram: number;
  shippedAt: string | null;
  deliveredAt: string | null;
  createdAt: string;
}
