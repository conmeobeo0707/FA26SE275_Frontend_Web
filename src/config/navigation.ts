import {
  LayoutDashboard,
  Users,
  UserCog,
  Store,
  ShieldAlert,
  FileWarning,
  Package,
  Tags,
  ShoppingCart,
  Wallet,
  Receipt,
  HandCoins,
  Truck,
  Boxes,
  ClipboardList,
  History,
  AlertTriangle,
  ChefHat,
  Upload,
  Sparkles,
  MessageSquare,
  Star,
  Settings,
} from "lucide-react";
import { ROUTES } from "./routes";
import type { NavigationItem, UserRole } from "@/types";

/**
 * Single source of truth for the dashboard sidebar. Each item declares
 * which roles can see it; `getNavigationForRole` filters this list rather
 * than maintaining four separate sidebar components.
 */
export const navigationItems: NavigationItem[] = [
  {
    label: "Dashboard",
    path: ROUTES.dashboard,
    icon: LayoutDashboard,
    roles: ["ADMIN", "MANAGER", "STAFF", "BAKER_STAFF"],
    end: true,
  },

  // Admin
  { label: "Users", path: ROUTES.ADMIN.users, icon: Users, roles: ["ADMIN"] },
  { label: "Staff", path: ROUTES.ADMIN.staff, icon: UserCog, roles: ["ADMIN"] },
  { label: "Stores", path: ROUTES.ADMIN.stores, icon: Store, roles: ["ADMIN"] },
  { label: "Reports", path: ROUTES.ADMIN.reports, icon: FileWarning, roles: ["ADMIN"] },
  { label: "AI Moderation", path: ROUTES.ADMIN.moderation, icon: ShieldAlert, roles: ["ADMIN"] },

  // Manager
  { label: "Products", path: ROUTES.MANAGER.products, icon: Package, roles: ["MANAGER"] },
  { label: "Product Categories", path: ROUTES.MANAGER.productCategories, icon: Tags, roles: ["MANAGER"] },
  { label: "Orders", path: ROUTES.MANAGER.orders, icon: ShoppingCart, roles: ["MANAGER"] },
  { label: "Payments", path: ROUTES.MANAGER.payments, icon: Wallet, roles: ["MANAGER"] },
  { label: "Expense Vouchers", path: ROUTES.MANAGER.expenseVouchers, icon: Receipt, roles: ["MANAGER"] },
  { label: "Cash Flow", path: ROUTES.MANAGER.cashFlow, icon: Wallet, roles: ["MANAGER"] },
  { label: "Supplier Debt", path: ROUTES.MANAGER.supplierDebt, icon: HandCoins, roles: ["MANAGER"] },
  { label: "Suppliers", path: ROUTES.MANAGER.suppliers, icon: Truck, roles: ["MANAGER"] },
  { label: "Inventory", path: ROUTES.MANAGER.inventory, icon: Boxes, roles: ["MANAGER"] },
  { label: "Purchase Receipts", path: ROUTES.MANAGER.purchaseReceipts, icon: Truck, roles: ["MANAGER"] },
  { label: "Inventory Check", path: ROUTES.MANAGER.inventoryCheck, icon: ClipboardList, roles: ["MANAGER"] },
  { label: "Stock Transaction History", path: ROUTES.MANAGER.stockTransactions, icon: History, roles: ["MANAGER"] },
  { label: "Damaged Goods", path: ROUTES.MANAGER.damagedGoods, icon: FileWarning, roles: ["MANAGER"] },

  // Staff
  { label: "Orders", path: ROUTES.STAFF.orders, icon: ShoppingCart, roles: ["STAFF"] },
  { label: "Purchase Receipts", path: ROUTES.STAFF.purchaseReceipts, icon: Truck, roles: ["STAFF"] },
  { label: "Suppliers", path: ROUTES.STAFF.suppliers, icon: Store, roles: ["STAFF"] },
  { label: "Inventory Check", path: ROUTES.STAFF.inventoryCheck, icon: ClipboardList, roles: ["STAFF"] },
  { label: "Stock Transaction History", path: ROUTES.STAFF.stockTransactions, icon: History, roles: ["STAFF"] },
  { label: "Inventory", path: ROUTES.STAFF.batches, icon: Boxes, roles: ["STAFF"] },
  { label: "Products", path: ROUTES.STAFF.inventory, icon: Package, roles: ["STAFF"] },
  { label: "Damaged Goods", path: ROUTES.STAFF.damagedGoods, icon: AlertTriangle, roles: ["STAFF"] },

  // Bakerstaff
  { label: "Recipes", path: ROUTES.BAKERSTAFF.recipes, icon: ChefHat, roles: ["BAKER_STAFF"] },
  { label: "Create Recipe", path: ROUTES.BAKERSTAFF.recipeCreate, icon: Upload, roles: ["BAKER_STAFF"] },
  { label: "AI Video", path: ROUTES.BAKERSTAFF.aiVideo, icon: Sparkles, roles: ["BAKER_STAFF"] },
  { label: "Comments", path: ROUTES.BAKERSTAFF.comments, icon: MessageSquare, roles: ["BAKER_STAFF"] },
  { label: "Ratings", path: ROUTES.BAKERSTAFF.ratings, icon: Star, roles: ["BAKER_STAFF"] },

  {
    label: "Settings",
    path: ROUTES.settings,
    icon: Settings,
    roles: ["ADMIN", "MANAGER", "STAFF", "BAKER_STAFF"],
  },
];

export function getNavigationForRole(role: UserRole): NavigationItem[] {
  return navigationItems.filter((item) => item.roles.includes(role));
}
