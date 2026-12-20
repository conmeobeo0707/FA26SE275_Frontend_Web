import type { ApiActorSummary } from "./common";

export const ApiOrderStatus = {
  AwaitingPayment: "AWAITING_PAYMENT",
  Pending: "PENDING",
  Confirmed: "CONFIRMED",
  ReadyToShip: "READY_TO_SHIP",
  Shipping: "SHIPPING",
  Delivered: "DELIVERED",
  Returned: "RETURNED",
  Cancelled: "CANCELLED",
} as const;

export type ApiOrderStatus = (typeof ApiOrderStatus)[keyof typeof ApiOrderStatus];

export const ApiOrderPaymentMethod = {
  Cod: "COD",
  Payos: "PAYOS",
} as const;

export type ApiOrderPaymentMethod = (typeof ApiOrderPaymentMethod)[keyof typeof ApiOrderPaymentMethod];

export const ApiOrderType = {
  Normal: "NORMAL",
  /** Sent free of charge for items missing from an earlier order. */
  Replacement: "REPLACEMENT",
} as const;

export type ApiOrderType = (typeof ApiOrderType)[keyof typeof ApiOrderType];

export const ApiOrderHistoryAction = {
  Created: "CREATED",
  StatusChanged: "STATUS_CHANGED",
  Cancelled: "CANCELLED",
  ReceivedConfirmed: "RECEIVED_CONFIRMED",
} as const;

export type ApiOrderHistoryAction = (typeof ApiOrderHistoryAction)[keyof typeof ApiOrderHistoryAction];

export const ApiOrderActorType = {
  Customer: "CUSTOMER",
  Staff: "STAFF",
  System: "SYSTEM",
} as const;

export type ApiOrderActorType = (typeof ApiOrderActorType)[keyof typeof ApiOrderActorType];

/** BE `OrderHistoryStaffResponse` — one row of `GET /api/v1/staff/orders/{id}/history`. No actor name, only `actorId`. */
export interface ApiOrderHistory {
  id: string;
  action: ApiOrderHistoryAction;
  fromStatus: ApiOrderStatus | null;
  toStatus: ApiOrderStatus | null;
  actorType: ApiOrderActorType;
  actorId: string | null;
  note: string | null;
  createdAt: string;
}

export const RevenuePeriodType = {
  Day: "DAY",
  Week: "WEEK",
  Month: "MONTH",
} as const;

export type RevenuePeriodType = (typeof RevenuePeriodType)[keyof typeof RevenuePeriodType];

export interface ApiOrderItem {
  id: string;
  productId: string;
  productUnitId: string;
  productName: string;
  sku: string;
  unitName: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  expiryDiscountQuantity?: number | null;
  expiryDiscountUnitPrice?: number | null;
  wholesaleMinBaseQuantity?: number | null;
  wholesaleDiscountPercent?: number | null;
  appliedDiscountPercent?: number | null;
  originalUnitPrice?: number | null;
}

export interface ApiOrder {
  id: string;
  code: string;
  customerId: string;
  createdBy: ApiActorSummary;
  status: ApiOrderStatus;
  paymentMethod: ApiOrderPaymentMethod;
  productsPrice: number;
  shippingFee: number;
  discountPercent: number;
  discountAmount: number;
  /** Voucher applied at checkout (BE `OrderResponse.voucherCode`); `null` when none. */
  voucherCode: string | null;
  /** Amount taken off by the voucher, after `discountPercent`; `null`/0 when none. */
  voucherDiscountAmount: number | null;
  total: number;
  revenue: number;
  note: string | null;
  receiverName: string;
  receiverPhone: string;
  provinceCode: string;
  districtCode: string;
  wardCode: string;
  addressDetail: string;
  fullAddress: string;
  cancelReason: string | null;
  carrierName: string | null;
  shippingService: string | null;
  cancelledAt: string | null;
  deliveredAt: string | null;
  receivedConfirmedAt: string | null;
  createdAt: string;
  items: ApiOrderItem[];
  type: ApiOrderType;
  /** The order a REPLACEMENT was made for; `null` on normal orders. */
  originalOrderId: string | null;
}

/** Unlike `ApiOrder`, it has no `type`. */
export interface ApiOrderSummary {
  id: string;
  code: string;
  customerId: string;
  status: ApiOrderStatus;
  paymentMethod: ApiOrderPaymentMethod;
  total: number;
  receiverName: string;
  createdAt: string;
}

export interface ApiOrderTracking {
  id: string;
  code: string;
  status: ApiOrderStatus;
  paymentMethod: ApiOrderPaymentMethod;
  createdAt: string;
  updatedAt: string;
  deliveredAt: string | null;
  cancelledAt: string | null;
}

export interface OrderItemRequest {
  productUnitId: string;
  quantity: number;
}

export interface CreateOrderRequest {
  paymentMethod: ApiOrderPaymentMethod;
  note?: string;
  receiverName: string;
  receiverPhone: string;
  provinceCode: string;
  districtCode: string;
  wardCode: string;
  addressDetail: string;
  fullAddress: string;
  shippingRateId: string;
  /** Max 50 chars. BE validates it against the order's customer when the order is created. */
  voucherCode?: string;
  items: OrderItemRequest[];
}

export interface StaffCreateOrderRequest {
  customerId: string;
  discountPercent?: number;
  order: CreateOrderRequest;
  /**
   * Wholesale quote this order fulfils. The quote must be IN_PROGRESS, belong to `customerId`, and the
   * caller must be its handler or a manager; on success BE moves it to ORDERED and links the order.
   */
  requestQuoteId?: string;
  priceToken?: string;
}

export interface UpdateOrderStatusRequest {
  status: ApiOrderStatus;
}

export interface CancelOrderRequest {
  reason?: string;
}

export interface RevenuePoint {
  period: string;
  revenue: number;
  orderCount: number;
}

export interface RevenueReportResponse {
  type: RevenuePeriodType;
  from: string;
  to: string;
  totalRevenue: number;
  totalOrders: number;
  points: RevenuePoint[];
}

export interface OrderStatusSummary {
  totalOrders: number;
  pendingApproval: number;
  shipping: number;
  completed: number;
}
