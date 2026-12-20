export const NotificationRefType = {
  Order: "ORDER",
  Comment: "COMMENT",
  Rating: "RATING",
  RequestQuote: "REQUEST_QUOTE",
  RecipeVideo: "RECIPE_VIDEO",
  Product: "PRODUCT",
  SupportRequest: "SUPPORT_REQUEST",
} as const;

export type NotificationRefType = (typeof NotificationRefType)[keyof typeof NotificationRefType];

export interface ApiNotification {
  id: string;
  title: string;
  content: string;
  /** Either can be null (BE notification with nothing to open). */
  refType: NotificationRefType | null;
  refId: string | null;
  read: boolean;
  readAt: string | null;
  createdAt: string;
}

export interface UnreadCountResponse {
  unreadCount: number;
}

export interface MarkAllReadResponse {
  updatedCount: number;
}
