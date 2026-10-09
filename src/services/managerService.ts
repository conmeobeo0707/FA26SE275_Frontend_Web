import { mockProducts, mockCategories } from "@/mockdata/products";
import { mockOrders } from "@/mockdata/orders";
import { mockPayments, mockExpenseVouchers, mockCashFlow } from "@/mockdata/payments";
import { mockSuppliers, mockSupplierDebts } from "@/mockdata/suppliers";
import { mockInventoryItems, mockStockTransactions, mockWriteOffNotes } from "@/mockdata/inventory";
import type {
  CashFlow,
  Category,
  ExpenseVoucher,
  InventoryItem,
  Order,
  OrderStatus,
  Payment,
  Product,
  StockTransaction,
  Supplier,
  SupplierDebt,
  WriteOffNote,
} from "@/types";

/**
 * Mock manager service (products, orders, payments, expenses, suppliers,
 * inventory, shrinkage). Replace internals with real API calls once the
 * backend is available.
 */
export const managerService = {
  async listProducts(): Promise<Product[]> {
    return Promise.resolve(mockProducts);
  },
  async listCategories(): Promise<Category[]> {
    return Promise.resolve(mockCategories);
  },
  async createProduct(input: Omit<Product, "id" | "createdAt">): Promise<Product> {
    const product: Product = { ...input, id: `prod-${Date.now()}`, createdAt: new Date().toISOString() };
    mockProducts.push(product);
    return product;
  },
  async updateProduct(id: string, changes: Partial<Product>): Promise<Product> {
    const product = mockProducts.find((candidate) => candidate.id === id);
    if (!product) throw new Error("Product not found");
    Object.assign(product, changes);
    return product;
  },
  async deleteProduct(id: string): Promise<void> {
    const index = mockProducts.findIndex((candidate) => candidate.id === id);
    if (index !== -1) mockProducts.splice(index, 1);
  },

  async listOrders(): Promise<Order[]> {
    return Promise.resolve(mockOrders);
  },
  async getOrder(id: string): Promise<Order | undefined> {
    return Promise.resolve(mockOrders.find((order) => order.id === id));
  },
  async updateOrderStatus(id: string, status: OrderStatus): Promise<Order> {
    const order = mockOrders.find((candidate) => candidate.id === id);
    if (!order) throw new Error("Order not found");
    order.status = status;
    return order;
  },

  async listPayments(): Promise<Payment[]> {
    return Promise.resolve(mockPayments);
  },
  async getCashFlow(): Promise<CashFlow[]> {
    return Promise.resolve(mockCashFlow);
  },

  async listExpenseVouchers(): Promise<ExpenseVoucher[]> {
    return Promise.resolve(mockExpenseVouchers);
  },
  async createExpenseVoucher(input: Omit<ExpenseVoucher, "id" | "code" | "status" | "createdAt">): Promise<ExpenseVoucher> {
    const voucher: ExpenseVoucher = {
      ...input,
      id: `exp-${Date.now()}`,
      code: `EXP-${String(mockExpenseVouchers.length + 1).padStart(4, "0")}`,
      status: "active",
      createdAt: new Date().toISOString(),
    };
    mockExpenseVouchers.push(voucher);
    return voucher;
  },
  async cancelExpenseVoucher(id: string): Promise<void> {
    const voucher = mockExpenseVouchers.find((candidate) => candidate.id === id);
    if (voucher) voucher.status = "cancelled";
  },

  async listSuppliers(): Promise<Supplier[]> {
    return Promise.resolve(mockSuppliers);
  },
  async listSupplierDebts(): Promise<SupplierDebt[]> {
    return Promise.resolve(mockSupplierDebts);
  },

  async listInventory(): Promise<InventoryItem[]> {
    return Promise.resolve(mockInventoryItems);
  },
  async listStockTransactions(): Promise<StockTransaction[]> {
    return Promise.resolve(mockStockTransactions);
  },

  async listWriteOffNotes(): Promise<WriteOffNote[]> {
    return Promise.resolve(mockWriteOffNotes);
  },
};
