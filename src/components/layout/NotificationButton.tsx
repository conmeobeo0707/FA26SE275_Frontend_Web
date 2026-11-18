import { useEffect } from "react";
import { Bell } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { notificationService } from "@/services/notificationService";
import { useNotificationStore } from "@/stores/notificationStore";
import { ROUTES } from "@/config/routes";

export function NotificationButton() {
  const navigate = useNavigate();
  const unreadCount = useNotificationStore((state) => state.unreadCount);
  const setUnreadCount = useNotificationStore((state) => state.setUnreadCount);

  useEffect(() => {
    // Baseline from REST; live updates after this come from the WebSocket
    // push in notificationSocket.ts via the store.
    notificationService
      .unreadCount()
      .then(({ unreadCount: count }) => setUnreadCount(count))
      .catch(() => setUnreadCount(0));
  }, [setUnreadCount]);

  return (
    <Button
      variant="ghost"
      size="icon"
      className="relative"
      aria-label="Thông báo"
      onClick={() => navigate(ROUTES.notifications)}
    >
      <Bell className="h-5 w-5" />
      {unreadCount > 0 && (
        <span className="absolute right-1.5 top-1.5 flex h-2 w-2 rounded-full bg-primary" />
      )}
    </Button>
  );
}
