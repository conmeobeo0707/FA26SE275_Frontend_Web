export interface CartItem {
  id: string;
  productId: string;
  productName: string;
  imgUrl: string;
  uomId: string;
  unitName: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
  addedAt: string;
}

export interface Cart {
  id: string;
  items: CartItem[];
  totalItems: number;
  totalAmount: number;
}

export interface AddCartItemRequest {
  productId: string;
  uomId: string;
  quantity: number;
}

export interface UpdateCartItemQuantityRequest {
  quantity: number;
}
