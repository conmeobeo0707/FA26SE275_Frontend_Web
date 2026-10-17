import type { ApiEnvelope, ApiExpenseCategory, ExpenseCategoryRequest } from "@/types";
import api from "./api";

export const expenseCategoryService = {
  async list(): Promise<ApiExpenseCategory[]> {
    const res = await api.get<ApiEnvelope<ApiExpenseCategory[]>>("/api/v1/expense-categories");
    return res.data.data;
  },

  async create(payload: ExpenseCategoryRequest): Promise<ApiExpenseCategory> {
    const res = await api.post<ApiEnvelope<ApiExpenseCategory>>("/api/v1/expense-categories", payload);
    return res.data.data;
  },

  async update(id: string, payload: ExpenseCategoryRequest): Promise<ApiExpenseCategory> {
    const res = await api.put<ApiEnvelope<ApiExpenseCategory>>(`/api/v1/expense-categories/${id}`, payload);
    return res.data.data;
  },

  async remove(id: string): Promise<void> {
    await api.delete(`/api/v1/expense-categories/${id}`);
  },
};
