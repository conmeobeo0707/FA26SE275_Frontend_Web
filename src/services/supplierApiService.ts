import type {
  ApiEnvelope,
  ApiNoteStatus,
  ApiStockInNote,
  ApiSupplier,
  ApiSupplierDebtSummary,
  SpringPage,
  SupplierRequest,
} from "@/types";
import api from "./api";
import { toPageParams } from "./pageParams";

export interface ListSuppliersParams {
  keyword?: string;
  page?: number;
  size?: number;
  sort?: string;
}

async function fetchStockInHistoryPage(
  id: string,
  params?: { status?: ApiNoteStatus; page?: number; size?: number; sort?: string },
): Promise<SpringPage<ApiStockInNote>> {
  const { status, ...pageParams } = params ?? {};
  const res = await api.get<ApiEnvelope<SpringPage<ApiStockInNote>>>(`/api/suppliers/${id}/stock-in-notes`, {
    params: { status, ...toPageParams(pageParams) },
  });
  return res.data.data;
}

// Note: backend route is `/api/suppliers` — no `/v1`, and not nested under `/api/warehouse/`
// like the other 4 warehouse controllers.
export const supplierApiService = {
  /** Debt totals over all suppliers (MANAGER only). Backs the totals row of the supplier debt page. */
  async debtSummary(): Promise<ApiSupplierDebtSummary> {
    const res = await api.get<ApiEnvelope<ApiSupplierDebtSummary>>("/api/suppliers/debt-summary");
    return res.data.data;
  },

  async create(payload: SupplierRequest): Promise<ApiSupplier> {
    const res = await api.post<ApiEnvelope<ApiSupplier>>("/api/suppliers", payload);
    return res.data.data;
  },

  async update(id: string, payload: SupplierRequest): Promise<ApiSupplier> {
    const res = await api.put<ApiEnvelope<ApiSupplier>>(`/api/suppliers/${id}`, payload);
    return res.data.data;
  },

  async get(id: string): Promise<ApiSupplier> {
    const res = await api.get<ApiEnvelope<ApiSupplier>>(`/api/suppliers/${id}`);
    return res.data.data;
  },

  async stockInHistory(id: string, params?: { status?: ApiNoteStatus; page?: number; size?: number; sort?: string }): Promise<SpringPage<ApiStockInNote>> {
    return fetchStockInHistoryPage(id, params);
  },

  async stockInHistoryAll(id: string, params?: { status?: ApiNoteStatus; sort?: string }): Promise<ApiStockInNote[]> {
    const firstPage = await fetchStockInHistoryPage(id, { ...params, page: 0, size: 100 });
    if (firstPage.totalPages <= 1) return firstPage.content;
    const laterPages = await Promise.all(
      Array.from({ length: firstPage.totalPages - 1 }, (_, index) =>
        fetchStockInHistoryPage(id, { ...params, page: index + 1, size: 100 }),
      ),
    );
    return [firstPage, ...laterPages].flatMap((page) => page.content);
  },

  async list(params?: ListSuppliersParams): Promise<SpringPage<ApiSupplier>> {
    const { keyword, ...pageParams } = params ?? {};
    const res = await api.get<ApiEnvelope<SpringPage<ApiSupplier>>>("/api/suppliers", {
      params: { keyword, ...toPageParams(pageParams) },
    });
    return res.data.data;
  },

  async remove(id: string): Promise<void> {
    await api.delete(`/api/suppliers/${id}`);
  },
};
