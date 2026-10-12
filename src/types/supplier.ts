import type { PaginatedResponse } from "./common";

export interface Supplier {
  id: string;
  name: string;
  contactName?: string;
  phone: string;
  email?: string;
  address: string;
  isActive: boolean;
  createdAt: string;
}

export interface SupplierCreateDTO {
  name: string;
  contactName?: string;
  phone: string;
  email?: string;
  address: string;
  isActive?: boolean;
}

export interface SupplierUpdateDTO {
  name?: string;
  contactName?: string;
  phone?: string;
  email?: string;
  address?: string;
  isActive?: boolean;
}

export const GoodsReceiptStatus = {
  Draft: "draft",
  Confirmed: "confirmed",
  Cancelled: "cancelled",
} as const;

export type GoodsReceiptStatus = (typeof GoodsReceiptStatus)[keyof typeof GoodsReceiptStatus];

export const GoodsReceiptPaymentStatus = {
  Unpaid: "unpaid",
  Partial: "partial",
  Paid: "paid",
} as const;

export type GoodsReceiptPaymentStatus = (typeof GoodsReceiptPaymentStatus)[keyof typeof GoodsReceiptPaymentStatus];

export interface GoodsReceiptItem {
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
}

export interface GoodsReceiptItemCreateDTO {
  productId: string;
  quantity: number;
  unitPrice: number;
}

export interface GoodsReceipt {
  id: string;
  code: string;
  supplierId: string;
  supplierName: string;
  status: GoodsReceiptStatus;
  items: GoodsReceiptItem[];
  totalAmount: number;
  paymentStatus: GoodsReceiptPaymentStatus;
  createdBy: string;
  createdAt: string;
}

export interface GoodsReceiptCreateDTO {
  supplierId: string;
  items: GoodsReceiptItemCreateDTO[];
}

export interface GoodsReceiptUpdateDTO {
  status?: GoodsReceiptStatus;
  paymentStatus?: GoodsReceiptPaymentStatus;
}

export interface SupplierDebt {
  supplierId: string;
  supplierName: string;
  totalDebt: number;
  totalPaid: number;
  totalOutstanding: number;
  lastGoodsReceiptAt?: string;
}

export type SupplierListResponse = PaginatedResponse<Supplier>;
export type GoodsReceiptListResponse = PaginatedResponse<GoodsReceipt>;
export type SupplierDebtListResponse = PaginatedResponse<SupplierDebt>;
