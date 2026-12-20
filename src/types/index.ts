import type { ComponentType } from "react";
import type { UserRole } from "./user";

export * from "./common";
export * from "./auth";
export * from "./user";
export * from "./recipe";
export * from "./product";
export * from "./inventory";
export * from "./supplier";
export * from "./order";
export * from "./payment";
export * from "./cart";
export * from "./hobby";
export * from "./allergen";
export * from "./customerProfile";
export * from "./adminAccount";
export * from "./adminCustomer";
export * from "./adminDashboard";
export * from "./expenseApi";
export * from "./notificationApi";
export * from "./wallet";
export * from "./media";
export * from "./catalogApi";
export * from "./recipeApi";
export * from "./orderApi";
export * from "./paymentApi";
export * from "./inventoryApi";
export * from "./supplierApi";
export * from "./receiptApi";
export * from "./shippingApi";
export * from "./supportApi";
export * from "./addressApi";
export * from "./quoteApi";
export * from "./recommendationApi";
export * from "./financialReportApi";
export * from "./voucherApi";
export * from "./loyaltyApi";
export * from "./roleDashboard";

export interface NavigationItem {
  label: string;
  path: string;
  icon: ComponentType<{ className?: string }>;
  roles: UserRole[];
  end?: boolean;
  /** Group heading this item renders under in roles that use a grouped sidebar. */
  section?: string;
}

export interface DashboardStat {
  label: string;
  value: string | number;
  icon: ComponentType<{ className?: string }>;
  description?: string;
  trend?: {
    value: string;
    direction: "up" | "down" | "neutral";
  };
}

export type NotificationType = "info" | "success" | "warning" | "report";

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: NotificationType;
  read: boolean;
  createdAt: string;
}
