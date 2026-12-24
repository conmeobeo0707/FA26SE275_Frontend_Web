import type { ApiActorSummary } from "./common";

export interface SupplierRequest {
  supplierName: string;
  phoneNumber?: string;
  email?: string;
  address?: string;
}

export interface ApiSupplier {
  supplierId: string;
  supplierName: string;
  phoneNumber: string | null;
  email: string | null;
  address: string | null;
  createdAt: string;
}

// --- Supplier payments (`/api/suppliers/{supplierId}/payments`) ---

export interface SupplierPaymentAllocationRequest {
  stockInNoteId: string;
  amount: number;
}

/**
 * `GET /api/suppliers/debt-summary` — totals over every supplier, from COMPLETED stock-in notes.
 * Same rule as the supplier-debt card of `GET /api/v1/staff/reports/cash-flow`, so `debtAmount` = `totalSupplierDebt`.
 */
export interface ApiSupplierDebtSummary {
  /** Suppliers counted (all suppliers, including those with no debt). */
  supplierCount: number;
  /** Sum of `totalAmount` of COMPLETED stock-in notes. */
  totalAmount: number;
  /** Sum of `paidAmount` of those notes. */
  paidAmount: number;
  /** Sum of `debtAmount` of those notes (= totalAmount - paidAmount). */
  debtAmount: number;
}

export interface SupplierPaymentCreateRequest {
  amount: number;
  details: SupplierPaymentAllocationRequest[];
}

export interface ApiSupplierPayment {
  id: string;
  code: string;
  supplierId: string;
  amount: number;
  createdAt: string;
  createdBy: ApiActorSummary;
}

export interface ApiSupplierPaymentAllocation {
  id: string;
  stockInNoteId: string;
  stockInNoteCode: string;
  amount: number;
}

export interface ApiSupplierPaymentDetail {
  payment: ApiSupplierPayment;
  details: ApiSupplierPaymentAllocation[];
}
