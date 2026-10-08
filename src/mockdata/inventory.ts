import type { InventoryItem, Lot, StockTransaction, StocktakeSession, WriteOffNote } from "@/types";

export const mockInventoryItems: InventoryItem[] = [
  { id: "inv-1", productId: "prod-1", productName: "Bread Flour", category: "Ingredients", unit: "kg", quantityOnHand: 42, lowStockThreshold: 20, updatedAt: "2025-06-01T00:00:00.000Z" },
  { id: "inv-2", productId: "prod-2", productName: "Cocoa Powder", category: "Ingredients", unit: "kg", quantityOnHand: 8, lowStockThreshold: 10, updatedAt: "2025-06-02T00:00:00.000Z" },
  { id: "inv-3", productId: "prod-3", productName: "Butter", category: "Ingredients", unit: "kg", quantityOnHand: 15, lowStockThreshold: 15, updatedAt: "2025-06-03T00:00:00.000Z" },
  { id: "inv-4", productId: "prod-4", productName: "Active Dry Yeast", category: "Ingredients", unit: "kg", quantityOnHand: 3, lowStockThreshold: 5, updatedAt: "2025-06-03T00:00:00.000Z" },
];

export const mockLots: Lot[] = [
  { id: "lot-1", productId: "prod-1", productName: "Bread Flour", lotNumber: "LOT-2025-001", quantity: 25, expiryDate: "2025-12-01T00:00:00.000Z", receivedAt: "2025-05-20T00:00:00.000Z" },
  { id: "lot-2", productId: "prod-1", productName: "Bread Flour", lotNumber: "LOT-2025-002", quantity: 17, expiryDate: "2025-07-15T00:00:00.000Z", receivedAt: "2025-06-01T00:00:00.000Z" },
  { id: "lot-3", productId: "prod-2", productName: "Cocoa Powder", lotNumber: "LOT-2025-003", quantity: 8, expiryDate: "2025-07-05T00:00:00.000Z", receivedAt: "2025-05-28T00:00:00.000Z" },
];

export const mockStockTransactions: StockTransaction[] = [
  { id: "txn-1", productId: "prod-1", productName: "Bread Flour", type: "in", quantity: 25, reason: "Goods receipt GR-0012", createdAt: "2025-06-01T00:00:00.000Z" },
  { id: "txn-2", productId: "prod-2", productName: "Cocoa Powder", type: "out", quantity: 2, reason: "Production usage", createdAt: "2025-06-02T00:00:00.000Z" },
  { id: "txn-3", productId: "prod-4", productName: "Active Dry Yeast", type: "adjustment", quantity: -1, reason: "Stocktake correction", createdAt: "2025-06-03T00:00:00.000Z" },
];

export const mockStocktakeSessions: StocktakeSession[] = [
  { id: "stk-1", code: "STK-0001", status: "completed", startedAt: "2025-05-01T00:00:00.000Z", completedAt: "2025-05-01T04:00:00.000Z", createdBy: "Casey Vo", discrepancyCount: 2 },
  { id: "stk-2", code: "STK-0002", status: "in_progress", startedAt: "2025-06-05T00:00:00.000Z", createdBy: "Casey Vo", discrepancyCount: 0 },
];

export const mockWriteOffNotes: WriteOffNote[] = [
  { id: "wo-1", productId: "prod-2", productName: "Cocoa Powder", quantity: 1, reason: "expired", note: "Opened bag past expiry", createdBy: "Casey Vo", createdAt: "2025-06-02T00:00:00.000Z" },
  { id: "wo-2", productId: "prod-4", productName: "Active Dry Yeast", quantity: 0.5, reason: "damaged", note: "Water damage", createdBy: "Casey Vo", createdAt: "2025-06-03T00:00:00.000Z" },
];
