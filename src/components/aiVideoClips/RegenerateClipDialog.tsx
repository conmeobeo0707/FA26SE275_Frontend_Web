import { useRef, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { getApiErrorCode, getApiErrorStatus, getRecipeErrorMessage } from "@/lib/apiError";
import { actionLabel, variantLabel } from "@/lib/videoClip";
import { recipeVideoClipService } from "@/services/recipeVideoClipService";
import type { VideoClip } from "@/types";

/** Same limits as the BE `RegenerateVideoClipRequest`. */
const PROMPT_MAX = 300;
const PROMPT_MIN_CHARS = 8;
const PROMPT_MIN_WORDS = 2;

/** Why the dialog closed without a new clip, so the page can say so and reload. */
export type RegenerateAbort = "IN_PROGRESS" | "NOT_FOUND" | "DISABLED" | "NO_CREDIT";

interface RegenerateClipDialogProps {
  clip: VideoClip | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /**
   * The BE answered 202. Usually the clip is PENDING, but when the AI provider refuses at once the BE still answers
   * 202 with the clip already FAILED (or DONE with an `errorMessage`).
   */
  onRegenerated: (clip: VideoClip) => void;
  onAborted: (reason: RegenerateAbort) => void;
}

function promptError(text: string): string | null {
  if (!text) return null;
  if (text.length < PROMPT_MIN_CHARS || text.split(/\s+/).length < PROMPT_MIN_WORDS) {
    return `Mô tả cần ít nhất ${PROMPT_MIN_CHARS} ký tự và ${PROMPT_MIN_WORDS} từ.`;
  }
  return null;
}

/** Regenerates one clip, optionally from a new English prompt. Give it a new `key` per clip so the form starts empty. */
export function RegenerateClipDialog({ clip, open, onOpenChange, onRegenerated, onAborted }: RegenerateClipDialogProps) {
  const [prompt, setPrompt] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const promptRef = useRef<HTMLTextAreaElement>(null);

  async function handleSubmit() {
    if (!clip) return;
    const text = prompt.trim();
    const invalid = promptError(text);
    if (invalid) {
      setFieldError(invalid);
      promptRef.current?.focus();
      return;
    }
    setIsSaving(true);
    setFieldError(null);
    setFormError(null);
    try {
      onRegenerated(await recipeVideoClipService.regenerate(clip.id, text || undefined));
    } catch (err) {
      switch (getApiErrorCode(err)) {
        case "VIDEO_CLIP_RETAKE_LIMIT_REACHED":
          setFieldError("Clip này đã được tạo lại nhiều lần. Cần nhập mô tả mới.");
          promptRef.current?.focus();
          break;
        case "VALIDATION_FAILED":
          setFieldError(`Mô tả chưa hợp lệ: cần ${PROMPT_MIN_CHARS}–${PROMPT_MAX} ký tự và ít nhất ${PROMPT_MIN_WORDS} từ.`);
          promptRef.current?.focus();
          break;
        case "VIDEO_CLIP_IN_PROGRESS":
          onAborted("IN_PROGRESS");
          break;
        case "VIDEO_CLIP_NOT_FOUND":
          onAborted("NOT_FOUND");
          break;
        case "VIDEO_CLIP_LIBRARY_DISABLED":
          onAborted("DISABLED");
          break;
        default:
          // Out of provider credits: 402 without a code (BE_REQUESTS_ERROR_CODES_ROUND3.md §3 #6). The BE has
          // already marked the clip as failed, so the page reloads.
          if (getApiErrorStatus(err) === 402) {
            onAborted("NO_CREDIT");
            break;
          }
          setFormError(getRecipeErrorMessage(err, "Không tạo lại được clip. Vui lòng thử lại."));
      }
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !isSaving && onOpenChange(next)}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Tạo lại clip</DialogTitle>
          {clip && (
            <DialogDescription>
              {actionLabel(clip.actionCode)} · {variantLabel(clip.variant)}
            </DialogDescription>
          )}
        </DialogHeader>

        <div className="flex flex-col gap-4">
          {formError && <p className="text-sm text-destructive">{formError}</p>}

          <div className="grid gap-2">
            <Label htmlFor="clip-prompt">Mô tả mới (không bắt buộc)</Label>
            <Textarea
              id="clip-prompt"
              ref={promptRef}
              rows={3}
              maxLength={PROMPT_MAX}
              placeholder="VD: Hands whisking eggs in a glass bowl"
              value={prompt}
              aria-invalid={!!fieldError}
              onChange={(e) => {
                setPrompt(e.target.value);
                if (fieldError) setFieldError(null);
              }}
            />
            {fieldError ? (
              <p className="text-xs text-destructive">{fieldError}</p>
            ) : (
              <p className="text-xs text-muted-foreground">
                Viết bằng tiếng Anh, không ghi góc quay. Để trống thì hệ thống tự diễn đạt lại mô tả cũ.
              </p>
            )}
          </div>

          {clip && (
            <div className="grid gap-1 rounded-md bg-muted p-3">
              <span className="text-xs font-medium">Mô tả hiện tại (tham khảo)</span>
              <p className="max-h-32 overflow-y-auto text-xs whitespace-pre-wrap text-muted-foreground">{clip.prompt}</p>
            </div>
          )}

          <p className="flex gap-2 text-xs text-warning">
            <AlertTriangle className="size-4 shrink-0" />
            Mỗi lần tạo lại tốn credit. Chỉ video tạo sau mới dùng clip mới, video đã có không đổi.
          </p>
        </div>

        <DialogFooter>
          <Button variant="outline" disabled={isSaving} onClick={() => onOpenChange(false)}>Huỷ</Button>
          <Button disabled={isSaving || !clip} onClick={handleSubmit}>{isSaving ? "Đang gửi…" : "Tạo lại"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
