import { useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Bell, FileText, LifeBuoy, MessageCircle, Package, PackageMinus, Star, Video } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { NOTIFICATION_TARGET_MISSING, resolveNotificationTarget } from "@/lib/notificationTarget";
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
  SUPPORT_REQUEST: LifeBuoy,
};

export function notificationIcon(refType: NotificationRefType | null): typeof Bell {
  return (refType && ICONS[refType]) ?? Bell;
}

/**
 * Click handler shared by the bell popover and the notifications page: marks the notification
 * read (badge -1; a failure does not block opening), then opens what it refers to. It stays put
 * when there is no page for it, and says so when the comment/rating it points to is gone.
 *
 * `onMarkedRead` gets the updated notification so the caller can refresh its own list.
 * Resolves to `true` when it navigated away.
 */
export function useOpenNotification(onMarkedRead?: (updated: ApiNotification) => void) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const decrementUnread = useNotificationStore((state) => state.decrementUnread);

  return useCallback(
    async (notification: ApiNotification): Promise<boolean> => {
      if (!notification.read) {
        try {
          const updated = await notificationService.markRead(notification.id);
          onMarkedRead?.(updated);
          decrementUnread();
        } catch {
          // Still open the target; the next unread-count resync fixes the badge.
        }
      }
      const target = await resolveNotificationTarget(notification, user?.role);
      if (target === "missing") {
        toast.info(NOTIFICATION_TARGET_MISSING);
        return false;
      }
      // No page for it: purely informational, the click just marks it read.
      if (!target) return false;
      navigate(target);
      return true;
    },
    [navigate, user?.role, decrementUnread, onMarkedRead],
  );
}
