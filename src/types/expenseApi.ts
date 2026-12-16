import type { ApiActorSummary } from "./common";

export const ExpenseCategoryType = {
  Salary: "SALARY",
  Rent: "RENT",
  Marketing: "MARKETING",
  Shipping: "SHIPPING",
  Utility: "UTILITY",
  Refund: "REFUND",
  Other: "OTHER",
} as const;

export type ExpenseCategoryType = (typeof ExpenseCategoryType)[keyof typeof ExpenseCategoryType];

export interface ApiExpenseCategory {
  id: string;
  name: string;
  type: ExpenseCategoryType;
  createdAt: string;
}

export interface ExpenseCategoryRequest {
  name: string;
  type: ExpenseCategoryType;
}

export const ApiExpenseVoucherStatus = {
  Active: "ACTIVE",
  Cancelled: "CANCELLED",
} as const;

export type ApiExpenseVoucherStatus = (typeof ApiExpenseVoucherStatus)[keyof typeof ApiExpenseVoucherStatus];

export interface ApiExpenseVoucher {
  id: string;
  code: string;
  expenseCategoryId: string;
  expenseCategoryName: string;
  amount: number;
  reason?: string;
  status: ApiExpenseVoucherStatus;
  createdBy: ApiActorSummary;
  createdAt: string;
}

export interface CreateExpenseVoucherRequest {
  expenseCategoryId: string;
  amount: number;
  reason?: string;
}

export interface UpdateExpenseVoucherRequest {
  expenseCategoryId: string;
  amount: number;
  reason?: string;
}

export interface CancelExpenseVoucherRequest {
  cancelReason?: string;
}

export interface ExpenseCategorySummary {
  categoryId: string;
  categoryName: string;
  categoryType: ExpenseCategoryType;
  totalAmount: number;
  voucherCount: number;
}

export interface ExpenseReport {
  month: string;
  categoryId?: string;
  totalAmount: number;
  totalVouchers: number;
  categories: ExpenseCategorySummary[];
}

/** `GET /api/v1/expense-vouchers/summary` — snapshot for the period's stat cards. See `EXPENSE_VOUCHER_SUMMARY_API_SPEC.md`. */
export interface ExpenseVoucherSummary {
  totalAmount: number;
  voucherCount: number;
  cancelledCount: number;
  averagePerVoucher: number;
}
