import type { ComponentType } from "react";
import type { UserRole } from "./user";

export * from "./auth";
export * from "./user";
export * from "./recipe";

export interface NavigationItem {
  label: string;
  path: string;
  icon: ComponentType<{ className?: string }>;
  roles: UserRole[];
  end?: boolean;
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
