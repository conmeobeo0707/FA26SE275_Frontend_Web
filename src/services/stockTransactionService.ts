import type {
  ApiEnvelope,
  ApiStockTransaction,
  ApiStockTransactionRefType,
  ApiStockTransactionType,
  SpringPage,
} from "@/types";
import api from "./api";
import { toPageParams } from "./pageParams";

export interface ListStockTransactionsParams {
  productId?: string;
  stockLotId?: string;
  transactionType?: ApiStockTransactionType;
  refType?: ApiStockTransactionRefType;
  refId?: string;
  refCode?: string;
  from?: string;
  to?: string;
  page?: number;
  size?: number;
  sort?: string;
}

export const stockTransactionService = {
  async list(params?: ListStockTransactionsParams): Promise<SpringPage<ApiStockTransaction>> {
    const { page, size, sort, ...filters } = params ?? {};
    const response = await api.get<ApiEnvelope<SpringPage<ApiStockTransaction>>>(
      "/api/warehouse/stock-transactions",
      { params: { ...filters, ...toPageParams({ page, size, sort }) } },
    );
    return response.data.data;
  },
};
