import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { ArrowLeft, Loader2 } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { ClipCard } from "@/components/aiVideoClips/ClipCard";
import { RegenerateClipDialog, type RegenerateAbort } from "@/components/aiVideoClips/RegenerateClipDialog";
import { actionLabel, clipErrorText } from "@/components/aiVideoClips/clipDisplay";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ROUTES } from "@/config/routes";
import { useUrlState } from "@/hooks/useUrlState";
import { useVideoClips } from "@/hooks/useVideoClips";
import type { VideoClip, VideoClipStatus } from "@/types";

type ClipTab = "ALL" | VideoClipStatus;
const TABS: readonly ClipTab[] = ["ALL", "PENDING", "DONE", "FAILED"];
const TAB_LABEL: Record<ClipTab, string> = { ALL: "Tất cả", PENDING: "Đang tạo", DONE: "Xong", FAILED: "Lỗi" };
const EMPTY_TEXT: Record<ClipTab, string> = {
  ALL: "Thư viện chưa có clip nào.",
  PENDING: "Không có clip nào đang tạo.",
  DONE: "Chưa có clip nào tạo xong.",
  FAILED: "Không có clip nào bị lỗi.",
};

const ABORT_TEXT: Record<RegenerateAbort, string> = {
  IN_PROGRESS: "Clip đang được tạo. Danh sách đã được tải lại.",
  NOT_FOUND: "Clip không còn trong thư viện. Danh sách đã được tải lại.",
  DISABLED: "Tính năng clip AI đang tắt.",
  NO_CREDIT: "Dịch vụ tạo clip đã hết hạn mức. Hãy báo quản trị viên.",
};

/** Shared AI clips every recipe video is cut from, grouped by action. BAKER_STAFF only (route guard). */
export default function AIVideoClipLibraryPage() {
  const { clips, isLoading, error, disabled, setDisabled, reload, replaceClip } = useVideoClips();
  const [tab, setTab] = useUrlState<ClipTab>("status", "ALL", TABS);
  // Kept after closing (only `dialogOpen` flips) so the dialog content doesn't vanish mid close animation.
  const [selected, setSelected] = useState<VideoClip | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  // New on every open, so the dialog's form starts empty even for the same clip.
  const [dialogKey, setDialogKey] = useState(0);

  const counts = useMemo(() => {
    const result: Record<ClipTab, number> = { ALL: clips.length, PENDING: 0, DONE: 0, FAILED: 0 };
    for (const clip of clips) result[clip.status] += 1;
    return result;
  }, [clips]);

  // The BE returns clips ordered by action then angle, so insertion order keeps both.
  const groups = useMemo(() => {
    const byAction = new Map<string, VideoClip[]>();
    for (const clip of clips) {
      if (tab !== "ALL" && clip.status !== tab) continue;
      const list = byAction.get(clip.actionCode) ?? [];
      list.push(clip);
      byAction.set(clip.actionCode, list);
    }
    return [...byAction.entries()];
  }, [clips, tab]);

  function openRegenerate(clip: VideoClip) {
    setSelected(clip);
    setDialogKey((k) => k + 1);
    setDialogOpen(true);
  }

  function handleRegenerated(clip: VideoClip) {
    replaceClip(clip);
    setDialogOpen(false);
    if (clip.status === "PENDING") toast.success("Đã gửi yêu cầu tạo lại clip.");
    // The AI provider refused at once (e.g. a bad API key): the BE answers 202 with the clip already failed.
    else toast.error(clip.errorMessage ? clipErrorText(clip.errorMessage) : "Không tạo lại được clip.");
  }

  function handleAborted(reason: RegenerateAbort) {
    setDialogOpen(false);
    if (reason === "DISABLED") setDisabled(true);
    toast.error(ABORT_TEXT[reason]);
    reload();
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Thư viện clip AI"
        description="Các clip thao tác dùng chung cho mọi video công thức. Tạo lại clip lỗi để video sau dùng bản mới."
        actions={
          <Button variant="outline" asChild>
            <Link to={ROUTES.BAKERSTAFF.aiVideo}>
              <ArrowLeft className="size-4" /> Tạo Video AI
            </Link>
          </Button>
        }
      />

      {disabled && (
        <p className="rounded-md border border-warning/30 bg-warning/10 p-3 text-sm text-warning">
          Tính năng clip AI đang tắt. Chưa thể tạo lại clip.
        </p>
      )}
      {error && !disabled && <p className="text-sm text-destructive">{error}</p>}

      <Tabs value={tab} onValueChange={(value) => setTab(value as ClipTab)}>
        <TabsList>
          {TABS.map((t) => (
            <TabsTrigger key={t} value={t}>
              {TAB_LABEL[t]} ({counts[t]})
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {isLoading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="size-6 animate-spin text-muted-foreground" aria-label="Đang tải" />
        </div>
      ) : groups.length === 0 ? (
        !error && <p className="py-16 text-center text-sm text-muted-foreground">{EMPTY_TEXT[tab]}</p>
      ) : (
        <div className="flex flex-col gap-8">
          {groups.map(([actionCode, actionClips]) => (
            <section key={actionCode} className="flex flex-col gap-3">
              <div className="flex items-baseline gap-2">
                <h2 className="text-base font-semibold">{actionLabel(actionCode)}</h2>
                <code className="text-xs text-muted-foreground">{actionCode}</code>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {actionClips.map((clip) => (
                  <ClipCard key={clip.id} clip={clip} regenerateDisabled={disabled} onRegenerate={openRegenerate} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      <RegenerateClipDialog
        key={dialogKey}
        clip={selected}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onRegenerated={handleRegenerated}
        onAborted={handleAborted}
      />
    </div>
  );
}
