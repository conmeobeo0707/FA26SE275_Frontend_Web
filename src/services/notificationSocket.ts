import { Client, type IMessage } from "@stomp/stompjs";
import SockJS from "sockjs-client";
import { toast } from "sonner";
import type { ApiNotification } from "@/types";
import { useNotificationStore } from "@/stores/notificationStore";
import { getAccessToken } from "./tokenStorage";

const WS_URL = `${import.meta.env.VITE_API_BASE_URL}/ws`;

let client: Client | null = null;

function handleNotification(message: IMessage) {
  const notification = JSON.parse(message.body) as ApiNotification;
  // BE pushes before the transaction commits, so `createdAt` can arrive null (BE_REQUESTS.md §9).
  notification.createdAt ??= new Date().toISOString();
  useNotificationStore.getState().receiveNotification(notification);
  toast(notification.title, { description: notification.content });
}

/** Opens (or re-authenticates) the realtime notification connection for the
 * current session. Safe to call repeatedly — e.g. after a token refresh — it
 * just restarts the connection with the new token. */
export function connectNotificationSocket(): void {
  const token = getAccessToken();
  if (!token) return;

  if (client) {
    client.connectHeaders = { Authorization: `Bearer ${token}` };
    if (!client.active) client.activate();
    return;
  }

  client = new Client({
    webSocketFactory: () => new SockJS(WS_URL),
    connectHeaders: { Authorization: `Bearer ${token}` },
    reconnectDelay: 5000,
    // Runs before every (re)connect. The BE rejects an expired token, and the one from sign-in may be long dead by then:
    // this call goes through the axios interceptor, which refreshes it if needed.
    beforeConnect: async (current) => {
      await useNotificationStore.getState().refreshUnreadCount();
      const latest = getAccessToken();
      if (latest) current.connectHeaders = { Authorization: `Bearer ${latest}` };
    },
    onConnect: () => {
      client?.subscribe("/user/queue/notifications", handleNotification);
      // The broker never replays pushes missed while disconnected: resync badge + open lists.
      useNotificationStore.getState().markSynced();
    },
  });
  client.activate();
  if (!visibilityListenerAdded) {
    document.addEventListener("visibilitychange", handleVisibilityChange);
    visibilityListenerAdded = true;
  }
}

let visibilityListenerAdded = false;

/** Back on the tab after it was hidden: the socket may have dropped in the meantime, fix the badge now. */
function handleVisibilityChange() {
  if (document.visibilityState === "visible" && client) {
    void useNotificationStore.getState().refreshUnreadCount();
  }
}

export function disconnectNotificationSocket(): void {
  client?.deactivate();
  client = null;
  document.removeEventListener("visibilitychange", handleVisibilityChange);
  visibilityListenerAdded = false;
  useNotificationStore.getState().reset();
}
