export interface ApiProductCategory {
  productCategoryId: string;
  categoryName: string;
  createdAt: string;
}

export interface ProductCategoryRequest {
  categoryName: string;
}

export const ApiProductStatus = {
  Active: "ACTIVE",
  Inactive: "INACTIVE",
  Discontinue: "DISCONTINUE",
} as const;

export type ApiProductStatus = (typeof ApiProductStatus)[keyof typeof ApiProductStatus];

export interface ExpiryDiscountConfig {
  enabled: boolean;
  withinDays?: number | null;
  percent?: number | null;
}

export interface WholesaleDiscountTier {
  minBaseQuantity: number;
  discountPercent: number;
}

export interface ProductUnit {
  unitId: string;
  unitName: string;
  conversionFactor: number;
  base: boolean;
  sale?: boolean;
  sellingPrice: number;
  status?: ApiProductStatus;
  weightGram?: number;
  availableQuantity?: number;
  expiryDiscountQuantity?: number;
  expiryDiscountUnitPrice?: number | null;
}

export interface ProductUnitRequest {
  unitId?: string;
  unitName: string;
  conversionFactor: number;
  base: boolean;
  sale?: boolean;
  sellingPrice: number;
  status?: ApiProductStatus;
  weightGram?: number;
}

export interface ApiProduct {
  productId: string;
  sku: string;
  name: string;
  description?: string;
  categoryId?: string;
  imgUrl?: string;
  discountPercent?: number;
  wholesaleDiscountTiers?: WholesaleDiscountTier[];
  storageGuide?: string;
  minStock?: number;
  maxStock?: number;
  stockQuantity: number;
  saleableQuantity?: number;
  expiryDiscount?: ExpiryDiscountConfig;
  nearestSaleableExpiryDate?: string | null;
  expiryDiscountQuantity?: number;
  status: ApiProductStatus;
  brand?: string;
  combo: boolean;
  createdAt: string;
  updatedAt: string;
  units: ProductUnit[];
}

export interface ProductUpsertRequest {
  sku: string;
  name: string;
  description?: string;
  categoryId?: string;
  imgUrl?: string;
  discountPercent?: number;
  wholesaleDiscountTiers?: WholesaleDiscountTier[];
  expiryDiscount?: ExpiryDiscountConfig;
  storageGuide?: string;
  minStock?: number;
  maxStock?: number;
  status?: ApiProductStatus;
  brand?: string;
  combo?: boolean;
  units: ProductUnitRequest[];
  comboItems?: ComboItemRequest[];
}

export interface UnitPriceHistory {
  unitHistoryId: string;
  unitId: string;
  /** BE `UnitPriceHistoryResponse.updatedBy` is a bare user id, not an actor summary. */
  updatedBy: string | null;
  sellingPrice: number;
  createdAt: string;
}

export interface ComboItemRequest {
  productId: string;
  quantity: number;
}

export interface LowStockAlertSummary {
  lowStockProducts: number;
  notificationsSent: number;
}
