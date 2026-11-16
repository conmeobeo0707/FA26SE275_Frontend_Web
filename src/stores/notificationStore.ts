import { create } from "zustand";
import type { ApiNotification } from "@/types";

interface NotificationState {
  unreadCount: number;
  recent: ApiNotification[];
  setUnreadCount: (count: number) => void;
  receiveNotification: (notification: ApiNotification) => void;
  decrementUnread: () => void;
  markAllRead: () => void;
}

const MAX_RECENT = 20;

export const useNotificationStore = create<NotificationState>((set) => ({
  unreadCount: 0,
  recent: [],
  setUnreadCount: (count) => set({ unreadCount: count }),
  receiveNotification: (notification) =>
    set((state) => ({
      unreadCount: notification.read ? state.unreadCount : state.unreadCount + 1,
      recent: [notification, ...state.recent].slice(0, MAX_RECENT),
    })),
  decrementUnread: () => set((state) => ({ unreadCount: Math.max(0, state.unreadCount - 1) })),
  markAllRead: () => set({ unreadCount: 0 }),
}));
