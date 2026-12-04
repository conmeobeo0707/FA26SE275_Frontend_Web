import { useEffect, useRef, useState } from "react";
import axios from "axios";
import { Loader2, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/common/PageHeader";
import { useAuth } from "@/hooks/useAuth";
import { recipeApiService } from "@/services/recipeApiService";
import { recipeVideoService } from "@/services/recipeVideoService";
import { fetchAllPages } from "@/services/pageParams";
import { useNotificationStore } from "@/stores/notificationStore";
import { NotificationRefType, type ApiRecipeSummary } from "@/types";

type VideoStatus = "not_generated" | "processing" | "ready" | "timed_out";

const STATUS_VARIANT: Record<VideoStatus, "default" | "secondary" | "outline" | "destructive"> = {
  not_generated: "outline",
  processing: "secondary",
  ready: "default",
  timed_out: "destructive",
};

const STATUS_LABEL: Record<VideoStatus, string> = {
  not_generated: "Chưa tạo",
  processing: "Đang xử lý",
  ready: "Đã sẵn sàng",
  timed_out: "Quá thời gian chờ",
};

// The Shotstack render (`POST /api/v1/recipes/videos/render`) has no status-by-id lookup — its
// webhook attaches the finished video straight onto the recipe asynchronously, so "done" can only
// be observed by re-fetching the recipe until `videoUrl` shows up (or giving up after a timeout).
// There's no real progress percentage to show either way — just how long it's been waiting.
const POLL_INTERVAL_MS = 5000;
const POLL_TIMEOUT_MS = 10 * 60 * 1000;
const TICK_MS = 1000;

// Persists each in-flight render's start time so the elapsed timer survives a tab close/reopen
// or navigating away and back, instead of restarting from 0.
const PROCESSING_STORAGE_KEY = "aiVideoProcessingSince";

// `baselineUrl` is the recipe's `videoUrl` when the render started. A re-render ("Tạo lại") starts with
// the old video already attached, so "done" means `videoUrl` changed to something else — not merely
// that one exists. `null` = there was no video yet (or a legacy entry that only stored the start time).
interface StoredProcessing {
  startedAt: number;
  baselineUrl: string | null;
}

function readStoredProcessing(): Record<string, StoredProcessing> {
  try {
    const raw = localStorage.getItem(PROCESSING_STORAGE_KEY);
    const parsed: Record<string, number | StoredProcessing> = raw ? JSON.parse(raw) : {};
    const result: Record<string, StoredProcessing> = {};
    for (const [id, value] of Object.entries(parsed)) {
      result[id] = typeof value === "number" ? { startedAt: value, baselineUrl: null } : value;
    }
    return result;
  } catch {
    return {};
  }
}

function writeStoredProcessing(map: Record<string, StoredProcessing>) {
  try {
    if (Object.keys(map).length === 0) localStorage.removeItem(PROCESSING_STORAGE_KEY);
    else localStorage.setItem(PROCESSING_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors (private mode, quota, etc.) — timer just won't survive a reload
  }
}

export default function AIVideoGeneration() {
  const { user } = useAuth();
  const [recipes, setRecipes] = useState<ApiRecipeSummary[]>([]);
  // Restored synchronously from storage (not in an effect) so the first render already knows what is
  // in flight — otherwise the "sync to localStorage" effect below wipes the stored map on mount, and a
  // StrictMode remount (or any second pass) finds nothing to resume: the row would show "processing"
  // forever with no poll running to ever clear it.
  const [processingSince, setProcessingSince] = useState<Record<string, number>>(() => {
    const resumed: Record<string, number> = {};
    for (const [recipeId, { startedAt }] of Object.entries(readStoredProcessing())) {
      if (Date.now() - startedAt <= POLL_TIMEOUT_MS) resumed[recipeId] = startedAt;
    }
    return resumed;
  });
  const [timedOutIds, setTimedOutIds] = useState<Set<string>>(() => {
    const expired = new Set<string>();
    for (const [recipeId, { startedAt }] of Object.entries(readStoredProcessing())) {
      if (Date.now() - startedAt > POLL_TIMEOUT_MS) expired.add(recipeId);
    }
    return expired;
  });
  const [now, setNow] = useState(() => Date.now());
  const [error, setError] = useState<string | null>(null);
  const pollTimers = useRef<Record<string, ReturnType<typeof setInterval>>>({});
  const baselineUrls = useRef<Record<string, string | null>>(
    Object.fromEntries(Object.entries(readStoredProcessing()).map(([id, value]) => [id, value.baselineUrl])),
  );

  useEffect(() => {
    if (!user) return;
    fetchAllPages((params) => recipeApiService.search({ userId: user.id, ...params })).then(setRecipes);
  }, [user]);

  // Resume polling for renders that were already in flight before this tab was closed/navigated
  // away from, using their original start time. Cleanup clears the timers so a remount restarts them.
  useEffect(() => {
    const timers = pollTimers.current;
    for (const [recipeId, startedAt] of Object.entries(processingSince)) {
      pollUntilReady(recipeId, startedAt);
    }
    return () => {
      Object.values(timers).forEach(clearInterval);
      for (const key of Object.keys(timers)) delete timers[key];
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keeps localStorage in sync with whatever is currently processing, so a reload/reopen can
  // restore the right start times above.
  useEffect(() => {
    writeStoredProcessing(
      Object.fromEntries(
        Object.entries(processingSince).map(([id, startedAt]) => [id, { startedAt, baselineUrl: baselineUrls.current[id] ?? null }]),
      ),
    );
  }, [processingSince]);

  // Only tick a clock while something is actually processing — avoids a pointless re-render loop
  // once every video is either done or has timed out.
  useEffect(() => {
    if (Object.keys(processingSince).length === 0) return;
    const tick = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(tick);
  }, [processingSince]);

  function statusFor(recipe: ApiRecipeSummary): VideoStatus {
    if (processingSince[recipe.id]) return "processing";
    if (timedOutIds.has(recipe.id)) return "timed_out";
    return recipe.videoUrl ? "ready" : "not_generated";
  }

  function stopPolling(recipeId: string) {
    const timer = pollTimers.current[recipeId];
    if (timer) clearInterval(timer);
    delete pollTimers.current[recipeId];
    delete baselineUrls.current[recipeId];
    setProcessingSince((current) => {
      const next = { ...current };
      delete next[recipeId];
      return next;
    });
  }

  function pollUntilReady(recipeId: string, startedAt: number = Date.now()) {
    clearInterval(pollTimers.current[recipeId]);
    pollTimers.current[recipeId] = setInterval(async () => {
      if (Date.now() - startedAt > POLL_TIMEOUT_MS) {
        stopPolling(recipeId);
        setTimedOutIds((current) => new Set(current).add(recipeId));
        return;
      }
      try {
        const updated = await recipeApiService.get(recipeId);
        setRecipes((current) => current.map((recipe) => (recipe.id === recipeId ? { ...recipe, videoId: updated.videoId, videoUrl: updated.videoUrl } : recipe)));
        if (updated.videoUrl && updated.videoUrl !== (baselineUrls.current[recipeId] ?? null)) stopPolling(recipeId);
      } catch {
        // transient fetch error — keep polling until the timeout
      }
    }, POLL_INTERVAL_MS);
  }

  // The backend pushes a RECIPE_VIDEO notification when a render finishes or fails. React to it right
  // away instead of waiting for the next poll tick (or the 10-minute timeout, for a failed render).
  const liveNotifications = useNotificationStore((state) => state.recent);
  const handledNotificationIds = useRef<Set<string>>(new Set());

  useEffect(() => {
    for (const notification of liveNotifications) {
      if (notification.refType !== NotificationRefType.RecipeVideo) continue;
      if (handledNotificationIds.current.has(notification.id)) continue;
      const recipeId = notification.refId;
      if (!recipeId) continue;
      const startedAt = processingSince[recipeId];
      // Ignore notifications for renders we aren't tracking, or ones sent before the current render began.
      if (!startedAt || new Date(notification.createdAt).getTime() < startedAt - 60_000) continue;
      handledNotificationIds.current.add(notification.id);

      const baseline = baselineUrls.current[recipeId] ?? null;
      recipeApiService
        .get(recipeId)
        .then((updated) => {
          setRecipes((current) => current.map((recipe) => (recipe.id === recipeId ? { ...recipe, videoId: updated.videoId, videoUrl: updated.videoUrl } : recipe)));
          stopPolling(recipeId);
          if (!updated.videoUrl || updated.videoUrl === baseline) {
            setError("Tạo video AI thất bại. Vui lòng thử lại.");
          }
        })
        .catch(() => {
          // Couldn't refetch — let the regular polling pick the result up instead.
          handledNotificationIds.current.delete(notification.id);
        });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [liveNotifications]);

  async function handleGenerate(id: string) {
    setError(null);
    setTimedOutIds((current) => {
      const next = new Set(current);
      next.delete(id);
      return next;
    });
    const startedAt = Date.now();
    baselineUrls.current[id] = recipes.find((recipe) => recipe.id === id)?.videoUrl ?? null;
    setProcessingSince((current) => ({ ...current, [id]: startedAt }));
    try {
      await recipeVideoService.render(id);
      pollUntilReady(id, startedAt);
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 409) {
        // A render is already in progress server-side (e.g. from a previous page load) — this
        // isn't a failure, just means we didn't start a *new* one. Keep polling/showing it as
        // processing so the "Huỷ" button appears and the existing render can still finish or be cancelled.
        pollUntilReady(id, startedAt);
        return;
      }
      stopPolling(id);
      if (axios.isAxiosError(err)) {
        console.error("[AIVideoGeneration] render failed", err.response?.status, err.response?.data);
        const backendMessage =
          (err.response?.data as { message?: string } | undefined)?.message;
        setError(
          `Không thể bắt đầu tạo video (HTTP ${err.response?.status ?? "?"}): ${
            backendMessage ?? err.message
          }`,
        );
      } else {
        console.error("[AIVideoGeneration] render failed", err);
        setError("Không thể bắt đầu tạo video. Có thể video cho công thức này đang được tạo, hoặc đã có lỗi xảy ra.");
      }
    }
  }

  async function handleCancel(id: string) {
    setError(null);
    try {
      await recipeVideoService.cancel(id);
      stopPolling(id);
      setTimedOutIds((current) => {
        const next = new Set(current);
        next.delete(id);
        return next;
      });
    } catch {
      setError("Không thể huỷ — có thể video đã render xong hoặc đã bị huỷ trước đó rồi.");
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Tạo Video AI" description="Kích hoạt tạo video AI từ nội dung công thức của bạn và theo dõi trạng thái." />
      {error && <p className="text-sm text-destructive">{error}</p>}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Công thức</TableHead>
                <TableHead>Bước thực hiện</TableHead>
                <TableHead>Trạng thái video</TableHead>
                <TableHead>Video</TableHead>
                <TableHead className="text-right">Hành động</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recipes.map((recipe) => {
                const status = statusFor(recipe);
                const startedAt = processingSince[recipe.id];
                const elapsedSeconds = startedAt ? Math.floor((now - startedAt) / 1000) : null;
                return (
                  <TableRow key={recipe.id}>
                    <TableCell className="font-medium">{recipe.title}</TableCell>
                    <TableCell className="text-muted-foreground">{recipe.stepCount} bước</TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-1">
                        <Badge variant={STATUS_VARIANT[status]} className="w-fit capitalize">
                          {status === "processing" && <Loader2 className="size-3 animate-spin" />}
                          {STATUS_LABEL[status]}
                        </Badge>
                        {status === "processing" && elapsedSeconds !== null && (
                          <span className="text-xs text-muted-foreground">
                            Đã chờ {elapsedSeconds}s — không có % tiến trình thật, chỉ biết khi nào xong
                          </span>
                        )}
                        {status === "timed_out" && (
                          <span className="text-xs text-muted-foreground">
                            Có thể vẫn đang xử lý ở máy chủ — thử tải lại trang sau ít phút, hoặc bấm "Tạo lại"
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      {recipe.videoUrl ? (
                        <video src={recipe.videoUrl} controls className="h-24 w-40 rounded bg-black object-cover" />
                      ) : (
                        <span className="text-xs text-muted-foreground">Chưa có video</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        {(status === "processing" || status === "timed_out") && (
                          <Button variant="ghost" size="sm" onClick={() => handleCancel(recipe.id)}>
                            Huỷ
                          </Button>
                        )}
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={status === "processing"}
                          onClick={() => handleGenerate(recipe.id)}
                        >
                          <Sparkles className="h-4 w-4" />
                          {status === "ready" || status === "timed_out" ? "Tạo lại" : "Tạo"}
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
