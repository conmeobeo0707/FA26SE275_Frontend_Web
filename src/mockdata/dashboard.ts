import {
  ClipboardList,
  PackageSearch,
  Wallet,
  TrendingUp,
  ShoppingCart,
  Boxes,
  Truck,
  AlertTriangle,
} from "lucide-react";
import type { DashboardStat } from "@/types";

export const mockManagerDashboard = {
  stats: [
    { label: "Revenue (this month)", value: "21.0M ₫", icon: TrendingUp, description: "+12% vs last month" },
    { label: "Orders today", value: 18, icon: ShoppingCart, description: "3 pending" },
    { label: "Low stock items", value: 2, icon: PackageSearch, description: "Needs reordering" },
    { label: "Expenses (this month)", value: "9.0M ₫", icon: Wallet, description: "3 vouchers" },
  ] satisfies DashboardStat[],
  revenueByMonth: [
    { month: "Apr", revenue: 42000000 },
    { month: "May", revenue: 48000000 },
    { month: "Jun", revenue: 21000000 },
  ],
  orderSummary: [
    { status: "pending", count: 3 },
    { status: "preparing", count: 1 },
    { status: "completed", count: 14 },
  ],
  inventorySummary: [
    { category: "Ingredients", lowStock: 2, total: 4 },
  ],
  expenseSummary: [
    { category: "ingredients", amount: 450000 },
    { category: "utilities", amount: 1800000 },
  ],
};

export const mockStaffDashboard = {
  stats: [
    { label: "Đơn hàng hôm nay", value: 12, icon: ClipboardList, description: "Đang chờ xử lý" },
    { label: "Phiếu nhập đang chờ", value: 1, icon: Truck, description: "Chưa được xác nhận" },
    { label: "Mặt hàng sắp hết", value: 2, icon: AlertTriangle, description: "Dưới mức tối thiểu" },
    { label: "Kiểm kê đang mở", value: 1, icon: Boxes, description: "Đang thực hiện" },
  ] satisfies DashboardStat[],
  recentOrders: [
    { id: "o1", code: "ORD-1002", customer: "Minh Pham", status: "preparing" },
    { id: "o2", code: "ORD-1003", customer: "Nhà máy Bột Hoa Mai", status: "pending" },
  ],
  lowStockAlerts: [
    { id: "a1", product: "Bột Cacao", quantity: 8, threshold: 10 },
    { id: "a2", product: "Men Nở Khô", quantity: 3, threshold: 5 },
  ],
};
