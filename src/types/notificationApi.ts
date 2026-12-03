export const NotificationRefType = {
  Order: "ORDER",
  Comment: "COMMENT",
  Rating: "RATING",
  RequestQuote: "REQUEST_QUOTE",
  RecipeVideo: "RECIPE_VIDEO",
  Product: "PRODUCT",
} as const;

export type NotificationRefType = (typeof NotificationRefType)[keyof typeof NotificationRefType];

export interface ApiNotification {
  id: string;
  title: string;
  content: string;
  refType: NotificationRefType;
  refId: string;
  read: boolean;
  readAt?: string;
  createdAt: string;
}

export interface UnreadCountResponse {
  unreadCount: number;
}

export interface MarkAllReadResponse {
  updatedCount: number;
}
