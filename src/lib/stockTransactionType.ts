import { ApiStockTransactionRefType, ApiStockTransactionType } from "@/types"
import type { StatusTone } from "@/lib/statusStyles"

export const STOCK_TRANSACTION_TYPE_LABEL = {
  [ApiStockTransactionType.StockIn]: "Nhập kho",
  [ApiStockTransactionType.Sale]: "Bán hàng",
  [ApiStockTransactionType.Disposal]: "Xuất hủy",
  [ApiStockTransactionType.StocktakeIncrease]: "Kiểm kê tăng",
  [ApiStockTransactionType.StocktakeDecrease]: "Kiểm kê giảm",
  [ApiStockTransactionType.SaleReversal]: "Hoàn kho đơn hủy",
} satisfies Record<ApiStockTransactionType, string>

export const STOCK_TRANSACTION_TYPE_TONE = {
  [ApiStockTransactionType.StockIn]: "success",
  [ApiStockTransactionType.Sale]: "info",
  [ApiStockTransactionType.Disposal]: "danger",
  [ApiStockTransactionType.StocktakeIncrease]: "active",
  [ApiStockTransactionType.StocktakeDecrease]: "warning",
  [ApiStockTransactionType.SaleReversal]: "progress",
} satisfies Record<ApiStockTransactionType, StatusTone>

export const STOCK_TRANSACTION_REF_LABEL = {
  [ApiStockTransactionRefType.StockInNote]: "Phiếu nhập",
  [ApiStockTransactionRefType.StockOutNote]: "Phiếu xuất",
  [ApiStockTransactionRefType.StocktakeNote]: "Phiếu kiểm kê",
} satisfies Record<ApiStockTransactionRefType, string>

export const STOCK_TRANSACTION_TYPES = Object.values(ApiStockTransactionType)

export const STOCK_TRANSACTION_REF_TYPES = Object.values(ApiStockTransactionRefType)
