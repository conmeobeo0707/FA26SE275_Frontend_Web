import { useCallback, useEffect, useState } from "react";
import { Bell, CheckCheck, FileText, MessageCircle, Package, Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { IconCircle } from "@/components/common/IconCircle";
import { cn } from "@/lib/utils";
import { getApiErrorMessage } from "@/lib/apiError";
import { notificationService } from "@/services/notificationService";
import { useNotificationStore } from "@/stores/notificationStore";
import type { ApiNotification, NotificationRefType } from "@/types";

const ICONS: Record<NotificationRefType, typeof Bell> = {
  ORDER: Package,
  COMMENT: MessageCircle,
  RATING: Star,
  REQUEST_QUOTE: FileText,
};

const PAGE_SIZE = 50;

export function NotificationButton() {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<ApiNotification[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isMarkingAllRead, setIsMarkingAllRead] = useState(false);
  const [pendingReadIds, setPendingReadIds] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [unreadCountError, setUnreadCountError] = useState<string | null>(null);
  const unreadCount = useNotificationStore((state) => state.unreadCount);
  const setUnreadCount = useNotificationStore((state) => state.setUnreadCount);
  const liveNotifications = useNotificationStore((state) => state.recent);
  const decrementUnread = useNotificationStore((state) => state.decrementUnread);
  const markAllReadInStore = useNotificationStore((state) => state.markAllRead);

  const loadUnreadCount = useCallback(async () => {
    try {
      const { unreadCount: count } = await notificationService.unreadCount();
      setUnreadCount(count);
      setUnreadCountError(null);
    } catch (requestError) {
      setUnreadCountError(getApiErrorMessage(requestError, "Không thể tải số thông báo chưa đọc."));
    }
  }, [setUnreadCount]);

  const loadNotifications = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const page = await notificationService.list({ page: 0, size: PAGE_SIZE });
      const live = useNotificationStore.getState().recent;
      setNotifications(() => {
        const byId = new Map<string, ApiNotification>();
        for (const notification of page.content) {
          byId.set(notification.id, notification);
        }
        for (const notification of live) {
          if (!byId.has(notification.id)) byId.set(notification.id, notification);
        }
        return [...byId.values()].sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        );
      });
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, "Không thể tải thông báo."));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUnreadCount();
  }, [loadUnreadCount]);

  useEffect(() => {
    if (isOpen) void loadNotifications();
  }, [isOpen, loadNotifications]);

  useEffect(() => {
    if (liveNotifications.length === 0) return;
    setNotifications((current) => {
      const existingIds = new Set(current.map((item) => item.id));
      const newOnes = liveNotifications.filter((item) => !existingIds.has(item.id));
      return newOnes.length === 0 ? current : [...newOnes, ...current];
    });
  }, [liveNotifications]);

  async function handleMarkRead(notification: ApiNotification) {
    if (notification.read || pendingReadIds.has(notification.id)) return;
    setPendingReadIds((current) => new Set(current).add(notification.id));
    setError(null);
    try {
      const updated = await notificationService.markRead(notification.id);
      setNotifications((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      decrementUnread();
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, "Không thể đánh dấu thông báo đã đọc."));
    } finally {
      setPendingReadIds((current) => {
        const next = new Set(current);
        next.delete(notification.id);
        return next;
      });
    }
  }

  async function handleMarkAllRead() {
    setIsMarkingAllRead(true);
    setError(null);
    try {
      await notificationService.markAllRead();
      setNotifications((current) => current.map((item) => ({ ...item, read: true })));
      markAllReadInStore();
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, "Không thể đánh dấu tất cả thông báo đã đọc."));
    } finally {
      setIsMarkingAllRead(false);
    }
  }

  const hasUnreadNotifications =
    unreadCount > 0 || notifications.some((notification) => !notification.read);

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon-lg"
          className="relative size-11"
          aria-label={unreadCount > 0 ? `Thông báo, ${unreadCount} chưa đọc` : "Thông báo"}
        >
          <Bell className="h-6 w-6" />
          {unreadCount > 0 && (
            <span className="absolute right-1.5 top-1.5 flex h-2 w-2 rounded-full bg-primary" />
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        side="bottom"
        align="end"
        sideOffset={8}
        aria-labelledby="notification-popover-title"
        aria-describedby="notification-popover-description"
        className="flex max-h-[min(80vh,40rem)] w-[min(24rem,calc(100vw-2rem))] flex-col gap-0 overflow-hidden p-0"
      >
        <div className="border-b px-4 pb-3 pt-4">
          <h2 id="notification-popover-title" className="text-base font-semibold">
            Thông báo
          </h2>
          <p id="notification-popover-description" className="mt-1 text-sm text-muted-foreground">
            Cập nhật các hoạt động mới nhất trên tài khoản của bạn.
          </p>
        </div>
        <div className="flex min-h-12 items-center justify-end border-b px-4 py-2">
          {hasUnreadNotifications && (
            <Button
              variant="outline"
              size="sm"
              disabled={isMarkingAllRead}
              onClick={handleMarkAllRead}
            >
              <CheckCheck className="h-4 w-4" />
              {isMarkingAllRead ? "Đang cập nhật..." : "Đánh dấu tất cả đã đọc"}
            </Button>
          )}
        </div>
        {(error || unreadCountError) && (
          <div className="space-y-1 px-4 pt-3" role="alert">
            {error && <p className="text-sm text-destructive">{error}</p>}
            {unreadCountError && (
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm text-destructive">{unreadCountError}</p>
                <Button variant="outline" size="sm" onClick={() => void loadUnreadCount()}>
                  Thử lại
                </Button>
              </div>
            )}
          </div>
        )}
        <div className="min-h-0 flex-1 overflow-y-auto">
          {isLoading ? (
            <div className="space-y-4 p-6" role="status" aria-label="Đang tải thông báo">
              {[0, 1, 2].map((item) => (
                <div key={item} className="flex animate-pulse gap-3">
                  <div className="h-9 w-9 shrink-0 rounded-full bg-muted" />
                  <div className="flex-1 space-y-2 py-1">
                    <div className="h-4 w-2/5 rounded bg-muted" />
                    <div className="h-3 w-4/5 rounded bg-muted" />
                    <div className="h-3 w-1/4 rounded bg-muted" />
                  </div>
                </div>
              ))}
            </div>
          ) : notifications.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted-foreground">Chưa có thông báo nào.</p>
          ) : (
            <div className="divide-y">
              {notifications.map((notification) => {
                const Icon = ICONS[notification.refType] ?? Bell;
                const isPending = pendingReadIds.has(notification.id);
                return (
                  <button
                    key={notification.id}
                    type="button"
                    disabled={isPending}
                    onClick={() => void handleMarkRead(notification)}
                    className={cn(
                      "flex min-h-16 w-full items-start gap-3 p-4 text-left transition-colors hover:bg-muted/60 disabled:cursor-wait",
                      !notification.read && "bg-primary/5",
                    )}
                  >
                    <IconCircle icon={Icon} size="sm" tone="muted" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium">{notification.title}</p>
                        {!notification.read && (
                          <Badge variant="secondary" className="h-5 px-1.5 text-xs">
                            Mới
                          </Badge>
                        )}
                      </div>
                      <p className="mt-0.5 text-sm text-muted-foreground">{notification.content}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {new Date(notification.createdAt).toLocaleString("vi-VN")}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
