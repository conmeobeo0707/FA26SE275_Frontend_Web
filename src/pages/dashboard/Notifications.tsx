import { useEffect, useState } from "react";
import { Bell, CheckCheck, FileText, MessageCircle, Package, PackageMinus, Star, Video } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { IconCircle } from "@/components/common/IconCircle";
import { PageHeader } from "@/components/common/PageHeader";
import { formatRelativeTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { notificationService } from "@/services/notificationService";
import { useNotificationStore } from "@/stores/notificationStore";
import type { ApiNotification, NotificationRefType } from "@/types";

const ICONS: Record<NotificationRefType, typeof Bell> = {
  ORDER: Package,
  COMMENT: MessageCircle,
  RATING: Star,
  REQUEST_QUOTE: FileText,
  RECIPE_VIDEO: Video,
  PRODUCT: PackageMinus,
};

const PAGE_SIZE = 50;

export default function Notifications() {
  const [notifications, setNotifications] = useState<ApiNotification[]>([]);
  const [error, setError] = useState<string | null>(null);
  const liveNotifications = useNotificationStore((state) => state.recent);
  const decrementUnread = useNotificationStore((state) => state.decrementUnread);
  const markAllReadInStore = useNotificationStore((state) => state.markAllRead);

  useEffect(() => {
    let cancelled = false;
    notificationService
      .list({ size: PAGE_SIZE })
      .then((page) => {
        if (!cancelled) setNotifications(page.content);
      })
      .catch(() => {
        if (!cancelled) setError("Không thể tải thông báo. Vui lòng thử lại.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Prepend anything that arrived live over the WebSocket while this page
  // is open, so it shows up without a refetch.
  useEffect(() => {
    if (liveNotifications.length === 0) return;
    setNotifications((current) => {
      const existingIds = new Set(current.map((item) => item.id));
      const newOnes = liveNotifications.filter((item) => !existingIds.has(item.id));
      return newOnes.length === 0 ? current : [...newOnes, ...current];
    });
  }, [liveNotifications]);

  const unreadCount = notifications.filter((notification) => !notification.read).length;

  async function handleMarkRead(notification: ApiNotification) {
    if (notification.read) return;
    try {
      const updated = await notificationService.markRead(notification.id);
      setNotifications((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      decrementUnread();
    } catch {
      setError("Không thể đánh dấu thông báo đã đọc.");
    }
  }

  async function handleMarkAllRead() {
    try {
      await notificationService.markAllRead();
      setNotifications((current) => current.map((item) => ({ ...item, read: true })));
      markAllReadInStore();
    } catch {
      setError("Không thể đánh dấu tất cả thông báo đã đọc.");
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Thông báo"
        description="Cập nhật các hoạt động mới nhất trên tài khoản của bạn."
        actions={
          unreadCount > 0 ? (
            <Button variant="outline" size="sm" onClick={handleMarkAllRead}>
              <CheckCheck className="h-4 w-4" />
              Đánh dấu tất cả đã đọc
            </Button>
          ) : undefined
        }
      />
      {error && <p className="text-sm text-destructive">{error}</p>}
      <Card>
        <CardContent className="divide-y p-0">
          {notifications.length === 0 && (
            <p className="p-4 text-sm text-muted-foreground">Chưa có thông báo nào.</p>
          )}
          {notifications.map((notification) => {
            const Icon = ICONS[notification.refType] ?? Bell;
            return (
              <button
                key={notification.id}
                type="button"
                onClick={() => handleMarkRead(notification)}
                className={cn(
                  "flex w-full items-start gap-3 p-4 text-left",
                  !notification.read && "bg-primary/5",
                )}
              >
                <IconCircle icon={Icon} size="sm" tone="muted" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium">{notification.title}</p>
                    {!notification.read && (
                      <Badge variant="secondary" className="h-4 px-1.5 text-xs">
                        Mới
                      </Badge>
                    )}
                  </div>
                  <p className="mt-0.5 text-sm text-muted-foreground">{notification.content}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {formatRelativeTime(notification.createdAt)}
                  </p>
                </div>
              </button>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
