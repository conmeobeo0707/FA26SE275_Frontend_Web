import { mockOrders } from "@/mockdata/orders";
import { mockGoodsReceipts, mockSuppliers } from "@/mockdata/suppliers";
import {
  mockInventoryItems,
  mockLots,
  mockStocktakeSessions,
  mockStockTransactions,
  mockWriteOffNotes,
} from "@/mockdata/inventory";
import type {
  GoodsReceipt,
  InventoryItem,
  Lot,
  Order,
  OrderStatus,
  StockTransaction,
  StocktakeSession,
  Supplier,
  WriteOffNote,
} from "@/types";

/**
 * Mock staff service (orders, goods receipts, stocktaking, lots, inventory,
 * shrinkage). Replace internals with real API calls once the backend is
 * available.
 */
export const staffService = {
  async listOrders(): Promise<Order[]> {
    return Promise.resolve(mockOrders);
  },
  async getOrder(id: string): Promise<Order | undefined> {
    return Promise.resolve(mockOrders.find((order) => order.id === id));
  },
  async updateOrderStatus(id: string, status: OrderStatus): Promise<Order> {
    const order = mockOrders.find((candidate) => candidate.id === id);
    if (!order) throw new Error("Order not found");
    order.status = status;
    return order;
  },

  async listGoodsReceipts(): Promise<GoodsReceipt[]> {
    return Promise.resolve(mockGoodsReceipts);
  },
  async getGoodsReceipt(id: string): Promise<GoodsReceipt | undefined> {
    return Promise.resolve(mockGoodsReceipts.find((receipt) => receipt.id === id));
  },
  async cancelGoodsReceipt(id: string): Promise<void> {
    const receipt = mockGoodsReceipts.find((candidate) => candidate.id === id);
    if (receipt) receipt.status = "cancelled";
  },

  async listSuppliers(): Promise<Supplier[]> {
    return Promise.resolve(mockSuppliers);
  },

  async listStocktakeSessions(): Promise<StocktakeSession[]> {
    return Promise.resolve(mockStocktakeSessions);
  },
  async createStocktakeSession(createdBy: string): Promise<StocktakeSession> {
    const session: StocktakeSession = {
      id: `stk-${Date.now()}`,
      code: `STK-${String(mockStocktakeSessions.length + 1).padStart(4, "0")}`,
      status: "in_progress",
      startedAt: new Date().toISOString(),
      createdBy,
      discrepancyCount: 0,
    };
    mockStocktakeSessions.push(session);
    return session;
  },

  async listLots(): Promise<Lot[]> {
    return Promise.resolve(mockLots);
  },

  async listInventory(): Promise<InventoryItem[]> {
    return Promise.resolve(mockInventoryItems);
  },
  async listStockTransactions(): Promise<StockTransaction[]> {
    return Promise.resolve(mockStockTransactions);
  },

  async listWriteOffNotes(): Promise<WriteOffNote[]> {
    return Promise.resolve(mockWriteOffNotes);
  },
  async createWriteOffNote(input: Omit<WriteOffNote, "id" | "createdAt">): Promise<WriteOffNote> {
    const note: WriteOffNote = { ...input, id: `wo-${Date.now()}`, createdAt: new Date().toISOString() };
    mockWriteOffNotes.push(note);
    return note;
  },
};
