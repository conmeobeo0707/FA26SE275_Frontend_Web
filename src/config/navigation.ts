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
    roles: ["admin", "manager", "staff", "bakerstaff"],
    end: true,
  },

  // Admin
  { label: "Users", path: ROUTES.ADMIN.users, icon: Users, roles: ["admin"] },
  { label: "Staff", path: ROUTES.ADMIN.staff, icon: UserCog, roles: ["admin"] },
  { label: "Stores", path: ROUTES.ADMIN.stores, icon: Store, roles: ["admin"] },
  { label: "Reports", path: ROUTES.ADMIN.reports, icon: FileWarning, roles: ["admin"] },
  { label: "AI Moderation", path: ROUTES.ADMIN.moderation, icon: ShieldAlert, roles: ["admin"] },

  // Manager
  { label: "Products", path: ROUTES.MANAGER.products, icon: Package, roles: ["manager"] },
  { label: "Orders", path: ROUTES.MANAGER.orders, icon: ShoppingCart, roles: ["manager"] },
  { label: "Payments", path: ROUTES.MANAGER.payments, icon: Wallet, roles: ["manager"] },
  { label: "Expense Vouchers", path: ROUTES.MANAGER.expenseVouchers, icon: Receipt, roles: ["manager"] },
  { label: "Cash Flow", path: ROUTES.MANAGER.cashFlow, icon: Wallet, roles: ["manager"] },
  { label: "Supplier Debt", path: ROUTES.MANAGER.supplierDebt, icon: HandCoins, roles: ["manager"] },
  { label: "Suppliers", path: ROUTES.MANAGER.suppliers, icon: Truck, roles: ["manager"] },
  { label: "Inventory", path: ROUTES.MANAGER.inventory, icon: Boxes, roles: ["manager"] },
  { label: "Shrinkage", path: ROUTES.MANAGER.shrinkage, icon: AlertTriangle, roles: ["manager"] },
  { label: "Damaged Goods", path: ROUTES.MANAGER.damagedGoods, icon: FileWarning, roles: ["manager"] },

  // Staff
  { label: "Orders", path: ROUTES.STAFF.orders, icon: ShoppingCart, roles: ["staff"] },
  { label: "Purchase Receipts", path: ROUTES.STAFF.purchaseReceipts, icon: Truck, roles: ["staff"] },
  { label: "Suppliers", path: ROUTES.STAFF.suppliers, icon: Store, roles: ["staff"] },
  { label: "Inventory Check", path: ROUTES.STAFF.inventoryCheck, icon: ClipboardList, roles: ["staff"] },
  { label: "Batches", path: ROUTES.STAFF.batches, icon: Layers, roles: ["staff"] },
  { label: "Inventory", path: ROUTES.STAFF.inventory, icon: Boxes, roles: ["staff"] },
  { label: "Damaged Goods", path: ROUTES.STAFF.damagedGoods, icon: AlertTriangle, roles: ["staff"] },

  // Bakerstaff
  { label: "Recipes", path: ROUTES.BAKERSTAFF.recipes, icon: ChefHat, roles: ["bakerstaff"] },
  { label: "Create Recipe", path: ROUTES.BAKERSTAFF.recipeCreate, icon: Upload, roles: ["bakerstaff"] },
  { label: "AI Video", path: ROUTES.BAKERSTAFF.aiVideo, icon: Sparkles, roles: ["bakerstaff"] },
  { label: "Comments", path: ROUTES.BAKERSTAFF.comments, icon: MessageSquare, roles: ["bakerstaff"] },
  { label: "Ratings", path: ROUTES.BAKERSTAFF.ratings, icon: Star, roles: ["bakerstaff"] },

  {
    label: "Settings",
    path: ROUTES.settings,
    icon: Settings,
    roles: ["admin", "manager", "staff", "bakerstaff"],
  },
];

export function getNavigationForRole(role: UserRole): NavigationItem[] {
  return navigationItems.filter((item) => item.roles.includes(role));
}
