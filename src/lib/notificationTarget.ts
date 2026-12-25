import { ROUTES } from "@/config/routes";
import { recipeCommentService } from "@/services/recipeCommentService";
import { recipeRatingService } from "@/services/recipeRatingService";
import type { ApiNotification, UserRole } from "@/types";

/**
 * Where clicking a notification should take the signed-in user. `null` when there is no page for
 * it (no `refId`, or a type this role has no page for); `"missing"` when its comment/rating can no
 * longer be loaded (deleted).
 *
 * `refId` is the id of the `refType` object (BE `NotificationEventListener`): orderId,
 * requestQuoteId, productId, supportRequestId, commentId, ratingId, and recipeId for RECIPE_VIDEO. Comment/rating
 * ids are looked up to find their recipe, so this may hit the API.
 */
export async function resolveNotificationTarget(
  notification: ApiNotification,
  role: UserRole | undefined,
): Promise<string | "missing" | null> {
  const { refType, refId } = notification;
  if (!refId || !role) return null;
  const isManager = role === "MANAGER";
  const isStaff = role === "STAFF";
  const isBaker = role === "BAKER_STAFF";

  switch (refType) {
    case "ORDER":
      if (isManager) return `${ROUTES.MANAGER.orders}?order=${encodeURIComponent(refId)}`;
      if (isStaff) return `${ROUTES.STAFF.orders}?order=${encodeURIComponent(refId)}`;
      return null;
    case "REQUEST_QUOTE":
      if (isManager) return `${ROUTES.MANAGER.requestQuotes}?quote=${encodeURIComponent(refId)}`;
      if (isStaff) return `${ROUTES.STAFF.requestQuotes}?quote=${encodeURIComponent(refId)}`;
      return null;
    case "PRODUCT":
      // PRODUCT notifications are low-stock alerts: follow up from inventory, not the product editor.
      // The manager page opens on the "Lô hàng" tab; the product filter lives on "Tổng quan tồn kho".
      if (isManager) return `${ROUTES.MANAGER.inventory}?tab=overview&product=${encodeURIComponent(refId)}`;
      if (isStaff) return `${ROUTES.STAFF.inventory}?product=${encodeURIComponent(refId)}`;
      return null;
    case "SUPPORT_REQUEST":
      return isManager ? `${ROUTES.MANAGER.supportRequests}?request=${encodeURIComponent(refId)}` : null;
    case "COMMENT":
    case "RATING": {
      if (!isBaker) return null;
      try {
        const { recipeId } =
          refType === "COMMENT" ? await recipeCommentService.get(refId) : await recipeRatingService.get(refId);
        return recipeId ? ROUTES.BAKERSTAFF.recipeDetail(recipeId) : "missing";
      } catch {
        return "missing";
      }
    }
    case "RECIPE_VIDEO":
      return isBaker ? ROUTES.BAKERSTAFF.recipeDetail(refId) : null;
    default:
      return null;
  }
}

/** Same rules as {@link resolveNotificationTarget}, without the API lookup: whether clicking has a page to open (to show an affordance). */
export function hasNotificationTarget(notification: ApiNotification, role: UserRole | undefined): boolean {
  if (!notification.refId || !role) return false;
  switch (notification.refType) {
    case "ORDER":
    case "REQUEST_QUOTE":
    case "PRODUCT":
      return role === "MANAGER" || role === "STAFF";
    case "SUPPORT_REQUEST":
      return role === "MANAGER";
    case "COMMENT":
    case "RATING":
    case "RECIPE_VIDEO":
      return role === "BAKER_STAFF";
    default:
      return false;
  }
}

export const NOTIFICATION_TARGET_MISSING = "Nội dung của thông báo này không còn tồn tại.";
