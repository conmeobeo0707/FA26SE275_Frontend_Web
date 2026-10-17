import type { AddCartItemRequest, ApiEnvelope, Cart, UpdateCartItemQuantityRequest } from "@/types";
import api from "./api";

export const cartService = {
  async getCart(): Promise<Cart> {
    const res = await api.get<ApiEnvelope<Cart>>("/api/v1/carts");
    return res.data.data;
  },

  async addItem(payload: AddCartItemRequest): Promise<Cart> {
    const res = await api.post<ApiEnvelope<Cart>>("/api/v1/carts/items", payload);
    return res.data.data;
  },

  async updateItemQuantity(itemId: string, payload: UpdateCartItemQuantityRequest): Promise<Cart> {
    const res = await api.patch<ApiEnvelope<Cart>>(`/api/v1/carts/items/${itemId}`, payload);
    return res.data.data;
  },

  async removeItem(itemId: string): Promise<Cart> {
    const res = await api.delete<ApiEnvelope<Cart>>(`/api/v1/carts/items/${itemId}`);
    return res.data.data;
  },
};
