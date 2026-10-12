import type { PaginatedResponse } from "./common";

export const PaymentMethod = {
  Cash: "cash",
  BankTransfer: "bank_transfer",
  Card: "card",
} as const;

export type PaymentMethod = (typeof PaymentMethod)[keyof typeof PaymentMethod];

export interface Payment {
  id: string;
  orderId: string;
  amount: number;
  method: PaymentMethod;
  paidAt: string;
}

export interface PaymentCreateDTO {
  orderId: string;
  amount: number;
  method: PaymentMethod;
}

export const ExpenseCategory = {
  Rent: "rent",
  Utilities: "utilities",
  Ingredients: "ingredients",
  Salary: "salary",
  Equipment: "equipment",
  Other: "other",
} as const;

export type ExpenseCategory = (typeof ExpenseCategory)[keyof typeof ExpenseCategory];

export const ExpenseVoucherStatus = {
  Active: "active",
  Cancelled: "cancelled",
} as const;

export type ExpenseVoucherStatus = (typeof ExpenseVoucherStatus)[keyof typeof ExpenseVoucherStatus];

export interface ExpenseVoucher {
  id: string;
  code: string;
  category: ExpenseCategory;
  amount: number;
  description: string;
  status: ExpenseVoucherStatus;
  createdBy: string;
  createdAt: string;
}

export interface ExpenseVoucherCreateDTO {
  category: ExpenseCategory;
  amount: number;
  description: string;
  createdBy: string;
}

export interface ExpenseVoucherUpdateDTO {
  category?: ExpenseCategory;
  amount?: number;
  description?: string;
  status?: ExpenseVoucherStatus;
}

export interface CashFlow {
  month: string;
  income: number;
  expense: number;
  net: number;
}

export type PaymentListResponse = PaginatedResponse<Payment>;
export type ExpenseVoucherListResponse = PaginatedResponse<ExpenseVoucher>;
export type CashFlowListResponse = PaginatedResponse<CashFlow>;
