import type { ApiActorSummary } from "./common";

export const ApiReceiptCategoryType = {
  Sale: "SALE",
  Settlement: "SETTLEMENT",
  Other: "OTHER",
} as const;

export type ApiReceiptCategoryType = (typeof ApiReceiptCategoryType)[keyof typeof ApiReceiptCategoryType];

export interface ApiReceiptCategory {
  id: string;
  name: string;
  type: ApiReceiptCategoryType;
  createdAt: string;
}

export interface ReceiptCategoryRequest {
  name: string;
  type: ApiReceiptCategoryType;
}

export interface ApiReceiptVoucher {
  id: string;
  code: string;
  receiptCategoryId: string;
  receiptCategoryName: string;
  receiptCategoryType: ApiReceiptCategoryType;
  paymentId: string | null;
  amount: number;
  note: string | null;
  /** Null for system-generated vouchers (e.g. auto-created from a customer payment). */
  createdBy: ApiActorSummary | null;
  createdAt: string;
}

export interface CreateReceiptVoucherRequest {
  receiptCategoryId: string;
  amount: number;
  note?: string;
}

/** `GET /api/v1/receipt-vouchers/summary` — snapshot for the stat cards, no time filter. See `RECEIPT_VOUCHER_SUMMARY_API_SPEC.md`. */
export interface ReceiptVoucherSummary {
  totalVouchers: number;
  totalAmount: number;
  averagePerVoucher: number;
  /** Count of vouchers created by the currently authenticated user (any time). */
  myVoucherCount: number;
}
