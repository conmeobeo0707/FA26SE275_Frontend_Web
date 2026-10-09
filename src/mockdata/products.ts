import type { Category, Product } from "@/types";

export const mockCategories: Category[] = [
  { id: "cat-bread", name: "Bread" },
  { id: "cat-cake", name: "Cake" },
  { id: "cat-pastry", name: "Pastry" },
  { id: "cat-cookie", name: "Cookies" },
];

export const mockProducts: Product[] = [
  { id: "prod-1", name: "Sourdough Loaf", categoryId: "cat-bread", categoryName: "Bread", unit: "loaf", price: 55000, isActive: true, createdAt: "2025-01-10T00:00:00.000Z" },
  { id: "prod-2", name: "Chocolate Chip Cookie", categoryId: "cat-cookie", categoryName: "Cookies", unit: "piece", price: 15000, isActive: true, createdAt: "2025-01-12T00:00:00.000Z" },
  { id: "prod-3", name: "Croissant", categoryId: "cat-pastry", categoryName: "Pastry", unit: "piece", price: 25000, isActive: true, createdAt: "2025-01-15T00:00:00.000Z" },
  { id: "prod-4", name: "Vanilla Cupcake", categoryId: "cat-cake", categoryName: "Cake", unit: "piece", price: 20000, isActive: false, createdAt: "2025-02-01T00:00:00.000Z" },
];
