import { useEffect, useRef, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import { CakeSlice, Clapperboard, Loader2, Sparkles, Trash2, Video } from "lucide-react";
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
import { ROUTES } from "@/config/routes";
import { useAuth } from "@/hooks/useAuth";
import { getApiErrorCode, getRecipeErrorMessage } from "@/lib/apiError";
import { hasUnpublishedItems, recipeToRequest } from "@/lib/recipeRequest";
import { RECIPE_STATUS_SOLID_CLASS } from "@/lib/statusStyles";
import { recipeApiService } from "@/services/recipeApiService";
import { recipeVideoService } from "@/services/recipeVideoService";
import { fetchAllPages } from "@/services/pageParams";
import { useNotificationStore } from "@/stores/notificationStore";
import { ApiRecipeStatus, NotificationRefType, type ApiRecipeSummary, type RecipeVideoRenderErrorCode, type RecipeVideoRenderResponse } from "@/types";

type VideoStatus = "not_generated" | "processing" | "ready" | "failed";

const STATUS_VARIANT: Record<VideoStatus, "default" | "secondary" | "outline" | "destructive"> = {
  not_generated: "outline",
  processing: "secondary",
  ready: "default",
  failed: "destructive",
};

const STATUS_LABEL: Record<VideoStatus, string> = {
  not_generated: "Chưa tạo",
  processing: "Đang xử lý",
  ready: "Đã sẵn sàng",
  failed: "Tạo thất bại",
};

// Same labels/colors as MyRecipesPage, so a recipe's status reads the same on both pages. Shown here because
// re-rendering (or removing) the video of a PUBLISHED recipe changes what customers currently see.
const RECIPE_STATUS_LABEL: Record<ApiRecipeStatus, string> = { PUBLISHED: "Đã đăng", DRAFT: "Nháp", HIDDEN: "Ẩn", PERSONAL: "Cá nhân" };
const RECIPE_STATUS_CLASS: Record<ApiRecipeStatus, string> = RECIPE_STATUS_SOLID_CLASS;

/** 45 → "45 giây", 60 → "1 phút", 75 → "1 phút 15 giây". */
function formatElapsed(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  if (minutes === 0) return `${seconds} giây`;
  if (seconds === 0) return `${minutes} phút`;
  return `${minutes} phút ${seconds} giây`;
}

type PendingConfirm = { kind: "generate" | "delete"; recipe: ApiRecipeSummary };

// A render runs in the background on the BE for up to ~45 minutes, so there is no client-side timeout: a row
// stays "processing" until the BE reports DONE or FAILED. Past SLOW_AFTER_MS the row says it is taking longer
// than usual and is checked less often.
const POLL_INTERVAL_MS = 10_000;
const SLOW_POLL_INTERVAL_MS = 60_000;
const SLOW_AFTER_MS = 60 * 60 * 1000;
const TICK_MS = 1000;

/** `errorCode` the BE sets when a render is cancelled (it has no separate status for that). */
const CANCELLED_CODE = "CANCELLED_BY_USER";

/** Why a render failed, by the BE `errorCode`. Cancelling is not a failure, so it has no text. */
const FAILURE_REASON: Partial<Record<RecipeVideoRenderErrorCode, string>> = {
  SCRIPT_GENERATION_FAILED: "AI viết kịch bản đang quá tải. Vui lòng tạo lại video sau ít phút.",
  RENDER_CREDIT_EXHAUSTED: "Dịch vụ tạo video đã hết hạn mức. Vui lòng liên hệ quản trị viên.",
  RENDER_QUEUE_FULL: "Đang có quá nhiều video chờ xử lý. Vui lòng thử lại sau ít phút.",
  RENDER_INTERRUPTED: "Quá trình tạo video bị gián đoạn. Vui lòng tạo lại.",
  RENDER_FAILED: "Không tạo được video. Vui lòng thử lại.",
};
const DEFAULT_FAILURE_REASON = "Vui lòng thử lại. Xem lý do trong mục thông báo (nếu có)";

/** A render being followed; the progress fields are missing until the first status response. */
interface ActiveRender extends Partial<Pick<RecipeVideoRenderResponse, "status" | "clipsFinished" | "clipsTotal">> {
  startedAt: number;
}

function progressLabel({ status, clipsFinished, clipsTotal }: ActiveRender): string {
  switch (status) {
    case "PLANNING":
      return "Đang viết kịch bản";
    case "GENERATING_CLIPS":
      return clipsTotal ? `Đang tạo clip ${clipsFinished ?? 0}/${clipsTotal}` : "Đang tạo clip";
    case "PROCESSING":
      return "Đang dựng video";
    default:
      return STATUS_LABEL.processing;
  }
}

// Remembers which recipes have a render in flight, so a tab close/reopen or navigating away and back
// resumes following them.
const PROCESSING_STORAGE_KEY = "aiVideoProcessingSince";

function readStoredRenders(): Record<string, ActiveRender> {
  try {
    const raw = localStorage.getItem(PROCESSING_STORAGE_KEY);
    // Older entries stored just the start time.
    const parsed: Record<string, number | { startedAt: number }> = raw ? JSON.parse(raw) : {};
    return Object.fromEntries(
      Object.entries(parsed).map(([id, value]) => [id, { startedAt: typeof value === "number" ? value : value.startedAt }]),
    );
  } catch {
    return {};
  }
}

function writeStoredRenders(renders: Record<string, ActiveRender>) {
  try {
    const entries = Object.entries(renders).map(([id, { startedAt }]) => [id, { startedAt }]);
    if (entries.length === 0) localStorage.removeItem(PROCESSING_STORAGE_KEY);
    else localStorage.setItem(PROCESSING_STORAGE_KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    // ignore storage errors (private mode, quota, etc.) — the render just won't be resumed after a reload
  }
}

export default function AIVideoGenerationPage() {
  const { user } = useAuth();
  const [recipes, setRecipes] = useState<ApiRecipeSummary[]>([]);
  // Restored synchronously from storage (not in an effect) so the first render already knows what is
  // in flight — otherwise the "sync to localStorage" effect below wipes the stored map on mount, and a
  // StrictMode remount (or any second pass) finds nothing to resume: the row would show "processing"
  // forever with no poll running to ever clear it.
  const [activeRenders, setActiveRenders] = useState<Record<string, ActiveRender>>(readStoredRenders);
  // recipe id -> the BE `errorCode` of its failed render (undefined when the BE sent none)
  const [failures, setFailures] = useState<Map<string, RecipeVideoRenderErrorCode | undefined>>(() => new Map());
  const [now, setNow] = useState(() => Date.now());
  const [error, setError] = useState<string | null>(null);
  // `pendingConfirm` is kept after the dialog closes (only `confirmOpen` flips) so its content doesn't fall
  // back to the default text during the close animation and flash an unrelated dialog.
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deletingIds, setDeletingIds] = useState<Set<string>>(() => new Set());
  // One entry per followed render. Its identity tells a late response whether the render is still followed.
  const polls = useRef<Record<string, { startedAt: number; timer?: ReturnType<typeof setTimeout> }>>({});

  useEffect(() => {
    if (!user) return;
    fetchAllPages((params) => recipeApiService.search({ userId: user.id, ...params })).then(setRecipes);
  }, [user]);

  // Resume following renders that were in flight before this tab was closed/navigated away from.
  // Cleanup drops them so a remount starts over.
  useEffect(() => {
    for (const [recipeId, { startedAt }] of Object.entries(activeRenders)) {
      polls.current[recipeId] = { startedAt };
      checkStatus(recipeId);
    }
    return () => {
      Object.values(polls.current).forEach((poll) => clearTimeout(poll.timer));
      polls.current = {};
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    writeStoredRenders(activeRenders);
  }, [activeRenders]);

  // Only tick a clock while something is actually processing — avoids a pointless re-render loop
  // once every video is done or has failed.
  const hasActiveRender = Object.keys(activeRenders).length > 0;
  useEffect(() => {
    if (!hasActiveRender) return;
    const tick = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(tick);
  }, [hasActiveRender]);

  function statusFor(recipe: ApiRecipeSummary): VideoStatus {
    if (activeRenders[recipe.id]) return "processing";
    if (failures.has(recipe.id)) return "failed";
    return recipe.videoUrl ? "ready" : "not_generated";
  }

  function markFailed(recipeId: string, failed: boolean, errorCode?: RecipeVideoRenderErrorCode | null) {
    setFailures((current) => {
      const next = new Map(current);
      if (failed) next.set(recipeId, errorCode ?? undefined);
      else next.delete(recipeId);
      return next;
    });
  }

  function stopPolling(recipeId: string) {
    clearTimeout(polls.current[recipeId]?.timer);
    delete polls.current[recipeId];
    setActiveRenders((current) => {
      const next = { ...current };
      delete next[recipeId];
      return next;
    });
  }

  /** Asks the BE how a followed render is doing, then schedules the next check unless it has ended. */
  async function checkStatus(recipeId: string) {
    const poll = polls.current[recipeId];
    if (!poll) return;
    try {
      const render = await recipeVideoService.getStatus(recipeId);
      if (polls.current[recipeId] !== poll) return;
      if (render.status === "DONE") {
        const updated = await recipeApiService.get(recipeId);
        if (polls.current[recipeId] !== poll) return;
        setRecipes((current) => current.map((recipe) => (recipe.id === recipeId ? { ...recipe, videoId: updated.videoId, videoUrl: updated.videoUrl } : recipe)));
        stopPolling(recipeId);
        return;
      }
      if (render.status === "FAILED") {
        stopPolling(recipeId);
        if (render.errorCode !== CANCELLED_CODE) markFailed(recipeId, true, render.errorCode);
        return;
      }
      const { status, clipsFinished, clipsTotal } = render;
      const startedAt = new Date(render.createdAt).getTime();
      poll.startedAt = startedAt;
      setActiveRenders((current) => ({ ...current, [recipeId]: { startedAt, status, clipsFinished, clipsTotal } }));
    } catch (err) {
      if (polls.current[recipeId] !== poll) return;
      if (axios.isAxiosError(err) && err.response?.status === 404) {
        stopPolling(recipeId);
        return;
      }
      // transient error — keep checking
    }
    clearTimeout(poll.timer);
    const isSlow = Date.now() - poll.startedAt > SLOW_AFTER_MS;
    poll.timer = setTimeout(() => checkStatus(recipeId), isSlow ? SLOW_POLL_INTERVAL_MS : POLL_INTERVAL_MS);
  }

  // The backend pushes a RECIPE_VIDEO notification when a render finishes or fails: check right away
  // instead of waiting for the next poll.
  const liveNotifications = useNotificationStore((state) => state.recent);
  const handledNotificationIds = useRef<Set<string>>(new Set());

  useEffect(() => {
    for (const notification of liveNotifications) {
      if (notification.refType !== NotificationRefType.RecipeVideo || !notification.refId) continue;
      if (handledNotificationIds.current.has(notification.id)) continue;
      handledNotificationIds.current.add(notification.id);
      checkStatus(notification.refId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [liveNotifications]);

  async function handleGenerate(id: string) {
    setError(null);
    markFailed(id, false);
    const startedAt = Date.now();
    const poll = { startedAt };
    polls.current[id] = poll;
    setActiveRenders((current) => ({ ...current, [id]: { startedAt } }));
    try {
      await recipeVideoService.render(id);
      // Not followed any more if the page was left meanwhile; the stored entry resumes it later.
      if (polls.current[id] === poll) checkStatus(id);
    } catch (err) {
      if (getApiErrorCode(err) === "VIDEO_RENDER_IN_PROGRESS") {
        // A render is already in progress server-side (e.g. started on another device) — follow that one;
        // the first check brings its real start time.
        if (polls.current[id] === poll) checkStatus(id);
        return;
      }
      stopPolling(id);
      setError(getRecipeErrorMessage(err, "Không thể bắt đầu tạo video. Vui lòng thử lại."));
    }
  }

  async function handleCancel(id: string) {
    setError(null);
    try {
      await recipeVideoService.cancel(id);
      stopPolling(id);
      markFailed(id, false);
    } catch {
      setError("Không thể huỷ — có thể video đã render xong hoặc đã bị huỷ trước đó rồi.");
      checkStatus(id);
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
      markFailed(id, false);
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
      <PageHeader
        title="Tạo Video AI"
        description="Kích hoạt tạo video AI từ nội dung công thức của bạn và theo dõi trạng thái."
        actions={
          <Button variant="outline" asChild>
            <Link to={ROUTES.BAKERSTAFF.aiVideoClips}>
              <Clapperboard className="size-4" /> Thư viện clip AI
            </Link>
          </Button>
        }
      />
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
                const render = activeRenders[recipe.id];
                const elapsedMs = render ? Math.max(0, now - render.startedAt) : 0;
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
                          {render ? progressLabel(render) : STATUS_LABEL[status]}
                        </Badge>
                        {render && (
                          <span className="text-xs text-muted-foreground">Đã chờ {formatElapsed(Math.floor(elapsedMs / 1000))}</span>
                        )}
                        {render && elapsedMs > SLOW_AFTER_MS && (
                          <span className="text-xs text-muted-foreground">Lâu hơn bình thường — bạn có thể chờ thêm hoặc huỷ để tạo lại</span>
                        )}
                        {status === "failed" && (
                          <span className="text-xs text-muted-foreground">{(failures.get(recipe.id) && FAILURE_REASON[failures.get(recipe.id)!]) || DEFAULT_FAILURE_REASON}</span>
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
                        {status === "processing" && (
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
                          {recipe.videoUrl || status === "failed" ? "Tạo lại" : "Tạo"}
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
                  : "Quá trình có thể mất tới khoảng 45 phút, bạn có thể rời trang và quay lại sau."}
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
