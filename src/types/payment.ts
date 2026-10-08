export type PaymentMethod = "cash" | "bank_transfer" | "card";

export interface Payment {
  id: string;
  orderId: string;
  amount: number;
  method: PaymentMethod;
  paidAt: string;
}

export type ExpenseCategory = "rent" | "utilities" | "ingredients" | "salary" | "equipment" | "other";

export type ExpenseVoucherStatus = "active" | "cancelled";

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

export interface CashFlow {
  month: string;
  income: number;
  expense: number;
  net: number;
}
