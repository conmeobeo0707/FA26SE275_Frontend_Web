import type { ApiEnvelope, ApiNotification, MarkAllReadResponse, SpringPage, UnreadCountResponse } from "@/types";
import api from "./api";

export interface ListNotificationsParams {
  read?: boolean;
  page?: number;
  size?: number;
}

export const notificationService = {
  async list(params?: ListNotificationsParams): Promise<SpringPage<ApiNotification>> {
    const res = await api.get<ApiEnvelope<SpringPage<ApiNotification>>>("/api/v1/notifications", { params });
    return res.data.data;
  },

  async unreadCount(): Promise<UnreadCountResponse> {
    const res = await api.get<ApiEnvelope<UnreadCountResponse>>("/api/v1/notifications/unread-count");
    return res.data.data;
  },

  async get(id: string): Promise<ApiNotification> {
    const res = await api.get<ApiEnvelope<ApiNotification>>(`/api/v1/notifications/${id}`);
    return res.data.data;
  },

  async markRead(id: string): Promise<ApiNotification> {
    const res = await api.patch<ApiEnvelope<ApiNotification>>(`/api/v1/notifications/${id}/read`);
    return res.data.data;
  },

  async markAllRead(): Promise<MarkAllReadResponse> {
    const res = await api.patch<ApiEnvelope<MarkAllReadResponse>>("/api/v1/notifications/read-all");
    return res.data.data;
  },
};
