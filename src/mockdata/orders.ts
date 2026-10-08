import type { Order } from "@/types";

export const mockOrders: Order[] = [
  {
    id: "order-1",
    code: "ORD-1001",
    customerName: "Walk-in customer",
    status: "completed",
    items: [{ productId: "prod-1", productName: "Sourdough Loaf", quantity: 2, unitPrice: 55000 }],
    totalAmount: 110000,
    createdAt: "2025-06-05T08:30:00.000Z",
  },
  {
    id: "order-2",
    code: "ORD-1002",
    customerName: "Minh Pham",
    status: "preparing",
    items: [{ productId: "prod-3", productName: "Croissant", quantity: 6, unitPrice: 25000 }],
    totalAmount: 150000,
    createdAt: "2025-06-05T09:10:00.000Z",
  },
  {
    id: "order-3",
    code: "ORD-1003",
    customerName: "The Flour Mill",
    status: "pending",
    items: [{ productId: "prod-2", productName: "Chocolate Chip Cookie", quantity: 20, unitPrice: 15000 }],
    totalAmount: 300000,
    createdAt: "2025-06-05T10:00:00.000Z",
  },
];
