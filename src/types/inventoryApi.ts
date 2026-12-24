export const ApiNoteStatus = {
  Pending: "PENDING",
  Completed: "COMPLETED",
  Cancelled: "CANCELLED",
} as const;

export type ApiNoteStatus = (typeof ApiNoteStatus)[keyof typeof ApiNoteStatus];

export const ApiPaymentStatus = {
  Unpaid: "UNPAID",
  Partial: "PARTIAL",
  Paid: "PAID",
} as const;

export type ApiPaymentStatus = (typeof ApiPaymentStatus)[keyof typeof ApiPaymentStatus];

// Note: backend spells this "CANCELED" (single L) here, unlike ApiNoteStatus's "CANCELLED".
export const ApiLotStatus = {
  Storage: "STORAGE",
  Expired: "EXPIRED",
  Canceled: "CANCELED",
  Empty: "EMPTY",
} as const;

export type ApiLotStatus = (typeof ApiLotStatus)[keyof typeof ApiLotStatus];

export const ApiStockOutType = {
  Sale: "SALE",
  Disposal: "DISPOSAL",
} as const;

export type ApiStockOutType = (typeof ApiStockOutType)[keyof typeof ApiStockOutType];

export const ApiStockTransactionType = {
  StockIn: "STOCK_IN",
  Sale: "SALE",
  Disposal: "DISPOSAL",
  StocktakeIncrease: "STOCKTAKE_INCREASE",
  StocktakeDecrease: "STOCKTAKE_DECREASE",
  SaleReversal: "SALE_REVERSAL",
} as const;

export type ApiStockTransactionType = (typeof ApiStockTransactionType)[keyof typeof ApiStockTransactionType];

export const ApiStockTransactionRefType = {
  StockInNote: "STOCK_IN_NOTE",
  StockOutNote: "STOCK_OUT_NOTE",
  StocktakeNote: "STOCKTAKE_NOTE",
} as const;

export type ApiStockTransactionRefType = (typeof ApiStockTransactionRefType)[keyof typeof ApiStockTransactionRefType];

export interface ApiStockTransaction {
  refCode: string | null;
  createdByName: string | null;
  id: string;
  stockLotId: string;
  productId: string;
  transactionType: ApiStockTransactionType;
  quantityChange: number;
  balanceAfter: number;
  refType: ApiStockTransactionRefType;
  refId: string;
  createdBy: string | null;
  createdAt: string;
  /** Joined by the BE for the whole page; null when the product / lot row no longer exists. */
  productName: string | null;
  lotCode: string | null;
}

export const ApiStocktakeStatus = {
  Draft: "DRAFT",
  Assigned: "ASSIGNED",
  PendingReview: "PENDING_REVIEW",
  PendingDisposal: "PENDING_DISPOSAL",
  Completed: "COMPLETED",
  Cancelled: "CANCELLED",
} as const;

export type ApiStocktakeStatus = (typeof ApiStocktakeStatus)[keyof typeof ApiStocktakeStatus];

export interface ApiStockLot {
  lotId: string;
  productId: string;
  stockInNoteId: string;
  lotCode: string;
  initialQuantity: number;
  currentQuantity: number;
  unitCost: number;
  expiryDate: string | null;
  status: ApiLotStatus;
  createdAt: string;
  /** From `lots/search`, `expired-lots` and `expiring-lots` (BE StockLotResponse); null when the product row no longer exists. */
  productName?: string | null;
}

// --- Stock in ---

export interface StockInItemRequest {
  productId: string;
  unitId: string;
  quantity: number;
  unitPrice: number;
  expiryDate?: string;
}

export interface StockInCreateRequest {
  supplierId: string;
  receiptDate?: string;
  paidAmount?: number;
  note?: string;
  items: StockInItemRequest[];
}

export type StockInUpdateRequest = StockInCreateRequest;

export interface ApiStockInNote {
  noteId: string;
  code: string;
  supplierId: string;
  receiptDate: string;
  totalAmount: number;
  paidAmount: number;
  debtAmount: number;
  paymentStatus: ApiPaymentStatus | null;
  note: string | null;
  status: ApiNoteStatus;
  updatedAt: string;
  createdAt: string;
}

export interface ApiStockInItem {
  itemId: string;
  noteId: string;
  productId: string;
  unitId: string;
  quantity: number;
  conversionFactor: number;
  unitPrice: number;
  totalPrice: number;
  expiryDate: string | null;
}

export interface ApiStockInDetail {
  note: ApiStockInNote;
  items: ApiStockInItem[];
}

// --- Stock out ---

export interface StockOutItemRequest {
  productId: string;
  unitId: string;
  lotId?: string;
  quantity: number;
}

export interface StockOutCreateRequest {
  type: ApiStockOutType;
  referenceOrderId?: string;
  note?: string;
  items: StockOutItemRequest[];
}

export interface ApiStockOutNote {
  createdBy: string | null;
  approvedBy: string | null;
  approvedAt: string | null;
  startedBy: string | null;
  startedAt: string | null;
  completedAt: string | null;
  rejectionReason: string | null;
  stocktakeNoteId: string | null;
  noteId: string;
  code: string;
  type: ApiStockOutType;
  referenceOrderId: string | null;
  totalCost: number;
  note: string | null;
  status: ApiNoteStatus;
  updatedAt: string;
  createdAt: string;
}

export interface ApiStockOutItem {
  /** Set when this item was generated from a stocktake's damaged quantity. */
  stocktakeItemId: string | null;
  itemId: string;
  noteId: string;
  productId: string;
  lotId: string | null;
  unitId: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface ApiStockOutDetail {
  createdByName: string | null;
  approvedByName: string | null;
  note: ApiStockOutNote;
  items: ApiStockOutItem[];
}

// --- Stocktake ---

export interface StocktakeCreateRequest {
  productIds: string[];
  handleBy?: string;
}

export interface CountedLot {
  itemId: string;
  actualQuantity: number;
  damagedQuantity: number;
  damageReason?: string;
  reason?: string;
  note?: string;
}

export interface CountedProduct {
  productId: string;
  lots: CountedLot[];
}

export interface StocktakeCountRequest {
  products: CountedProduct[];
}

export interface ApiStocktakeNote {
  noteId: string;
  code: string;
  stocktakeDate: string;
  handleBy: string | null;
  createdBy: string | null;
  status: ApiStocktakeStatus;
  countsSubmittedAt: string | null;
  reviewRequired: boolean | null;
  /** User id of the MANAGER who approved/returned the counts. */
  reviewedBy: string | null;
  reviewedAt: string | null;
  reviewReturnReason: string | null;
  updatedAt: string;
  createdAt: string;
  /** Full names of `handleBy` / `createdBy` / `reviewedBy` (BE StocktakeNoteResponse); null when not set or the user is gone. */
  handleByName: string | null;
  createdByName: string | null;
  reviewedByName: string | null;
}

export interface ApiStocktakeItem {
  itemId: string;
  noteId: string;
  productId: string;
  lotId: string;
  systemQuantity: number;
  actualQuantity: number | null;
  damagedQuantity: number | null;
  goodQuantity: number | null;
  damageReason: string | null;
  diffQuantity: number | null;
  unitCost: number;
  costAmount: number | null;
  reason: string | null;
  note: string | null;
  createdAt: string;
  /** From BE StocktakeItemResponse; null when the lot / product row no longer exists. */
  lotCode: string | null;
  productName: string | null;
}

export interface ApiStocktakeProductLots {
  productId: string;
  lots: ApiStocktakeItem[];
}

export interface ApiStocktakeDetail {
  pendingDisposalCode: string | null;
  note: ApiStocktakeNote;
  products: ApiStocktakeProductLots[];
}
