import { useCallback, useEffect, useRef, useState } from "react";
import { getApiErrorCode, getRecipeErrorMessage } from "@/lib/apiError";
import { recipeVideoClipService } from "@/services/recipeVideoClipService";
import type { VideoClip } from "@/types";

/** How often the list is reloaded while a clip is still PENDING. */
const POLL_INTERVAL_MS = 10_000;

/**
 * The AI clip library, reloaded every {@link POLL_INTERVAL_MS} while any clip is PENDING and left alone otherwise.
 * `disabled` turns on once the BE answers VIDEO_CLIP_LIBRARY_DISABLED.
 */
export function useVideoClips() {
  const [clips, setClips] = useState<VideoClip[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [disabled, setDisabled] = useState(false);
  // Counts loads so a slow, older response never overwrites a newer one.
  const loadId = useRef(0);

  const reload = useCallback(async () => {
    const id = ++loadId.current;
    try {
      const next = await recipeVideoClipService.list();
      if (id !== loadId.current) return;
      setClips(next);
      setError(null);
    } catch (err) {
      if (id !== loadId.current) return;
      if (getApiErrorCode(err) === "VIDEO_CLIP_LIBRARY_DISABLED") setDisabled(true);
      setError(getRecipeErrorMessage(err, "Không tải được thư viện clip. Vui lòng thử lại."));
    } finally {
      if (id === loadId.current) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const hasPending = clips.some((clip) => clip.status === "PENDING");
  useEffect(() => {
    if (!hasPending) return;
    const timer = setInterval(reload, POLL_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [hasPending, reload]);

  /** Puts a clip the BE just returned (e.g. a regenerate's PENDING clip) in place of the old one. */
  const replaceClip = useCallback((clip: VideoClip) => {
    setClips((current) => current.map((c) => (c.id === clip.id ? clip : c)));
  }, []);

  return { clips, isLoading, error, disabled, setDisabled, reload, replaceClip };
}
