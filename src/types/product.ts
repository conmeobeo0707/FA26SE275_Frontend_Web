export interface Category {
  id: string;
  name: string;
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
