import type { CashFlow, ExpenseVoucher, Payment } from "@/types";

export const mockPayments: Payment[] = [
  { id: "pay-1", orderId: "order-1", amount: 110000, method: "cash", paidAt: "2025-06-05T08:35:00.000Z" },
  { id: "pay-2", orderId: "order-2", amount: 150000, method: "bank_transfer", paidAt: "2025-06-05T09:15:00.000Z" },
];

export const mockExpenseVouchers: ExpenseVoucher[] = [
  { id: "exp-1", code: "EXP-0001", category: "ingredients", amount: 450000, description: "Flour purchase", status: "active", createdBy: "Baking Supply Co.", createdAt: "2025-06-01T00:00:00.000Z" },
  { id: "exp-2", code: "EXP-0002", category: "utilities", amount: 1800000, description: "Electricity bill - May", status: "active", createdBy: "Baking Supply Co.", createdAt: "2025-06-02T00:00:00.000Z" },
  { id: "exp-3", code: "EXP-0003", category: "equipment", amount: 3200000, description: "New mixer", status: "cancelled", createdBy: "Baking Supply Co.", createdAt: "2025-06-03T00:00:00.000Z" },
];

export const mockCashFlow: CashFlow[] = [
  { month: "2025-04", income: 42000000, expense: 28000000, net: 14000000 },
  { month: "2025-05", income: 48000000, expense: 31000000, net: 17000000 },
  { month: "2025-06", income: 21000000, expense: 9000000, net: 12000000 },
];
