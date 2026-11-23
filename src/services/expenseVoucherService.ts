import type {
  ApiEnvelope,
  ApiExpenseVoucher,
  CancelExpenseVoucherRequest,
  CreateExpenseVoucherRequest,
  ExpenseReport,
  ExpenseVoucherSummary,
  PageParams,
  SpringPage,
  UpdateExpenseVoucherRequest,
} from "@/types";
import api from "./api";
import { toPageParams } from "./pageParams";

export const expenseVoucherService = {
  async create(payload: CreateExpenseVoucherRequest): Promise<ApiExpenseVoucher> {
    const res = await api.post<ApiEnvelope<ApiExpenseVoucher>>("/api/v1/expense-vouchers", payload);
    return res.data.data;
  },

  async update(id: string, payload: UpdateExpenseVoucherRequest): Promise<ApiExpenseVoucher> {
    const res = await api.put<ApiEnvelope<ApiExpenseVoucher>>(`/api/v1/expense-vouchers/${id}`, payload);
    return res.data.data;
  },

  async cancel(id: string, payload?: CancelExpenseVoucherRequest): Promise<ApiExpenseVoucher> {
    const res = await api.patch<ApiEnvelope<ApiExpenseVoucher>>(`/api/v1/expense-vouchers/${id}/cancel`, payload);
    return res.data.data;
  },

  async get(id: string): Promise<ApiExpenseVoucher> {
    const res = await api.get<ApiEnvelope<ApiExpenseVoucher>>(`/api/v1/expense-vouchers/${id}`);
    return res.data.data;
  },

  async list(params?: PageParams): Promise<SpringPage<ApiExpenseVoucher>> {
    const res = await api.get<ApiEnvelope<SpringPage<ApiExpenseVoucher>>>("/api/v1/expense-vouchers", {
      params: toPageParams(params),
    });
    return res.data.data;
  },

  async report(month?: string, categoryId?: string): Promise<ExpenseReport> {
    const res = await api.get<ApiEnvelope<ExpenseReport>>("/api/v1/expense-vouchers/report", {
      params: { month, categoryId },
    });
    return res.data.data;
  },

  async reportDetail(
    month?: string,
    categoryId?: string,
    params?: PageParams,
  ): Promise<SpringPage<ApiExpenseVoucher>> {
    // Backend wraps each row as `{ response: ApiExpenseVoucher, staffName }` — unwrap it so
    // callers get the same flat shape as every other expense-voucher endpoint.
    const res = await api.get<ApiEnvelope<SpringPage<{ response: ApiExpenseVoucher; staffName: string | null }>>>(
      "/api/v1/expense-vouchers/report-detail",
      { params: { month, categoryId, ...toPageParams(params) } },
    );
    const page = res.data.data;
    return { ...page, content: page.content.map((row) => row.response) };
  },

  /** Stat-card snapshot for a period. `from` inclusive, `to` exclusive, both `yyyy-MM-dd`. See `EXPENSE_VOUCHER_SUMMARY_API_SPEC.md`. */
  async summary(from: string, to: string): Promise<ExpenseVoucherSummary> {
    const res = await api.get<ApiEnvelope<ExpenseVoucherSummary>>("/api/v1/expense-vouchers/summary", {
      params: { from, to },
    });
    return res.data.data;
  },
};
