import type { Notification } from "@/types";

export const mockNotifications: Notification[] = [
  {
    id: "notif-1",
    title: "Welcome to the marketplace",
    message: "Your account has been set up successfully.",
    type: "success",
    read: false,
    createdAt: "2025-09-08T09:00:00.000Z",
  },
  {
    id: "notif-2",
    title: "New comment on your recipe",
    message: "Someone commented on \"Classic Sourdough Bread\".",
    type: "info",
    read: false,
    createdAt: "2025-09-09T14:30:00.000Z",
  },
  {
    id: "notif-3",
    title: "Recipe reported",
    message: "A recipe you follow was flagged for review.",
    type: "report",
    read: true,
    createdAt: "2025-09-10T11:15:00.000Z",
  },
  {
    id: "notif-4",
    title: "Weekly digest",
    message: "Check out this week's trending recipes and ingredients.",
    type: "info",
    read: true,
    createdAt: "2025-09-11T08:00:00.000Z",
  },
];
