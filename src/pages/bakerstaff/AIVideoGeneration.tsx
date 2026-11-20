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
import type { ApiRecipe } from "@/types";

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
const POLL_TIMEOUT_MS = 5 * 60 * 1000;
const TICK_MS = 1000;

export default function AIVideoGeneration() {
  const { user } = useAuth();
  const [recipes, setRecipes] = useState<ApiRecipe[]>([]);
  const [processingSince, setProcessingSince] = useState<Record<string, number>>({});
  const [timedOutIds, setTimedOutIds] = useState<Set<string>>(new Set());
  const [now, setNow] = useState(() => Date.now());
  const [error, setError] = useState<string | null>(null);
  const pollTimers = useRef<Record<string, ReturnType<typeof setInterval>>>({});

  useEffect(() => {
    if (!user) return;
    fetchAllPages((params) => recipeApiService.search({ userId: user.id, ...params })).then(setRecipes);
  }, [user]);

  useEffect(() => {
    const timers = pollTimers.current;
    return () => {
      Object.values(timers).forEach(clearInterval);
    };
  }, []);

  // Only tick a clock while something is actually processing — avoids a pointless re-render loop
  // once every video is either done or has timed out.
  useEffect(() => {
    if (Object.keys(processingSince).length === 0) return;
    const tick = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(tick);
  }, [processingSince]);

  function statusFor(recipe: ApiRecipe): VideoStatus {
    if (processingSince[recipe.id]) return "processing";
    if (timedOutIds.has(recipe.id)) return "timed_out";
    return recipe.videoUrl ? "ready" : "not_generated";
  }

  function stopPolling(recipeId: string) {
    const timer = pollTimers.current[recipeId];
    if (timer) clearInterval(timer);
    delete pollTimers.current[recipeId];
    setProcessingSince((current) => {
      const next = { ...current };
      delete next[recipeId];
      return next;
    });
  }

  function pollUntilReady(recipeId: string) {
    const startedAt = Date.now();
    pollTimers.current[recipeId] = setInterval(async () => {
      if (Date.now() - startedAt > POLL_TIMEOUT_MS) {
        stopPolling(recipeId);
        setTimedOutIds((current) => new Set(current).add(recipeId));
        return;
      }
      try {
        const updated = await recipeApiService.get(recipeId);
        setRecipes((current) => current.map((recipe) => (recipe.id === recipeId ? updated : recipe)));
        if (updated.videoUrl) stopPolling(recipeId);
      } catch {
        // transient fetch error — keep polling until the timeout
      }
    }, POLL_INTERVAL_MS);
  }

  async function handleGenerate(id: string) {
    setError(null);
    setTimedOutIds((current) => {
      const next = new Set(current);
      next.delete(id);
      return next;
    });
    setProcessingSince((current) => ({ ...current, [id]: Date.now() }));
    try {
      await recipeVideoService.render(id);
      pollUntilReady(id);
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 409) {
        // A render is already in progress server-side (e.g. from a previous page load) — this
        // isn't a failure, just means we didn't start a *new* one. Keep polling/showing it as
        // processing so the "Huỷ" button appears and the existing render can still finish or be cancelled.
        pollUntilReady(id);
        return;
      }
      stopPolling(id);
      setError("Không thể bắt đầu tạo video. Có thể video cho công thức này đang được tạo, hoặc đã có lỗi xảy ra.");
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
                    <TableCell className="text-muted-foreground">{recipe.steps.length} bước</TableCell>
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
