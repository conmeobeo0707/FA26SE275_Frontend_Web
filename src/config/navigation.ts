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
<<<<<<< Updated upstream
    roles: ["admin", "staff", "store", "baker"],
=======
    roles: ["admin", "manager", "staff", "bakerstaff"],
>>>>>>> Stashed changes
    end: true,
  },

  // Admin
  { label: "Users", path: ROUTES.ADMIN.users, icon: Users, roles: ["admin"] },
  { label: "Staff", path: ROUTES.ADMIN.staff, icon: UserCog, roles: ["admin"] },
  { label: "Stores", path: ROUTES.ADMIN.stores, icon: Store, roles: ["admin"] },
  { label: "Reports", path: ROUTES.ADMIN.reports, icon: FileWarning, roles: ["admin"] },
  { label: "AI Moderation", path: ROUTES.ADMIN.moderation, icon: ShieldAlert, roles: ["admin"] },

<<<<<<< Updated upstream
  // Staff
  { label: "Support", path: ROUTES.staffSupport, icon: LifeBuoy, roles: ["staff"] },
  { label: "Reports", path: ROUTES.staffReports, icon: FileWarning, roles: ["staff"] },
  { label: "Moderation", path: ROUTES.staffModeration, icon: ScanSearch, roles: ["staff"] },
=======
  // Manager
  { label: "Products", path: ROUTES.MANAGER.products, icon: Package, roles: ["manager"] },
  { label: "Orders", path: ROUTES.MANAGER.orders, icon: ShoppingCart, roles: ["manager"] },
  { label: "Payments", path: ROUTES.MANAGER.payments, icon: Wallet, roles: ["manager"] },
  { label: "Expense Vouchers", path: ROUTES.MANAGER.expenseVouchers, icon: Receipt, roles: ["manager"] },
  { label: "Supplier Debt", path: ROUTES.MANAGER.supplierDebt, icon: HandCoins, roles: ["manager"] },
  { label: "Suppliers", path: ROUTES.MANAGER.suppliers, icon: Truck, roles: ["manager"] },
  { label: "Inventory", path: ROUTES.MANAGER.inventory, icon: Boxes, roles: ["manager"] },
  { label: "Shrinkage", path: ROUTES.MANAGER.shrinkage, icon: AlertTriangle, roles: ["manager"] },
>>>>>>> Stashed changes

  // Staff
  { label: "Orders", path: ROUTES.STAFF.orders, icon: ShoppingCart, roles: ["staff"] },
  { label: "Goods Receipts", path: ROUTES.STAFF.goodsReceipts, icon: Truck, roles: ["staff"] },
  { label: "Suppliers", path: ROUTES.STAFF.suppliers, icon: Store, roles: ["staff"] },
  { label: "Stocktaking", path: ROUTES.STAFF.stocktaking, icon: ClipboardList, roles: ["staff"] },
  { label: "Lots", path: ROUTES.STAFF.lots, icon: Layers, roles: ["staff"] },
  { label: "Inventory", path: ROUTES.STAFF.inventory, icon: Boxes, roles: ["staff"] },
  { label: "Shrinkage", path: ROUTES.STAFF.shrinkage, icon: AlertTriangle, roles: ["staff"] },

  // Bakerstaff
  { label: "Recipes", path: ROUTES.BAKERSTAFF.recipes, icon: ChefHat, roles: ["bakerstaff"] },
  { label: "Upload Recipe", path: ROUTES.BAKERSTAFF.recipeUpload, icon: Upload, roles: ["bakerstaff"] },
  { label: "AI Video", path: ROUTES.BAKERSTAFF.aiVideo, icon: Sparkles, roles: ["bakerstaff"] },
  { label: "Comments", path: ROUTES.BAKERSTAFF.comments, icon: MessageSquare, roles: ["bakerstaff"] },
  { label: "Ratings", path: ROUTES.BAKERSTAFF.ratings, icon: Star, roles: ["bakerstaff"] },

  {
    label: "Settings",
    path: ROUTES.settings,
    icon: Settings,
<<<<<<< Updated upstream
    roles: ["admin", "staff", "store"],
=======
    roles: ["admin", "manager", "staff", "bakerstaff"],
>>>>>>> Stashed changes
  },
];

export function getNavigationForRole(role: UserRole): NavigationItem[] {
  return navigationItems.filter((item) => item.roles.includes(role));
}
