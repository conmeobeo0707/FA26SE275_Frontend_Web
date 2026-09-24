import {
  LayoutDashboard,
  Users,
  UserCog,
  Store,
  ShieldAlert,
  FileWarning,
  LifeBuoy,
  ScanSearch,
  Package,
  Megaphone,
  BarChart3,
  TrendingUp,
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
    roles: ["admin", "staff", "store", "baker"],
    end: true,
  },

  // Admin
  { label: "Users", path: ROUTES.adminUsers, icon: Users, roles: ["admin"] },
  { label: "Staff", path: ROUTES.adminStaff, icon: UserCog, roles: ["admin"] },
  { label: "Stores", path: ROUTES.adminStores, icon: Store, roles: ["admin"] },
  { label: "Reports", path: ROUTES.adminReports, icon: FileWarning, roles: ["admin"] },
  { label: "AI Moderation", path: ROUTES.adminModeration, icon: ShieldAlert, roles: ["admin"] },

  // Staff
  { label: "Support", path: ROUTES.staffSupport, icon: LifeBuoy, roles: ["staff"] },
  { label: "Reports", path: ROUTES.staffReports, icon: FileWarning, roles: ["staff"] },
  { label: "Moderation", path: ROUTES.staffModeration, icon: ScanSearch, roles: ["staff"] },

  // Store
  { label: "Products", path: ROUTES.storeProducts, icon: Package, roles: ["store"] },
  { label: "Campaigns", path: ROUTES.storeCampaigns, icon: Megaphone, roles: ["store"] },
  { label: "Analytics", path: ROUTES.storeAnalytics, icon: BarChart3, roles: ["store"] },
  { label: "Demand Forecast", path: ROUTES.storeForecasting, icon: TrendingUp, roles: ["store"] },

  {
    label: "Settings",
    path: ROUTES.settings,
    icon: Settings,
    roles: ["admin", "staff", "store"],
  },
];

export function getNavigationForRole(role: UserRole): NavigationItem[] {
  return navigationItems.filter((item) => item.roles.includes(role));
}
