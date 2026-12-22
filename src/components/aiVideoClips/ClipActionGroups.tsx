import { actionLabel } from "@/lib/videoClip";
import type { VideoClip } from "@/types";
import { ClipCard } from "./ClipCard";

interface ClipActionGroupsProps {
  /** `[actionCode, clips]` pairs, as `groupClipsByAction` returns them. */
  groups: [string, VideoClip[]][];
  /** The library is turned off: no clip can be regenerated. */
  regenerateDisabled: boolean;
  onRegenerate: (clip: VideoClip) => void;
}

/** One section per action: its name and code, then a grid of its camera angles. */
export function ClipActionGroups({ groups, regenerateDisabled, onRegenerate }: ClipActionGroupsProps) {
  return (
    <div className="flex flex-col gap-8">
      {groups.map(([actionCode, actionClips]) => (
        <section key={actionCode} className="flex flex-col gap-3">
          <div className="flex items-baseline gap-2">
            <h2 className="text-base font-semibold">{actionLabel(actionCode)}</h2>
            <code className="text-xs text-muted-foreground">{actionCode}</code>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {actionClips.map((clip) => (
              <ClipCard key={clip.id} clip={clip} regenerateDisabled={regenerateDisabled} onRegenerate={onRegenerate} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
