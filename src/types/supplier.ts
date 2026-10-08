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

export type GoodsReceiptStatus = "draft" | "confirmed" | "cancelled";

export interface GoodsReceiptItem {
  productId: string;
  productName: string;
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
  paymentStatus: "unpaid" | "partial" | "paid";
  createdBy: string;
  createdAt: string;
}

export interface SupplierDebt {
  supplierId: string;
  supplierName: string;
  totalDebt: number;
  totalPaid: number;
  totalOutstanding: number;
  lastGoodsReceiptAt?: string;
}
