export type StockTransactionType = "in" | "out" | "adjustment";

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

export interface Lot {
  id: string;
  productId: string;
  productName: string;
  lotNumber: string;
  quantity: number;
  expiryDate: string;
  receivedAt: string;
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

export type StocktakeStatus = "in_progress" | "completed" | "cancelled";

export interface StocktakeSession {
  id: string;
  code: string;
  status: StocktakeStatus;
  startedAt: string;
  completedAt?: string;
  createdBy: string;
  discrepancyCount: number;
}

export type WriteOffReason = "expired" | "damaged" | "lost" | "other";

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
