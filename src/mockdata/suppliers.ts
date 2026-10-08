import type { GoodsReceipt, Supplier, SupplierDebt } from "@/types";

export const mockSuppliers: Supplier[] = [
  { id: "sup-1", name: "Golden Wheat Mills", contactName: "Mr. Hung", phone: "0901 234 567", email: "sales@goldenwheat.vn", address: "12 Nguyen Trai, HCMC", isActive: true, createdAt: "2024-11-01T00:00:00.000Z" },
  { id: "sup-2", name: "Dairy Fresh Co.", contactName: "Ms. Lan", phone: "0909 876 543", email: "orders@dairyfresh.vn", address: "45 Le Loi, HCMC", isActive: true, createdAt: "2024-12-10T00:00:00.000Z" },
];

export const mockGoodsReceipts: GoodsReceipt[] = [
  {
    id: "gr-1",
    code: "GR-0012",
    supplierId: "sup-1",
    supplierName: "Golden Wheat Mills",
    status: "confirmed",
    items: [{ productId: "prod-1", productName: "Bread Flour", quantity: 25, unitPrice: 18000 }],
    totalAmount: 450000,
    paymentStatus: "partial",
    createdBy: "Casey Vo",
    createdAt: "2025-06-01T00:00:00.000Z",
  },
  {
    id: "gr-2",
    code: "GR-0013",
    supplierId: "sup-2",
    supplierName: "Dairy Fresh Co.",
    status: "draft",
    items: [{ productId: "prod-3", productName: "Butter", quantity: 10, unitPrice: 120000 }],
    totalAmount: 1200000,
    paymentStatus: "unpaid",
    createdBy: "Casey Vo",
    createdAt: "2025-06-04T00:00:00.000Z",
  },
];

export const mockSupplierDebts: SupplierDebt[] = [
  { supplierId: "sup-1", supplierName: "Golden Wheat Mills", totalDebt: 450000, totalPaid: 200000, totalOutstanding: 250000, lastGoodsReceiptAt: "2025-06-01T00:00:00.000Z" },
  { supplierId: "sup-2", supplierName: "Dairy Fresh Co.", totalDebt: 1200000, totalPaid: 0, totalOutstanding: 1200000, lastGoodsReceiptAt: "2025-06-04T00:00:00.000Z" },
];
