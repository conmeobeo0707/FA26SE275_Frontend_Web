import { useEffect, useState } from "react";
import { Bell, CheckCheck, MessageCircle, Package, Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeader } from "@/components/common/PageHeader";
import { cn } from "@/lib/utils";
import { notificationService } from "@/services/notificationService";
import type { ApiNotification, NotificationRefType } from "@/types";

const ICONS: Record<NotificationRefType, typeof Bell> = {
  ORDER: Package,
  COMMENT: MessageCircle,
  RATING: Star,
};

const PAGE_SIZE = 50;

export default function Notifications() {
  const [notifications, setNotifications] = useState<ApiNotification[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    notificationService
      .list({ size: PAGE_SIZE })
      .then((page) => {
        if (!cancelled) setNotifications(page.content);
      })
      .catch(() => {
        if (!cancelled) setError("Failed to load notifications. Please try again.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const unreadCount = notifications.filter((notification) => !notification.read).length;

  async function handleMarkRead(notification: ApiNotification) {
    if (notification.read) return;
    try {
      const updated = await notificationService.markRead(notification.id);
      setNotifications((current) => current.map((item) => (item.id === updated.id ? updated : item)));
    } catch {
      setError("Failed to mark notification as read.");
    }
  }

  async function handleMarkAllRead() {
    try {
      await notificationService.markAllRead();
      setNotifications((current) => current.map((item) => ({ ...item, read: true })));
    } catch {
      setError("Failed to mark all notifications as read.");
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Notifications"
        description="Stay up to date with activity on your account."
        actions={
          unreadCount > 0 ? (
            <Button variant="outline" size="sm" onClick={handleMarkAllRead}>
              <CheckCheck className="h-4 w-4" />
              Mark all as read
            </Button>
          ) : undefined
        }
      />
      {error && <p className="text-sm text-destructive">{error}</p>}
      <Card>
        <CardContent className="divide-y p-0">
          {notifications.length === 0 && (
            <p className="p-4 text-sm text-muted-foreground">No notifications yet.</p>
          )}
          {notifications.map((notification) => {
            const Icon = ICONS[notification.refType];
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
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
                  <Icon className="h-4.5 w-4.5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium">{notification.title}</p>
                    {!notification.read && (
                      <Badge variant="secondary" className="h-4 px-1.5 text-[10px]">
                        New
                      </Badge>
                    )}
                  </div>
                  <p className="mt-0.5 text-sm text-muted-foreground">{notification.content}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {new Date(notification.createdAt).toLocaleString()}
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
