export interface Wallet {
  storeWalletId: string;
  storeId: string;
  totalBalance: number;
  lockedBalance: number;
  availableBalance: number;
  createdAt: string;
}

export interface TopUpRequest {
  amount: number;
}

export const TopUpStatus = {
  Pending: "PENDING",
  Success: "SUCCESS",
  Failed: "FAILED",
  Cancelled: "CANCELLED",
} as const;

export type TopUpStatus = (typeof TopUpStatus)[keyof typeof TopUpStatus];

export interface TopUpResponse {
  topUpId: string;
  storeId: string;
  amount: number;
  status: TopUpStatus;
  checkoutUrl: string;
  createdAt: string;
}

export const PaymentMethodType = {
  BankTransfer: "BANK_TRANSFER",
  Cash: "CASH",
} as const;

export type PaymentMethodType = (typeof PaymentMethodType)[keyof typeof PaymentMethodType];

export interface TopUpTransaction {
  topupId: string;
  amount: number;
  paymentMethod: PaymentMethodType;
  externalTransactionId?: string;
  status: TopUpStatus;
  createdAt: string;
  updatedAt: string;
}

export interface PayoutRequest {
  amount: number;
}

export const PayoutStatus = {
  Pending: "PENDING",
  Approved: "APPROVED",
  Rejected: "REJECTED",
  Completed: "COMPLETED",
  Failed: "FAILED",
} as const;

export type PayoutStatus = (typeof PayoutStatus)[keyof typeof PayoutStatus];

export interface PayoutResponse {
  payoutId: string;
  storeId: string;
  amount: number;
  status: PayoutStatus;
  processedBy?: string;
  createdAt: string;
  rejectReason?: string;
  approvedAt?: string;
  rejectedAt?: string;
  completedAt?: string;
  failedAt?: string;
  updatedAt: string;
}

export interface PayoutRejectRequest {
  reason: string;
}
