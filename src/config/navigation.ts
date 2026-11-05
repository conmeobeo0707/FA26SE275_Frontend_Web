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
    label: "Bảng điều khiển",
    path: ROUTES.dashboard,
    icon: LayoutDashboard,
    roles: ["ADMIN", "MANAGER", "STAFF", "BAKER_STAFF"],
    end: true,
  },

  // Admin
  { label: "Tài khoản", path: ROUTES.ADMIN.users, icon: Users, roles: ["ADMIN"] },
  { label: "Nhân viên", path: ROUTES.ADMIN.staff, icon: UserCog, roles: ["ADMIN"] },
  { label: "Cửa hàng", path: ROUTES.ADMIN.stores, icon: Store, roles: ["ADMIN"] },
  { label: "Báo cáo", path: ROUTES.ADMIN.reports, icon: FileWarning, roles: ["ADMIN"] },
  { label: "Kiểm duyệt AI", path: ROUTES.ADMIN.moderation, icon: ShieldAlert, roles: ["ADMIN"] },

  // Manager
  { label: "Sản phẩm", path: ROUTES.MANAGER.products, icon: Package, roles: ["MANAGER"] },
  { label: "Đơn hàng", path: ROUTES.MANAGER.orders, icon: ShoppingCart, roles: ["MANAGER"] },
  { label: "Yêu cầu báo giá", path: ROUTES.MANAGER.requestQuotes, icon: FileText, roles: ["MANAGER"] },
  { label: "Phiếu thu", path: ROUTES.MANAGER.receiptVouchers, icon: Banknote, roles: ["MANAGER"] },
  { label: "Thanh toán", path: ROUTES.MANAGER.payments, icon: Wallet, roles: ["MANAGER"] },
  { label: "Phiếu chi", path: ROUTES.MANAGER.expenseVouchers, icon: Receipt, roles: ["MANAGER"] },
  { label: "Dòng tiền", path: ROUTES.MANAGER.cashFlow, icon: Wallet, roles: ["MANAGER"] },
  { label: "Công nợ nhà cung cấp", path: ROUTES.MANAGER.supplierDebt, icon: HandCoins, roles: ["MANAGER"] },
  { label: "Nhà cung cấp", path: ROUTES.MANAGER.suppliers, icon: Truck, roles: ["MANAGER"] },
  { label: "Kho hàng", path: ROUTES.MANAGER.inventory, icon: Boxes, roles: ["MANAGER"] },
  { label: "Hao hụt", path: ROUTES.MANAGER.shrinkage, icon: AlertTriangle, roles: ["MANAGER"] },
  { label: "Hàng hư hỏng", path: ROUTES.MANAGER.damagedGoods, icon: FileWarning, roles: ["MANAGER"] },

  // Staff
  { label: "Đơn hàng", path: ROUTES.STAFF.orders, icon: ShoppingCart, roles: ["STAFF"] },
  { label: "Yêu cầu báo giá", path: ROUTES.STAFF.requestQuotes, icon: FileText, roles: ["STAFF"] },
  { label: "Phiếu thu", path: ROUTES.STAFF.receiptVouchers, icon: Banknote, roles: ["STAFF"] },
  { label: "Phiếu nhập hàng", path: ROUTES.STAFF.purchaseReceipts, icon: PackagePlus, roles: ["STAFF"] },
  { label: "Nhà cung cấp", path: ROUTES.STAFF.suppliers, icon: Truck, roles: ["STAFF"] },
  { label: "Kiểm kho", path: ROUTES.STAFF.inventoryCheck, icon: ClipboardList, roles: ["STAFF"] },
  { label: "Lô hàng", path: ROUTES.STAFF.batches, icon: Layers, roles: ["STAFF"] },
  { label: "Kho hàng", path: ROUTES.STAFF.inventory, icon: Boxes, roles: ["STAFF"] },
  { label: "Hàng hư hỏng", path: ROUTES.STAFF.damagedGoods, icon: AlertTriangle, roles: ["STAFF"] },

  // Bakerstaff
  { label: "Công thức", path: ROUTES.BAKERSTAFF.recipes, icon: ChefHat, roles: ["BAKER_STAFF"] },
  { label: "Tạo công thức", path: ROUTES.BAKERSTAFF.recipeCreate, icon: Upload, roles: ["BAKER_STAFF"] },
  { label: "Video AI", path: ROUTES.BAKERSTAFF.aiVideo, icon: Sparkles, roles: ["BAKER_STAFF"] },
  { label: "Bình luận", path: ROUTES.BAKERSTAFF.comments, icon: MessageSquare, roles: ["BAKER_STAFF"] },
  { label: "Đánh giá", path: ROUTES.BAKERSTAFF.ratings, icon: Star, roles: ["BAKER_STAFF"] },

  {
    label: "Cài đặt",
    path: ROUTES.settings,
    icon: Settings,
    roles: ["ADMIN", "MANAGER", "STAFF", "BAKER_STAFF"],
  },
];

export function getNavigationForRole(role: UserRole): NavigationItem[] {
  return navigationItems.filter((item) => item.roles.includes(role));
}
