import { useEffect, useRef, useState } from "react";
import axios from "axios";
import { CakeSlice, Loader2, Sparkles, Trash2, Video } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/common/PageHeader";
import { useAuth } from "@/hooks/useAuth";
import { getRecipeErrorMessage } from "@/lib/apiError";
import { hasUnpublishedItems, recipeToRequest } from "@/lib/recipeRequest";
import { STATUS_TONE_CLASS } from "@/lib/statusStyles";
import { recipeApiService } from "@/services/recipeApiService";
import { recipeVideoService } from "@/services/recipeVideoService";
import { fetchAllPages } from "@/services/pageParams";
import { useNotificationStore } from "@/stores/notificationStore";
import { ApiRecipeStatus, NotificationRefType, type ApiRecipeSummary } from "@/types";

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

// Same labels/colors as MyRecipesPage, so a recipe's status reads the same on both pages. Shown here because
// re-rendering (or removing) the video of a PUBLISHED recipe changes what customers currently see.
const RECIPE_STATUS_LABEL: Record<ApiRecipeStatus, string> = { PUBLISHED: "Đã đăng", DRAFT: "Nháp", HIDDEN: "Ẩn", PERSONAL: "Cá nhân" };
const RECIPE_STATUS_CLASS: Record<ApiRecipeStatus, string> = {
  PUBLISHED: STATUS_TONE_CLASS.success,
  DRAFT: STATUS_TONE_CLASS.neutral,
  HIDDEN: STATUS_TONE_CLASS.warning,
  PERSONAL: STATUS_TONE_CLASS.info,
};

/** 45 → "45 giây", 60 → "1 phút", 75 → "1 phút 15 giây". */
function formatElapsed(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  if (minutes === 0) return `${seconds} giây`;
  if (seconds === 0) return `${minutes} phút`;
  return `${minutes} phút ${seconds} giây`;
}

type PendingConfirm = { kind: "generate" | "delete"; recipe: ApiRecipeSummary };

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
  // `pendingConfirm` is kept after the dialog closes (only `confirmOpen` flips) so its content doesn't fall
  // back to the default text during the close animation and flash an unrelated dialog.
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deletingIds, setDeletingIds] = useState<Set<string>>(() => new Set());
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

  // `PUT /recipes/{id}` is a full replace, so the video is removed by re-sending the complete recipe (fetched
  // fresh — a search summary lacks steps/ingredients/tools) with `videoId` left out; the BE then detaches it.
  async function handleDeleteVideo(id: string) {
    setError(null);
    setDeletingIds((current) => new Set(current).add(id));
    try {
      const full = await recipeApiService.get(id);
      if (hasUnpublishedItems(full)) {
        setError("Không thể xoá video: công thức còn nguyên liệu/dụng cụ chưa được duyệt. Hãy sửa công thức trước.");
        return;
      }
      const updated = await recipeApiService.update(id, recipeToRequest(full, { videoId: undefined }));
      setRecipes((current) => current.map((recipe) => (recipe.id === id ? { ...recipe, videoId: updated.videoId, videoUrl: updated.videoUrl } : recipe)));
      setTimedOutIds((current) => {
        const next = new Set(current);
        next.delete(id);
        return next;
      });
    } catch (err) {
      setError(getRecipeErrorMessage(err, "Không thể xoá video. Vui lòng thử lại."));
    } finally {
      setDeletingIds((current) => {
        const next = new Set(current);
        next.delete(id);
        return next;
      });
    }
  }

  function handleConfirm() {
    if (!pendingConfirm) return;
    const { kind, recipe } = pendingConfirm;
    setConfirmOpen(false);
    if (kind === "generate") handleGenerate(recipe.id);
    else handleDeleteVideo(recipe.id);
  }

  function askConfirm(kind: PendingConfirm["kind"], recipe: ApiRecipeSummary) {
    setPendingConfirm({ kind, recipe });
    setConfirmOpen(true);
  }

  const confirmRecipe = pendingConfirm?.recipe;
  const confirmIsPublished = confirmRecipe?.recipeStatus === ApiRecipeStatus.Published;
  const confirmIsRegenerate = pendingConfirm?.kind === "generate" && !!confirmRecipe?.videoUrl;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Tạo Video AI" description="Kích hoạt tạo video AI từ nội dung công thức của bạn và theo dõi trạng thái." />
      {error && <p className="text-sm text-destructive">{error}</p>}
      <Card className="overflow-hidden py-0">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Công thức</TableHead>
                <TableHead>Trạng thái công thức</TableHead>
                <TableHead>Số bước</TableHead>
                <TableHead>Trạng thái video</TableHead>
                <TableHead>Video</TableHead>
                <TableHead className="text-right">Hành động</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recipes.map((recipe) => {
                const status = statusFor(recipe);
                const startedAt = processingSince[recipe.id];
                const elapsedSeconds = startedAt ? Math.max(0, Math.floor((now - startedAt) / 1000)) : null;
                const recipeStatus = recipe.recipeStatus ?? ApiRecipeStatus.Draft;
                const cover = recipe.imageUrls?.[0];
                const isDeleting = deletingIds.has(recipe.id);
                return (
                  <TableRow key={recipe.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        {cover ? (
                          <img src={cover} alt="" className="size-12 shrink-0 rounded-md object-cover" />
                        ) : (
                          <div className="flex size-12 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                            <CakeSlice className="size-5" />
                          </div>
                        )}
                        <div className="flex min-w-0 max-w-64 flex-col">
                          <span className="truncate font-medium">{recipe.title}</span>
                          {recipe.description && (
                            <span className="truncate text-xs text-muted-foreground" title={recipe.description}>
                              {recipe.description}
                            </span>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge className={RECIPE_STATUS_CLASS[recipeStatus]}>{RECIPE_STATUS_LABEL[recipeStatus]}</Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{recipe.stepCount} bước</TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-1">
                        <Badge variant={STATUS_VARIANT[status]} className="w-fit">
                          {status === "processing" && <Loader2 className="size-3 animate-spin" />}
                          {STATUS_LABEL[status]}
                        </Badge>
                        {status === "processing" && elapsedSeconds !== null && (
                          <span className="text-xs text-muted-foreground">Đã chờ {formatElapsed(elapsedSeconds)}</span>
                        )}
                        {status === "timed_out" && (
                          <span className="text-xs text-muted-foreground">
                            Có thể vẫn đang xử lý ở máy chủ — thử tải lại trang sau ít phút, hoặc bấm "Tạo lại"
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="h-24 w-40 overflow-hidden rounded">
                        {recipe.videoUrl ? (
                          <video src={recipe.videoUrl} controls className="size-full bg-black object-cover" />
                        ) : (
                          <div className="flex size-full flex-col items-center justify-center gap-1 rounded border border-dashed bg-muted/40 text-muted-foreground">
                            {status === "processing" ? (
                              <Loader2 className="size-5 animate-spin" />
                            ) : (
                              <Video className="size-5" />
                            )}
                            <span className="text-xs">{status === "processing" ? "Đang tạo video" : "Chưa có video"}</span>
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        {(status === "processing" || status === "timed_out") && (
                          <Button variant="ghost" size="sm" onClick={() => handleCancel(recipe.id)}>
                            Huỷ
                          </Button>
                        )}
                        {recipe.videoUrl && status !== "processing" && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-destructive hover:text-destructive"
                            disabled={isDeleting}
                            onClick={() => askConfirm("delete", recipe)}
                          >
                            {isDeleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                            Xóa
                          </Button>
                        )}
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={status === "processing" || isDeleting}
                          onClick={() => askConfirm("generate", recipe)}
                        >
                          <Sparkles className="h-4 w-4" />
                          {recipe.videoUrl || status === "timed_out" ? "Tạo lại" : "Tạo"}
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

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pendingConfirm?.kind === "delete"
                ? `Xoá video của "${confirmRecipe?.title}"?`
                : confirmIsRegenerate
                  ? `Tạo lại video cho "${confirmRecipe?.title}"?`
                  : `Tạo video AI cho "${confirmRecipe?.title}"?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {pendingConfirm?.kind === "delete"
                ? "Video sẽ bị gỡ khỏi công thức và không thể khôi phục."
                : confirmIsRegenerate
                  ? "Video hiện tại sẽ được thay bằng video mới khi tạo xong."
                  : `Hệ thống sẽ dựng video từ ${confirmRecipe?.stepCount ?? 0} bước của công thức.`}{" "}
              {pendingConfirm?.kind === "delete"
                ? confirmIsPublished && "Công thức đã đăng — khách hàng sẽ không còn thấy video này."
                : confirmIsPublished
                  ? "Công thức đã đăng — khách hàng sẽ thấy video mới ngay khi tạo xong."
                  : "Quá trình thường mất vài phút, bạn có thể rời trang và quay lại sau."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Huỷ</AlertDialogCancel>
            <AlertDialogAction variant={pendingConfirm?.kind === "delete" ? "destructive" : "default"} onClick={handleConfirm}>
              {pendingConfirm?.kind === "delete" ? "Xoá video" : confirmIsRegenerate ? "Tạo lại" : "Tạo video"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
