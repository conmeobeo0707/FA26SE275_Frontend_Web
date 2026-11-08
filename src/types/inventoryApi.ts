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

export const ApiStocktakeStatus = {
  Draft: "DRAFT",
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
}

export interface ApiStockTransaction {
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
}

// --- Supplier payments ---

export interface SupplierPaymentAllocationRequest {
  stockInNoteId: string;
  amount: number;
}

export interface SupplierPaymentCreateRequest {
  amount: number;
  details: SupplierPaymentAllocationRequest[];
}

export interface ApiSupplierPayment {
  id: string;
  code: string;
  supplierId: string;
  amount: number;
  createdAt: string;
  createdBy: string | null;
}

export interface ApiSupplierPaymentAllocation {
  id: string;
  stockInNoteId: string;
  stockInNoteCode: string | null;
  amount: number;
}

export interface ApiSupplierPaymentDetail {
  payment: ApiSupplierPayment;
  details: ApiSupplierPaymentAllocation[];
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
  updatedAt: string;
  createdAt: string;
}

export interface ApiStocktakeItem {
  itemId: string;
  noteId: string;
  productId: string;
  lotId: string;
  systemQuantity: number;
  actualQuantity: number | null;
  diffQuantity: number | null;
  unitCost: number;
  costAmount: number | null;
  reason: string | null;
  note: string | null;
  createdAt: string;
}

export interface ApiStocktakeProductLots {
  productId: string;
  lots: ApiStocktakeItem[];
}

export interface ApiStocktakeDetail {
  note: ApiStocktakeNote;
  products: ApiStocktakeProductLots[];
}
