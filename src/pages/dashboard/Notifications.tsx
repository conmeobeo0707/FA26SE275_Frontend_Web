import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { format, isToday, isYesterday, parseISO } from "date-fns";
import { vi } from "date-fns/locale";
import { BellOff, CheckCheck, ChevronRight, Inbox, MailCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DataPagination } from "@/components/common/DataPagination";
import { IconCircle } from "@/components/common/IconCircle";
import { PageHeader } from "@/components/common/PageHeader";
import { useAuth } from "@/hooks/useAuth";
import { notificationIcon, useOpenNotification } from "@/hooks/useOpenNotification";
import { useUrlPage, useUrlState } from "@/hooks/useUrlState";
import { formatDateTime, formatRelativeTime } from "@/lib/format";
import { hasNotificationTarget } from "@/lib/notificationTarget";
import { cn } from "@/lib/utils";
import { notificationService } from "@/services/notificationService";
import { useNotificationStore } from "@/stores/notificationStore";
import type { ApiNotification, NotificationRefType } from "@/types";
import { LIST_PAGE_SIZE } from "@/lib/pagination";

type ReadTab = "all" | "unread" | "read";
const TAB_VALUES: readonly ReadTab[] = ["all", "unread", "read"];

/** `read` query param of `GET /notifications` for each tab. */
const READ_FILTER: Record<ReadTab, boolean | undefined> = { all: undefined, unread: false, read: true };

const TYPE_LABEL: Record<NotificationRefType, string> = {
  ORDER: "Đơn hàng",
  REQUEST_QUOTE: "Đặt sỉ",
  PRODUCT: "Tồn kho",
  COMMENT: "Bình luận",
  RATING: "Đánh giá",
  RECIPE_VIDEO: "Video AI",
  SUPPORT_REQUEST: "Hỗ trợ",
};

const EMPTY_STATE: Record<ReadTab, { icon: typeof Inbox; title: string; description: string }> = {
  all: { icon: Inbox, title: "Chưa có thông báo nào", description: "Khi có hoạt động mới liên quan đến bạn, thông báo sẽ xuất hiện ở đây." },
  unread: { icon: MailCheck, title: "Bạn đã đọc hết thông báo", description: "Không còn thông báo nào cần xem." },
  read: { icon: BellOff, title: "Chưa có thông báo đã đọc", description: "Thông báo bạn đã mở sẽ được lưu ở đây." },
};

/** "Hôm nay" / "Hôm qua" / "Thứ Hai, 01/12/2026" — section heading for a server `LocalDateTime`. */
function dayLabel(createdAt: string): string {
  const date = parseISO(createdAt);
  if (isToday(date)) return "Hôm nay";
  if (isYesterday(date)) return "Hôm qua";
  const label = format(date, "EEEE, dd/MM/yyyy", { locale: vi });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

/** Consecutive notifications (already newest-first) bucketed by day, keeping order. */
function groupByDay(items: ApiNotification[]): { label: string; items: ApiNotification[] }[] {
  const groups: { label: string; items: ApiNotification[] }[] = [];
  for (const item of items) {
    const label = dayLabel(item.createdAt);
    const last = groups.at(-1);
    if (last?.label === label) last.items.push(item);
    else groups.push({ label, items: [item] });
  }
  return groups;
}

function NotificationListSkeleton() {
  return (
    <div className="divide-y">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="flex items-start gap-4 px-5 py-4">
          <Skeleton className="size-10 shrink-0 rounded-full" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-3.5 w-2/3" />
            <Skeleton className="h-3 w-24" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function Notifications() {
  const { user } = useAuth();
  const [tab, setTab] = useUrlState<ReadTab>("tab", "all", TAB_VALUES);
  const [page, setPage] = useUrlPage();

  const [notifications, setNotifications] = useState<ApiNotification[]>([]);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const liveNotifications = useNotificationStore((state) => state.recent);
  const syncVersion = useNotificationStore((state) => state.syncVersion);
  const unreadCount = useNotificationStore((state) => state.unreadCount);
  const markAllReadInStore = useNotificationStore((state) => state.markAllRead);

  // Reload on tab/page change, after "mark all read", and after every socket (re)connect
  // (pushes missed while it was down are never re-sent).
  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    notificationService
      .list({ read: READ_FILTER[tab], page, size: LIST_PAGE_SIZE })
      .then((result) => {
        if (cancelled) return;
        setNotifications(result.content);
        setTotalElements(result.totalElements);
        setTotalPages(result.totalPages);
        setError(null);
        // Landed past the end (e.g. the last unread one on a page was just read elsewhere): go to the last page.
        if (result.content.length === 0 && page > 0 && result.totalPages > 0) setPage(result.totalPages - 1);
      })
      .catch(() => {
        if (!cancelled) setError("Không thể tải thông báo. Vui lòng thử lại.");
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [tab, page, syncVersion, reloadKey, setPage]);

  // Live pushes: only the first page of "all"/"unread" shows the newest items. Ids already in the
  // store when the page mounted are old news, so only react to ones that arrive afterwards.
  const seenLiveIds = useRef<Set<string> | null>(null);
  seenLiveIds.current ??= new Set(liveNotifications.map((item) => item.id));
  useEffect(() => {
    const seen = seenLiveIds.current!;
    const fresh = liveNotifications.filter((item) => !seen.has(item.id));
    fresh.forEach((item) => seen.add(item.id));
    if (fresh.length === 0 || page !== 0 || tab === "read") return;
    setNotifications((current) => {
      const existing = new Set(current.map((item) => item.id));
      const newOnes = fresh.filter((item) => !existing.has(item.id));
      return [...newOnes, ...current].slice(0, LIST_PAGE_SIZE);
    });
    setTotalElements((total) => total + fresh.length);
  }, [liveNotifications, page, tab]);

  const replaceItem = useCallback((updated: ApiNotification) => {
    setNotifications((current) => current.map((item) => (item.id === updated.id ? updated : item)));
  }, []);
  const openNotification = useOpenNotification(replaceItem);

  async function handleMarkAllRead() {
    try {
      await notificationService.markAllRead();
      markAllReadInStore();
      if (tab === "all") setNotifications((current) => current.map((item) => ({ ...item, read: true })));
      // On a filtered tab the set of rows changes: refetch.
      else setReloadKey((key) => key + 1);
    } catch {
      setError("Không thể đánh dấu tất cả thông báo đã đọc.");
    }
  }

  const groups = useMemo(() => groupByDay(notifications), [notifications]);
  const empty = EMPTY_STATE[tab];
  const rangeStart = page * LIST_PAGE_SIZE + 1;
  const rangeEnd = page * LIST_PAGE_SIZE + notifications.length;

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <PageHeader
        title="Thông báo"
        description={
          unreadCount > 0
            ? `Bạn có ${unreadCount} thông báo chưa đọc. Bấm vào thông báo để mở nội dung liên quan.`
            : "Bạn đã xem hết thông báo. Bấm vào thông báo để mở nội dung liên quan."
        }
        actions={
          unreadCount > 0 ? (
            <Button variant="outline" size="sm" onClick={handleMarkAllRead}>
              <CheckCheck className="h-4 w-4" />
              Đánh dấu tất cả đã đọc
            </Button>
          ) : undefined
        }
      />

      <Tabs
        value={tab}
        onValueChange={(value) => {
          setTab(value as ReadTab);
          setPage(0);
        }}
      >
        <TabsList>
          <TabsTrigger value="all">Tất cả</TabsTrigger>
          <TabsTrigger value="unread" className="gap-1.5">
            Chưa đọc
            {unreadCount > 0 && (
              <Badge className="h-5 min-w-5 justify-center rounded-full px-1.5 text-xs">
                {unreadCount > 99 ? "99+" : unreadCount}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="read">Đã đọc</TabsTrigger>
        </TabsList>
      </Tabs>

      {error && (
        <div className="flex items-center justify-between gap-4 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3">
          <p className="text-sm text-destructive">{error}</p>
          <Button variant="outline" size="sm" onClick={() => setReloadKey((key) => key + 1)}>
            Thử lại
          </Button>
        </div>
      )}

      <Card className="overflow-hidden py-0">
        <CardContent className="p-0">
          {isLoading && notifications.length === 0 ? (
            <NotificationListSkeleton />
          ) : notifications.length === 0 ? (
            <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
              <IconCircle icon={empty.icon} size="lg" tone="mutedPrimary" />
              <div className="space-y-1">
                <p className="font-medium">{empty.title}</p>
                <p className="text-sm text-muted-foreground">{empty.description}</p>
              </div>
            </div>
          ) : (
            <div className={cn("transition-opacity", isLoading && "pointer-events-none opacity-60")}>
              {groups.map((group) => (
                <section key={group.label} aria-label={group.label}>
                  <h2 className="border-b bg-muted/40 px-5 py-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    {group.label}
                  </h2>
                  <ul className="divide-y">
                    {group.items.map((notification) => {
                      const navigable = hasNotificationTarget(notification, user?.role);
                      return (
                        <li key={notification.id}>
                          <button
                            type="button"
                            onClick={() => openNotification(notification)}
                            className={cn(
                              "group relative flex w-full items-center gap-4 px-5 py-4 text-left transition-colors hover:bg-accent/15 focus-visible:bg-accent/15 focus-visible:outline-none",
                              !notification.read && "bg-primary/5",
                            )}
                          >
                            {/* Unread marker on the left edge: readable at a glance without relying on color alone (bold title too). */}
                            {!notification.read && (
                              <span aria-hidden className="absolute inset-y-0 left-0 w-1 bg-primary" />
                            )}
                            <IconCircle
                              icon={notificationIcon(notification.refType)}
                              size="md"
                              tone={notification.read ? "muted" : "primary"}
                            />
                            <div className="min-w-0 flex-1 space-y-1">
                              {/* Every line is single-line (truncated, full text on hover) so all rows share one height. */}
                              <div className="flex min-w-0 items-center gap-2">
                                <p
                                  className={cn("truncate text-sm", notification.read ? "font-medium" : "font-semibold")}
                                  title={notification.title}
                                >
                                  {notification.title}
                                </p>
                                {notification.refType && (
                                  <Badge variant="outline" className="h-5 shrink-0 px-1.5 text-[11px] font-normal text-muted-foreground">
                                    {TYPE_LABEL[notification.refType]}
                                  </Badge>
                                )}
                                {!notification.read && <span className="sr-only">(chưa đọc)</span>}
                              </div>
                              <p className="truncate text-sm text-muted-foreground" title={notification.content}>
                                {notification.content}
                              </p>
                              <p className="text-xs text-muted-foreground" title={formatDateTime(notification.createdAt)}>
                                {formatRelativeTime(notification.createdAt)}
                              </p>
                            </div>
                            {navigable && (
                              <ChevronRight
                                aria-hidden
                                className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground"
                              />
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {totalElements > 0 && (
        <div className="flex flex-col items-center gap-3 sm:flex-row sm:justify-between">
          <p className="text-sm text-muted-foreground">
            Hiển thị {rangeStart}–{rangeEnd} trong {totalElements} thông báo
          </p>
          <DataPagination
            page={page + 1}
            totalPages={totalPages}
            onPageChange={(p) => {
              setPage(p - 1);
              document.querySelector("main")?.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="mx-0 w-auto"
          />
        </div>
      )}
    </div>
  );
}
