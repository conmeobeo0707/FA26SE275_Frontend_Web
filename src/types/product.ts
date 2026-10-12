import type { PaginatedResponse } from "./common";

export interface Category {
  id: string;
  name: string;
}

export interface CategoryCreateDTO {
  name: string;
}

export interface CategoryUpdateDTO {
  name?: string;
}

export interface Product {
  id: string;
  name: string;
  categoryId: string;
  categoryName: string;
  unit: string;
  price: number;
  imageUrl?: string;
  isActive: boolean;
  createdAt: string;
}

export interface ProductCreateDTO {
  name: string;
  categoryId: string;
  unit: string;
  price: number;
  imageUrl?: string;
  isActive?: boolean;
}

export interface ProductUpdateDTO {
  name?: string;
  categoryId?: string;
  unit?: string;
  price?: number;
  imageUrl?: string;
  isActive?: boolean;
}

export type ProductListResponse = PaginatedResponse<Product>;
export type CategoryListResponse = PaginatedResponse<Category>;
