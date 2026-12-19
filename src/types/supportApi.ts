import type { ApiActorSummary } from "./common";

export const ApiSupportRequestReason = {
  /** REFUND: a paid order was cancelled. */
  CancelledPaid: "CANCELLED_PAID",
  /** REFUND: a paid order came back undelivered. */
  DeliveryReturned: "DELIVERY_RETURNED",
  LateDelivery: "LATE_DELIVERY",
  MissingItem: "MISSING_ITEM",
} as const;

export type ApiSupportRequestReason = (typeof ApiSupportRequestReason)[keyof typeof ApiSupportRequestReason];

export const ApiSupportRequestStatus = {
  Pending: "PENDING",
  InProgress: "IN_PROGRESS",
  Completed: "COMPLETED",
  Rejected: "REJECTED",
} as const;

export type ApiSupportRequestStatus = (typeof ApiSupportRequestStatus)[keyof typeof ApiSupportRequestStatus];

export const ApiReplacementCause = {
  PackingMissing: "PACKING_MISSING",
  Lost: "LOST",
  Damaged: "DAMAGED",
} as const;

export type ApiReplacementCause = (typeof ApiReplacementCause)[keyof typeof ApiReplacementCause];

/** BE `SupportRequestResponse`. */
export interface ApiSupportRequest {
  id: string;
  orderId: string;
  orderCode: string | null;
  /** Name on the customer's account; can differ from the order's `receiverName`. */
  customerName: string | null;
  type: "REFUND" | "COMPLAINT";
  reason: ApiSupportRequestReason;
  status: ApiSupportRequestStatus;

  // REFUND
  bankName: string | null;
  accountNumber: string | null;
  accountHolder: string | null;
  refundAmount: number | null;
  proofImageUrl: string | null;

  // COMPLAINT
  description: string | null;
  /** `orderItemId` is `ApiOrderItem.id`. */
  items: { orderItemId: string; quantity: number }[] | null;
  evidenceUrls: string[] | null;
  responseText: string | null;
  /** Kept after the replacement order is cancelled, while `replacementOrderId` goes back to `null`. */
  cause: ApiReplacementCause | null;
  replacementOrderId: string | null;

  rejectReason: string | null;
  claimedBy: ApiActorSummary | null;
  claimedAt: string | null;
  createdAt: string;
  resolvedAt: string | null;
}

export interface CreateReplacementRequest {
  cause: ApiReplacementCause;
  rateId: string;
}
