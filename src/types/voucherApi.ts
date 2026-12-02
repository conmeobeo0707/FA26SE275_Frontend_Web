import type { ApiActorSummary, SpringPage } from "./common";

export type VoucherDiscountType = "PERCENT" | "FIXED_AMOUNT";
export type VoucherStatus = "ACTIVE" | "INACTIVE";
export type VoucherDisplayStatus =
  | "UPCOMING"
  | "RUNNING"
  | "EXPIRED"
  | "OUT_OF_STOCK"
  | "DISABLED";
export type VoucherUsageStatus = "USED" | "REFUNDED";

export interface ApiVoucher {
  id: string;
  code: string;
  name: string;
  description: string | null;
  discountType: VoucherDiscountType;
  discountValue: number;
  maxDiscountAmount: number | null;
  minOrderValue: number | null;
  totalQuantity: number;
  usedQuantity: number;
  remainingQuantity: number;
  maxUsagePerCustomer: number;
  startDate: string;
  endDate: string;
  status: VoucherStatus;
  displayStatus: VoucherDisplayStatus;
  createdBy: ApiActorSummary;
  createdAt: string;
  updatedAt: string;
}

export interface CreateVoucherRequest {
  code?: string;
  name: string;
  description?: string;
  discountType: VoucherDiscountType;
  discountValue: number;
  maxDiscountAmount?: number;
  minOrderValue?: number;
  totalQuantity: number;
  maxUsagePerCustomer: number;
  startDate: string;
  endDate: string;
}

export type UpdateVoucherRequest = Omit<CreateVoucherRequest, "code">;

export interface VoucherUsage {
  id: string;
  voucherId: string;
  customerId: string;
  orderId: string;
  orderCode: string;
  customerName: string;
  discountAmount: number;
  status: VoucherUsageStatus;
  usedAt: string;
  refundedAt: string | null;
}

export type VoucherUsagePage = SpringPage<VoucherUsage>;
