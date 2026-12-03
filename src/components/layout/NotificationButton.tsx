import { useEffect, useState } from "react";
import { Bell, CheckCheck, FileText, MessageCircle, Package, PackageMinus, Star, Video } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { IconCircle } from "@/components/common/IconCircle";
import { formatRelativeTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { notificationService } from "@/services/notificationService";
import { useNotificationStore } from "@/stores/notificationStore";
import { ROUTES } from "@/config/routes";
import type { ApiNotification, NotificationRefType } from "@/types";

const ICONS: Record<NotificationRefType, typeof Bell> = {
  ORDER: Package,
  COMMENT: MessageCircle,
  RATING: Star,
  REQUEST_QUOTE: FileText,
  RECIPE_VIDEO: Video,
  PRODUCT: PackageMinus,
};

const PREVIEW_SIZE = 8;

export function NotificationButton() {
  const navigate = useNavigate();
  const unreadCount = useNotificationStore((state) => state.unreadCount);
  const setUnreadCount = useNotificationStore((state) => state.setUnreadCount);
  const liveNotifications = useNotificationStore((state) => state.recent);
  const decrementUnread = useNotificationStore((state) => state.decrementUnread);
  const markAllReadInStore = useNotificationStore((state) => state.markAllRead);

  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<ApiNotification[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Baseline from REST; live updates after this come from the WebSocket
    // push in notificationSocket.ts via the store.
    notificationService
      .unreadCount()
      .then(({ unreadCount: count }) => setUnreadCount(count))
      .catch(() => setUnreadCount(0));
  }, [setUnreadCount]);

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

  async function handleItemClick(notification: ApiNotification) {
    if (!notification.read) {
      try {
        const updated = await notificationService.markRead(notification.id);
        setItems((current) => current.map((item) => (item.id === updated.id ? updated : item)));
        decrementUnread();
      } catch {
        // Ignore — the item still navigates even if marking as read failed.
      }
    }
    setOpen(false);
    navigate(ROUTES.notifications);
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
          {loading && <p className="p-4 text-sm text-muted-foreground">Đang tải...</p>}
          {!loading && items.length === 0 && (
            <p className="p-4 text-sm text-muted-foreground">Chưa có thông báo nào.</p>
          )}
          {!loading &&
            items.map((notification) => {
              const Icon = ICONS[notification.refType] ?? Bell;
              return (
                <button
                  key={notification.id}
                  type="button"
                  onClick={() => handleItemClick(notification)}
                  className={cn(
                    "flex w-full items-start gap-3 px-3 py-2 text-left transition-colors hover:bg-accent/15",
                    !notification.read && "bg-primary/5",
                  )}
                >
                  <IconCircle icon={Icon} size="sm" tone="muted" />
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p className="truncate text-sm font-medium">{notification.title}</p>
                    <p className="line-clamp-2 text-xs text-muted-foreground">{notification.content}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatRelativeTime(notification.createdAt)}
                    </p>
                  </div>
                  {!notification.read && (
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" />
                  )}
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
