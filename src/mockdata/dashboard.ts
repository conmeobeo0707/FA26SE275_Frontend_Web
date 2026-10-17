import {
  Users,
  Store,
  ShieldAlert,
  UserCog,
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

export const mockAdminDashboard = {
  stats: [
    { label: "Total Users", value: "12,480", icon: Users, description: "Across all roles" },
    { label: "Active Managers", value: 86, icon: Store, description: "Running a bakery" },
    { label: "Staff Members", value: 14, icon: UserCog, description: "Shop & bakerstaff" },
    { label: "Pending Reports", value: 23, icon: ShieldAlert, description: "Awaiting review" },
  ] satisfies DashboardStat[],
  recentReports: [
    { id: "r1", subject: "Recipe: Spicy Banh Mi", reason: "Inappropriate image", status: "pending" },
    { id: "r2", subject: "Comment on Sourdough Bread", reason: "Spam link", status: "pending" },
    { id: "r3", subject: "Store: QuickBake Supplies", reason: "Misleading listing", status: "resolved" },
  ],
  recentUsers: [
    { id: "u1", name: "Minh Pham", role: "BAKER_STAFF", joinedAt: "2 hours ago" },
    { id: "u2", name: "The Flour Mill", role: "MANAGER", joinedAt: "5 hours ago" },
    { id: "u3", name: "Lisa Vu", role: "BAKER_STAFF", joinedAt: "1 day ago" },
  ],
  aiModerationOverview: [
    { id: "m1", item: "Recipe: Extreme Sugar Cake", action: "Auto-flagged", confidence: 0.92 },
    { id: "m2", item: "Comment on Croissants", action: "Auto-approved", confidence: 0.98 },
    { id: "m3", item: "Recipe image upload", action: "Under review", confidence: 0.61 },
  ],
};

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
    { label: "Orders today", value: 12, icon: ClipboardList, description: "Awaiting fulfillment" },
    { label: "Pending goods receipts", value: 1, icon: Truck, description: "Not yet confirmed" },
    { label: "Low stock items", value: 2, icon: AlertTriangle, description: "Below threshold" },
    { label: "Open stocktakes", value: 1, icon: Boxes, description: "In progress" },
  ] satisfies DashboardStat[],
  recentOrders: [
    { id: "o1", code: "ORD-1002", customer: "Minh Pham", status: "preparing" },
    { id: "o2", code: "ORD-1003", customer: "The Flour Mill", status: "pending" },
  ],
  lowStockAlerts: [
    { id: "a1", product: "Cocoa Powder", quantity: 8, threshold: 10 },
    { id: "a2", product: "Active Dry Yeast", quantity: 3, threshold: 5 },
  ],
};
