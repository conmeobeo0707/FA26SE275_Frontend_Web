import { Bell } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { mockNotifications } from "@/mockdata/notifications";
import { ROUTES } from "@/config/routes";

export function NotificationButton() {
  const navigate = useNavigate();
  const unreadCount = mockNotifications.filter((notification) => !notification.read).length;

  return (
    <Button
      variant="ghost"
      size="icon"
      className="relative"
      aria-label="Notifications"
      onClick={() => navigate(ROUTES.notifications)}
    >
      <Bell className="h-5 w-5" />
      {unreadCount > 0 && (
        <span className="absolute right-1.5 top-1.5 flex h-2 w-2 rounded-full bg-primary" />
      )}
    </Button>
  );
}
