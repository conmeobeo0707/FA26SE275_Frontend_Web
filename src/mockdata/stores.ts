export interface MockStore {
  id: string;
  name: string;
  email: string;
  status: "active" | "pending" | "suspended";
  productCount: number;
  joinedAt: string;
}

export const mockStores: MockStore[] = [
  { id: "store-1", name: "Baking Supply Co.", email: "store@example.com", status: "active", productCount: 142, joinedAt: "2024-03-01" },
  { id: "store-2", name: "The Flour Mill", email: "contact@theflourmill.example", status: "active", productCount: 76, joinedAt: "2024-05-14" },
  { id: "store-3", name: "QuickBake Supplies", email: "hello@quickbake.example", status: "pending", productCount: 12, joinedAt: "2025-06-02" },
  { id: "store-4", name: "Sweet Essentials", email: "info@sweetessentials.example", status: "suspended", productCount: 34, joinedAt: "2024-11-20" },
];
