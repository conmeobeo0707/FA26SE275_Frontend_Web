import type { ApiActorSummary } from "./common";
import type { ApiOrderItem } from "./orderApi";

export const ApiRequestQuoteStatus = {
  Pending: "PENDING",
  InProgress: "IN_PROGRESS",
  Ordered: "ORDERED",
  Rejected: "REJECTED",
  Cancelled: "CANCELLED",
} as const;

export type ApiRequestQuoteStatus = (typeof ApiRequestQuoteStatus)[keyof typeof ApiRequestQuoteStatus];

export interface ApiRequestQuoteSummary {
  id: string;
  customerId: string;
  contactPhone: string;
  contactName: string | null;
  status: ApiRequestQuoteStatus;
  itemCount: number;
  handledBy: ApiActorSummary | null;
  createdAt: string;
  /** Added to the list response by BE 2026-12-04; absent on older BE. */
  rejectReason?: string | null;
  resultNote?: string | null;
}

/** Product fields are null when the product or unit was deleted after the customer sent the request. */
export interface ApiRequestQuoteItem {
  productUnitId: string;
  productId: string | null;
  productName: string | null;
  sku: string | null;
  unitName: string | null;
  quantity: number;
}

export interface ApiRequestQuoteLinePrice {
  productUnitId: string;
  quantity: number;
  requestedBaseQuantity: number;
  baseUnitName: string | null;
  wholesaleMinBaseQuantity: number | null;
  wholesaleDiscountPercent: number | null;
  originalUnitPrice: number;
  unitPrice: number;
  appliedDiscountPercent: number;
  expiryDiscountQuantity: number;
  expiryDiscountUnitPrice: number | null;
  expiryDiscountUntil?: string | null;
  discountAmount: number;
  lineTotal: number;
  insufficientStock: boolean;
}

export interface ApiRequestQuotePricingPreview {
  items: ApiRequestQuoteLinePrice[];
  subtotalBeforeDiscount: number | null;
  discountAmount: number | null;
  productsTotal: number | null;
}

export interface ApiRequestQuoteCheckoutPrice {
  priceToken: string;
  pricingPreview: ApiRequestQuotePricingPreview;
}

export interface ApiRequestQuoteOrderPricing {
  items: ApiOrderItem[];
  productsTotal: number;
  shippingFee: number;
  orderDiscountAmount: number;
  voucherDiscountAmount: number;
  total: number;
}

export interface ApiRequestQuote {
  id: string;
  customerId: string;
  contactPhone: string;
  contactName: string | null;
  content: string | null;
  status: ApiRequestQuoteStatus;
  handledBy: ApiActorSummary | null;
  handledAt: string | null;
  rejectReason: string | null;
  resultNote: string | null;
  createdAt: string;
  items: ApiRequestQuoteItem[];
  /**
   * Order created with `requestQuoteId` (BE 2026-12-04; absent on older BE). Null for quotes marked
   * ORDERED via `/ordered`, for older ones, and after the linked order is cancelled (the quote then
   * goes back to IN_PROGRESS).
   */
  orderId?: string | null;
  orderCode?: string | null;
  pricingPreview?: ApiRequestQuotePricingPreview | null;
  orderPricing?: ApiRequestQuoteOrderPricing | null;
}

/** `PATCH /api/v1/staff/request-quotes/{id}/ordered` — body is optional; `resultNote` max 500 chars. */
export interface MarkOrderedRequest {
  resultNote?: string;
}

/** `PATCH /api/v1/staff/request-quotes/{id}/reject` — `reason` is required, max 500 chars. */
export interface RejectRequestQuoteRequest {
  reason: string;
}

/** `GET /api/v1/staff/request-quotes/summary` — no time filter; `handledByMe` ignores status, `CANCELLED` excluded. */
export interface ApiRequestQuoteStaffSummary {
  totalRequests: number;
  waitingClaim: number;
  handledByMe: number;
  ordered: number;
}
