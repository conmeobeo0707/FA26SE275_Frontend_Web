import { create } from "zustand";
import type { ApiNotification } from "@/types";
import { notificationService } from "@/services/notificationService";

interface NotificationState {
  unreadCount: number;
  recent: ApiNotification[];
  /** Bumped after every WebSocket (re)connect: pushes missed while it was down are never re-sent, so lists showing notifications reload when this changes. */
  syncVersion: number;
  setUnreadCount: (count: number) => void;
  /** Re-reads the badge from `GET /notifications/unread-count`; a failed call keeps the last value. */
  refreshUnreadCount: () => Promise<void>;
  receiveNotification: (notification: ApiNotification) => void;
  /** The socket (re)connected: resync the badge and tell open lists to reload. */
  markSynced: () => void;
  decrementUnread: () => void;
  markAllRead: () => void;
  reset: () => void;
}

const MAX_RECENT = 20;

export const useNotificationStore = create<NotificationState>((set, get) => ({
  unreadCount: 0,
  recent: [],
  syncVersion: 0,
  setUnreadCount: (count) => set({ unreadCount: count }),
  refreshUnreadCount: async () => {
    try {
      const { unreadCount } = await notificationService.unreadCount();
      set({ unreadCount });
    } catch {
      // Keep the last value; the next resync corrects it.
    }
  },
  receiveNotification: (notification) =>
    set((state) => {
      if (state.recent.some((item) => item.id === notification.id)) return state;
      return {
        unreadCount: notification.read ? state.unreadCount : state.unreadCount + 1,
        recent: [notification, ...state.recent].slice(0, MAX_RECENT),
      };
    }),
  markSynced: () => {
    set((state) => ({ syncVersion: state.syncVersion + 1 }));
    void get().refreshUnreadCount();
  },
  decrementUnread: () => set((state) => ({ unreadCount: Math.max(0, state.unreadCount - 1) })),
  markAllRead: () =>
    set((state) => ({ unreadCount: 0, recent: state.recent.map((item) => ({ ...item, read: true })) })),
  reset: () => set({ unreadCount: 0, recent: [], syncVersion: 0 }),
}));
