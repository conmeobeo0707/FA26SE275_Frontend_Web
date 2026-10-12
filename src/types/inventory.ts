import type { PaginatedResponse } from "./common";

export const StockTransactionType = {
  In: "in",
  Out: "out",
  Adjustment: "adjustment",
} as const;

export type StockTransactionType = (typeof StockTransactionType)[keyof typeof StockTransactionType];

export interface InventoryItem {
  id: string;
  productId: string;
  productName: string;
  category: string;
  unit: string;
  quantityOnHand: number;
  lowStockThreshold: number;
  updatedAt: string;
}

export interface InventoryItemUpdateDTO {
  lowStockThreshold?: number;
}

export interface Lot {
  id: string;
  productId: string;
  productName: string;
  lotNumber: string;
  quantity: number;
  expiryDate: string;
  receivedAt: string;
}

export interface LotCreateDTO {
  productId: string;
  lotNumber: string;
  quantity: number;
  expiryDate: string;
}

export interface StockTransaction {
  id: string;
  productId: string;
  productName: string;
  type: StockTransactionType;
  quantity: number;
  reason: string;
  createdAt: string;
}

export interface StockTransactionCreateDTO {
  productId: string;
  type: StockTransactionType;
  quantity: number;
  reason: string;
}

export const StocktakeStatus = {
  InProgress: "in_progress",
  Completed: "completed",
  Cancelled: "cancelled",
} as const;

export type StocktakeStatus = (typeof StocktakeStatus)[keyof typeof StocktakeStatus];

export interface StocktakeSession {
  id: string;
  code: string;
  status: StocktakeStatus;
  startedAt: string;
  completedAt?: string;
  createdBy: string;
  discrepancyCount: number;
}

export interface StocktakeSessionCreateDTO {
  createdBy: string;
}

export interface StocktakeSessionUpdateDTO {
  status?: StocktakeStatus;
  completedAt?: string;
  discrepancyCount?: number;
}

export const WriteOffReason = {
  Expired: "expired",
  Damaged: "damaged",
  Lost: "lost",
  Other: "other",
} as const;

export type WriteOffReason = (typeof WriteOffReason)[keyof typeof WriteOffReason];

export interface WriteOffNote {
  id: string;
  productId: string;
  productName: string;
  quantity: number;
  reason: WriteOffReason;
  note?: string;
  createdBy: string;
  createdAt: string;
}

export interface WriteOffNoteCreateDTO {
  productId: string;
  quantity: number;
  reason: WriteOffReason;
  note?: string;
  createdBy: string;
}

export type InventoryItemListResponse = PaginatedResponse<InventoryItem>;
export type LotListResponse = PaginatedResponse<Lot>;
export type StockTransactionListResponse = PaginatedResponse<StockTransaction>;
export type StocktakeSessionListResponse = PaginatedResponse<StocktakeSession>;
export type WriteOffNoteListResponse = PaginatedResponse<WriteOffNote>;
