import { Loader2, RefreshCw, VideoOff } from "lucide-react";
import { ExpandableText } from "@/components/common/ExpandableText";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatInstant } from "@/lib/format";
import { clipBadge, clipErrorText, variantLabel } from "@/lib/videoClip";
import type { VideoClip } from "@/types";

interface ClipCardProps {
  clip: VideoClip;
  /** The library is turned off: no clip can be regenerated. */
  regenerateDisabled: boolean;
  onRegenerate: (clip: VideoClip) => void;
}

/** One camera angle of an action: player (once it has footage), status, length, time, prompt and error. */
export function ClipCard({ clip, regenerateDisabled, onRegenerate }: ClipCardProps) {
  const badge = clipBadge(clip);
  const isFailed = clip.status === "FAILED";
  const canRegenerate = clip.status === "DONE" || isFailed;

  return (
    <Card className="gap-0 overflow-hidden py-0">
      <div className="flex aspect-video items-center justify-center bg-muted">
        {clip.url ? (
          <video src={clip.url} controls preload="metadata" className="size-full bg-black object-contain" />
        ) : clip.status === "PENDING" ? (
          <Loader2 className="size-6 animate-spin text-muted-foreground" aria-label="Đang tạo clip" />
        ) : (
          <VideoOff className="size-6 text-muted-foreground" aria-label="Chưa có clip" />
        )}
      </div>
      <CardContent className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-medium">{variantLabel(clip.variant)}</span>
          <Badge variant="outline" className={badge.className}>{badge.label}</Badge>
        </div>

        <p className="text-xs text-muted-foreground">
          {clip.lengthSeconds ? `${clip.lengthSeconds} giây` : "—"}
          {clip.updatedAt && ` · Cập nhật ${formatInstant(clip.updatedAt)}`}
        </p>

        <ExpandableText text={clip.prompt} className="text-xs text-muted-foreground" />

        {clip.errorMessage && (
          <p className={`text-xs ${isFailed ? "text-destructive" : "text-warning"}`}>{clipErrorText(clip.errorMessage)}</p>
        )}

        {canRegenerate && (
          <Button
            size="sm"
            variant={isFailed ? "default" : "outline"}
            className="mt-auto"
            disabled={regenerateDisabled}
            onClick={() => onRegenerate(clip)}
          >
            <RefreshCw className="size-4" /> Tạo lại
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
