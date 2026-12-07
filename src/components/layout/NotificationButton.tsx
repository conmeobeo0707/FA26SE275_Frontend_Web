import { useCallback, useEffect, useState } from "react";
import { Bell, CheckCheck } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { IconCircle } from "@/components/common/IconCircle";
import { formatDateTime, formatRelativeTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { notificationService } from "@/services/notificationService";
import { useNotificationStore } from "@/stores/notificationStore";
import { ROUTES } from "@/config/routes";
import { notificationIcon, useOpenNotification } from "@/hooks/useOpenNotification";
import type { ApiNotification } from "@/types";
import { LinesSkeleton } from "@/components/ui/skeleton-patterns"

const PREVIEW_SIZE = 8;

export function NotificationButton() {
  const navigate = useNavigate();
  const unreadCount = useNotificationStore((state) => state.unreadCount);
  const refreshUnreadCount = useNotificationStore((state) => state.refreshUnreadCount);
  const liveNotifications = useNotificationStore((state) => state.recent);
  const markAllReadInStore = useNotificationStore((state) => state.markAllRead);

  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<ApiNotification[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Baseline from REST; after this the WebSocket pushes keep it live, and every socket
    // (re)connect / return to the tab resyncs it (notificationSocket.ts).
    void refreshUnreadCount();
  }, [refreshUnreadCount]);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    notificationService
      .list({ size: PREVIEW_SIZE })
      .then((page) => setItems(page.content))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, [open]);

  // Prepend anything that arrived live over the WebSocket while this popover
  // is open, so it shows up without a refetch.
  useEffect(() => {
    if (liveNotifications.length === 0) return;
    setItems((current) => {
      const existingIds = new Set(current.map((item) => item.id));
      const newOnes = liveNotifications.filter((item) => !existingIds.has(item.id));
      return newOnes.length === 0 ? current : [...newOnes, ...current].slice(0, PREVIEW_SIZE);
    });
  }, [liveNotifications]);

  const replaceItem = useCallback((updated: ApiNotification) => {
    setItems((current) => current.map((item) => (item.id === updated.id ? updated : item)));
  }, []);
  const openNotification = useOpenNotification(replaceItem);

  async function handleItemClick(notification: ApiNotification) {
    if (await openNotification(notification)) setOpen(false);
  }

  async function handleMarkAllRead() {
    try {
      await notificationService.markAllRead();
      setItems((current) => current.map((item) => ({ ...item, read: true })));
      markAllReadInStore();
    } catch {
      // Silently ignore; unread count stays as-is so the user can retry.
    }
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label="Thông báo">
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <Badge
              variant="destructive"
              className="absolute -top-1 right-0 h-5 min-w-5 justify-center px-1"
            >
              {unreadCount > 99 ? "99+" : unreadCount}
            </Badge>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="flex items-baseline justify-between gap-4 px-3 py-2">
          <p className="text-sm font-semibold">Thông báo</p>
          {unreadCount > 0 && (
            <button
              type="button"
              className="flex items-center gap-1 text-xs font-medium text-primary hover:underline"
              onClick={handleMarkAllRead}
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Đánh dấu tất cả đã đọc
            </button>
          )}
        </div>
        <div className="h-px bg-border" />
        <div className="max-h-96 overflow-y-auto">
          {loading && <div className="p-4"><LinesSkeleton lines={3} className="h-12 w-full" /></div>}
          {!loading && items.length === 0 && (
            <p className="p-4 text-sm text-muted-foreground">Chưa có thông báo nào.</p>
          )}
          {!loading &&
            items.map((notification) => {
              const Icon = notificationIcon(notification.refType);
              return (
                <button
                  key={notification.id}
                  type="button"
                  onClick={() => handleItemClick(notification)}
                  className={cn(
                    "relative flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-accent/15 focus-visible:bg-accent/15 focus-visible:outline-none",
                    !notification.read && "bg-primary/5",
                  )}
                >
                  {/* Same unread cues as the notifications page: left bar, primary icon, bold title. */}
                  {!notification.read && <span aria-hidden className="absolute inset-y-0 left-0 w-1 bg-primary" />}
                  <IconCircle icon={Icon} size="sm" tone={notification.read ? "muted" : "primary"} />
                  {/* Every line is single-line (truncated, full text on hover) so all rows share one height. */}
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p
                      className={cn("truncate text-sm", notification.read ? "font-medium" : "font-semibold")}
                      title={notification.title}
                    >
                      {notification.title}
                      {!notification.read && <span className="sr-only"> (chưa đọc)</span>}
                    </p>
                    <p className="truncate text-xs text-muted-foreground" title={notification.content}>
                      {notification.content}
                    </p>
                    <p className="text-xs text-muted-foreground" title={formatDateTime(notification.createdAt)}>
                      {formatRelativeTime(notification.createdAt)}
                    </p>
                  </div>
                </button>
              );
            })}
        </div>
        <div className="h-px bg-border" />
        <button
          type="button"
          className="w-full px-3 py-2 text-center text-sm font-medium text-primary hover:underline"
          onClick={() => {
            setOpen(false);
            navigate(ROUTES.notifications);
          }}
        >
          Xem tất cả thông báo
        </button>
      </PopoverContent>
    </Popover>
  );
}
