import type { ApiEnvelope, ApiReceiptCategory, ReceiptCategoryRequest } from "@/types";
import api from "./api";

export const receiptCategoryService = {
  async create(payload: ReceiptCategoryRequest): Promise<ApiReceiptCategory> {
    const res = await api.post<ApiEnvelope<ApiReceiptCategory>>("/api/v1/receipt-categories", payload);
    return res.data.data;
  },

  async update(id: string, payload: ReceiptCategoryRequest): Promise<ApiReceiptCategory> {
    const res = await api.put<ApiEnvelope<ApiReceiptCategory>>(`/api/v1/receipt-categories/${id}`, payload);
    return res.data.data;
  },

  async remove(id: string): Promise<void> {
    await api.delete(`/api/v1/receipt-categories/${id}`);
  },

  async get(id: string): Promise<ApiReceiptCategory> {
    const res = await api.get<ApiEnvelope<ApiReceiptCategory>>(`/api/v1/receipt-categories/${id}`);
    return res.data.data;
  },

  async list(): Promise<ApiReceiptCategory[]> {
    const res = await api.get<ApiEnvelope<ApiReceiptCategory[]>>("/api/v1/receipt-categories");
    return res.data.data;
  },
};
