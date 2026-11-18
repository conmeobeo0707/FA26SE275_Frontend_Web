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
