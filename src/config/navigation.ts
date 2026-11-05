import {
  LayoutDashboard,
  Users,
  UserCog,
  Store,
  ShieldAlert,
  FileWarning,
  Package,
  ShoppingCart,
  Wallet,
  Receipt,
  HandCoins,
  Truck,
  Boxes,
  ClipboardList,
  Layers,
  AlertTriangle,
  ChefHat,
  Upload,
  Sparkles,
  MessageSquare,
  Star,
  Settings,
  FileText,
  PackagePlus,
  Banknote,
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
  { label: "Orders", path: ROUTES.MANAGER.orders, icon: ShoppingCart, roles: ["MANAGER"] },
  { label: "Request Quotes", path: ROUTES.MANAGER.requestQuotes, icon: FileText, roles: ["MANAGER"] },
  { label: "Receipt Vouchers", path: ROUTES.MANAGER.receiptVouchers, icon: Banknote, roles: ["MANAGER"] },
  { label: "Payments", path: ROUTES.MANAGER.payments, icon: Wallet, roles: ["MANAGER"] },
  { label: "Expense Vouchers", path: ROUTES.MANAGER.expenseVouchers, icon: Receipt, roles: ["MANAGER"] },
  { label: "Cash Flow", path: ROUTES.MANAGER.cashFlow, icon: Wallet, roles: ["MANAGER"] },
  { label: "Supplier Debt", path: ROUTES.MANAGER.supplierDebt, icon: HandCoins, roles: ["MANAGER"] },
  { label: "Suppliers", path: ROUTES.MANAGER.suppliers, icon: Truck, roles: ["MANAGER"] },
  { label: "Inventory", path: ROUTES.MANAGER.inventory, icon: Boxes, roles: ["MANAGER"] },
  { label: "Shrinkage", path: ROUTES.MANAGER.shrinkage, icon: AlertTriangle, roles: ["MANAGER"] },
  { label: "Damaged Goods", path: ROUTES.MANAGER.damagedGoods, icon: FileWarning, roles: ["MANAGER"] },

  // Staff
  { label: "Orders", path: ROUTES.STAFF.orders, icon: ShoppingCart, roles: ["STAFF"] },
  { label: "Request Quotes", path: ROUTES.STAFF.requestQuotes, icon: FileText, roles: ["STAFF"] },
  { label: "Receipt Vouchers", path: ROUTES.STAFF.receiptVouchers, icon: Banknote, roles: ["STAFF"] },
  { label: "Purchase Receipts", path: ROUTES.STAFF.purchaseReceipts, icon: PackagePlus, roles: ["STAFF"] },
  { label: "Suppliers", path: ROUTES.STAFF.suppliers, icon: Truck, roles: ["STAFF"] },
  { label: "Inventory Check", path: ROUTES.STAFF.inventoryCheck, icon: ClipboardList, roles: ["STAFF"] },
  { label: "Batches", path: ROUTES.STAFF.batches, icon: Layers, roles: ["STAFF"] },
  { label: "Inventory", path: ROUTES.STAFF.inventory, icon: Boxes, roles: ["STAFF"] },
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
