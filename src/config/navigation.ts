import {
  LayoutDashboard,
  Users,
  UserCog,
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
  AlertTriangle,
  ChefHat,
  Sparkles,
  MessageSquare,
  Star,
  Settings,
  FileText,
  PackagePlus,
  Banknote,
  Layers,
  Carrot,
  BrainCircuit,
  GraduationCap,
  ChartNoAxesCombined,
  FileSpreadsheet,
} from "lucide-react";
import { ROUTES } from "./routes";
import type { NavigationItem, UserRole } from "@/types";

/**
 * Single source of truth for the dashboard sidebar. Each item declares
 * which roles can see it; `getNavigationForRole` filters this list rather
 * than maintaining four separate sidebar components.
 */
export const navigationItems: NavigationItem[] = [
  // Dashboard is role-prefixed (/admin/dashboard, /staff/dashboard, …) so the
  // URL and breadcrumb read correctly per role; one entry per role below.
  {
    label: "Bảng điều khiển",
    path: ROUTES.ADMIN.dashboard,
    icon: LayoutDashboard,
    roles: ["ADMIN"],
    end: true,
    section: "Tổng quan",
  },
  {
    label: "Bảng điều khiển",
    path: ROUTES.MANAGER.dashboard,
    icon: LayoutDashboard,
    roles: ["MANAGER"],
    end: true,
    section: "Tổng quan",
  },
  {
    label: "Bảng điều khiển",
    path: ROUTES.STAFF.dashboard,
    icon: LayoutDashboard,
    roles: ["STAFF"],
    end: true,
    section: "Tổng quan",
  },
  {
    label: "Bảng điều khiển",
    path: ROUTES.BAKERSTAFF.dashboard,
    icon: LayoutDashboard,
    roles: ["BAKER_STAFF"],
    end: true,
    section: "Tổng quan",
  },

  // Admin — order below is the sidebar display order within each section.
  {
    label: "Khách hàng",
    path: ROUTES.ADMIN.customers,
    icon: Users,
    roles: ["ADMIN"],
    section: "Quản lý",
  },
  {
    label: "Nhân viên",
    path: ROUTES.ADMIN.staff,
    icon: UserCog,
    roles: ["ADMIN"],
    section: "Quản lý",
  },
  {
    label: "Báo cáo",
    path: ROUTES.ADMIN.reports,
    icon: FileWarning,
    roles: ["ADMIN"],
    section: "Báo cáo & kiểm duyệt",
  },
  {
    label: "Kiểm duyệt AI",
    path: ROUTES.ADMIN.moderation,
    icon: ShieldAlert,
    roles: ["ADMIN"],
    section: "Báo cáo & kiểm duyệt",
  },
  {
    label: "Kho tri thức gợi ý",
    path: ROUTES.ADMIN.recommendationKnowledge,
    icon: BrainCircuit,
    roles: ["ADMIN"],
    section: "Gợi ý món ăn",
  },
  {
    label: "Huấn luyện model",
    path: ROUTES.ADMIN.recommendationTraining,
    icon: GraduationCap,
    roles: ["ADMIN"],
    section: "Gợi ý món ăn",
  },

  // Manager — order below is the sidebar display order within each section.
  {
    label: "Sản phẩm",
    path: ROUTES.MANAGER.products,
    icon: Package,
    roles: ["MANAGER"],
    section: "Sản phẩm",
  },
  {
    label: "Đơn hàng",
    path: ROUTES.MANAGER.orders,
    icon: ShoppingCart,
    roles: ["MANAGER"],
    section: "Đơn hàng",
  },
  {
    label: "Yêu cầu đặt sỉ",
    path: ROUTES.MANAGER.requestQuotes,
    icon: FileText,
    roles: ["MANAGER"],
    section: "Đơn hàng",
  },
  {
    label: "Phiếu thu",
    path: ROUTES.MANAGER.receiptVouchers,
    icon: Banknote,
    roles: ["MANAGER"],
    section: "Thu chi",
  },
  {
    label: "Phiếu chi",
    path: ROUTES.MANAGER.expenseVouchers,
    icon: Receipt,
    roles: ["MANAGER"],
    section: "Thu chi",
  },
  {
    label: "Dòng tiền",
    path: ROUTES.MANAGER.cashFlow,
    icon: Wallet,
    roles: ["MANAGER"],
    section: "Thu chi",
  },
  {
    label: "Báo cáo tài chính",
    path: ROUTES.MANAGER.financialReport,
    icon: ChartNoAxesCombined,
    roles: ["MANAGER"],
    section: "Thu chi",
  },
  {
    label: "Nhà cung cấp",
    path: ROUTES.MANAGER.suppliers,
    icon: Truck,
    roles: ["MANAGER"],
    section: "Nhà cung cấp & công nợ",
  },
  {
    label: "Công nợ nhà cung cấp",
    path: ROUTES.MANAGER.supplierDebt,
    icon: HandCoins,
    roles: ["MANAGER"],
    section: "Nhà cung cấp & công nợ",
  },
  {
    label: "Kho hàng",
    path: ROUTES.MANAGER.inventory,
    icon: Boxes,
    roles: ["MANAGER"],
    section: "Quản lý",
  },
  {
    label: "Kiểm kho",
    path: ROUTES.MANAGER.inventoryCheck,
    icon: ClipboardList,
    roles: ["MANAGER"],
    section: "Quản lý",
  },
  {
    label: "Phiếu xuất hủy",
    path: ROUTES.MANAGER.damagedGoods,
    icon: FileWarning,
    roles: ["MANAGER"],
    section: "Quản lý",
  },

  // Staff — order below is the sidebar display order within each section.
  {
    label: "Đơn hàng",
    path: ROUTES.STAFF.orders,
    icon: ShoppingCart,
    roles: ["STAFF"],
    section: "Đơn hàng",
  },
  {
    label: "Yêu cầu đặt sỉ",
    path: ROUTES.STAFF.requestQuotes,
    icon: FileText,
    roles: ["STAFF"],
    section: "Đơn hàng",
  },
  {
    label: "Phiếu thu",
    path: ROUTES.STAFF.receiptVouchers,
    icon: Banknote,
    roles: ["STAFF"],
    section: "Thu chi",
  },
  {
    label: "Phiếu chi",
    path: ROUTES.STAFF.expenseVouchers,
    icon: Receipt,
    roles: ["STAFF"],
    section: "Thu chi",
  },
  {
    label: "Phiếu nhập hàng",
    path: ROUTES.STAFF.purchaseReceipts,
    icon: PackagePlus,
    roles: ["STAFF"],
    section: "Nhập hàng & nhà cung cấp",
  },
  {
    label: "Nhà cung cấp",
    path: ROUTES.STAFF.suppliers,
    icon: Truck,
    roles: ["STAFF"],
    section: "Nhập hàng & nhà cung cấp",
  },
  {
    label: "Sản phẩm",
    path: ROUTES.STAFF.inventory,
    icon: Boxes,
    roles: ["STAFF"],
    section: "Quản lý",
  },
  {
    label: "Lô hàng",
    path: ROUTES.STAFF.batches,
    icon: Layers,
    roles: ["STAFF"],
    section: "Quản lý",
  },
  {
    label: "Kiểm kho",
    path: ROUTES.STAFF.inventoryCheck,
    icon: ClipboardList,
    roles: ["STAFF"],
    section: "Quản lý",
  },
  {
    label: "Phiếu xuất hủy",
    path: ROUTES.STAFF.damagedGoods,
    icon: AlertTriangle,
    roles: ["STAFF"],
    section: "Quản lý",
  },

  // Bakerstaff — order below is the sidebar display order within each section.
  {
    label: "Công thức",
    path: ROUTES.BAKERSTAFF.recipes,
    icon: ChefHat,
    roles: ["BAKER_STAFF"],
    section: "Công thức",
  },
  {
    label: "Video AI",
    path: ROUTES.BAKERSTAFF.aiVideo,
    icon: Sparkles,
    roles: ["BAKER_STAFF"],
    section: "Nội dung AI",
  },
  {
    label: "Bình luận",
    path: ROUTES.BAKERSTAFF.comments,
    icon: MessageSquare,
    roles: ["BAKER_STAFF"],
    section: "Tương tác khách hàng",
  },
  {
    label: "Đánh giá",
    path: ROUTES.BAKERSTAFF.ratings,
    icon: Star,
    roles: ["BAKER_STAFF"],
    section: "Tương tác khách hàng",
  },
  {
    label: "Danh mục nguyên liệu",
    path: ROUTES.BAKERSTAFF.ingredientCatalog,
    icon: Carrot,
    roles: ["BAKER_STAFF"],
    section: "Công thức",
  },

  {
    label: "Import công thức Excel",
    path: ROUTES.recipeImport,
    icon: FileSpreadsheet,
    roles: ["BAKER_STAFF"],
    section: "Công thức",
  },

  {
    label: "Cài đặt",
    path: ROUTES.settings,
    icon: Settings,
    roles: ["ADMIN", "MANAGER", "STAFF", "BAKER_STAFF"],
    section: "Hệ thống",
  },
];

export function getNavigationForRole(role: UserRole): NavigationItem[] {
  return navigationItems.filter((item) => item.roles.includes(role));
}
