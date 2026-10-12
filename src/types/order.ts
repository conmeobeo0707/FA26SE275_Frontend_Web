import type { PaginatedResponse } from "./common";

export const OrderStatus = {
  Pending: "pending",
  Confirmed: "confirmed",
  Preparing: "preparing",
  Ready: "ready",
  Completed: "completed",
  Cancelled: "cancelled",
} as const;

export type OrderStatus = (typeof OrderStatus)[keyof typeof OrderStatus];

export interface OrderItem {
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
}

export interface OrderItemCreateDTO {
  productId: string;
  quantity: number;
  unitPrice: number;
}

export interface Order {
  id: string;
  code: string;
  customerName: string;
  status: OrderStatus;
  items: OrderItem[];
  totalAmount: number;
  createdAt: string;
}

export interface OrderCreateDTO {
  customerName: string;
  items: OrderItemCreateDTO[];
}

export interface OrderUpdateDTO {
  customerName?: string;
  status?: OrderStatus;
}

export type OrderListResponse = PaginatedResponse<Order>;
