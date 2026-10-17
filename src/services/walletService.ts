import type { ApiEnvelope, Wallet } from "@/types";
import api from "./api";

export const walletService = {
  async getWallet(storeId: string): Promise<Wallet> {
    const res = await api.get<ApiEnvelope<Wallet>>(`/api/v1/wallet/${storeId}`);
    return res.data.data;
  },

  async createWallet(storeId: string): Promise<Wallet> {
    const res = await api.post<ApiEnvelope<Wallet>>(`/api/v1/wallet/${storeId}`);
    return res.data.data;
  },
};
