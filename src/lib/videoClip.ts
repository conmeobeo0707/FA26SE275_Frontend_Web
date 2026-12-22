import { STATUS_TONE_CLASS } from "@/lib/statusStyles";
import type { VideoClip, VideoClipStatus } from "@/types";

export const VIDEO_CLIP_STATUSES: readonly VideoClipStatus[] = ["PENDING", "DONE", "FAILED"];

export const VIDEO_CLIP_STATUS_LABEL: Record<VideoClipStatus, string> = {
  PENDING: "Đang tạo",
  DONE: "Xong",
  FAILED: "Lỗi",
};

/** Number of clips per status. */
export function countClipsByStatus(clips: VideoClip[]): Record<VideoClipStatus, number> {
  const result: Record<VideoClipStatus, number> = { PENDING: 0, DONE: 0, FAILED: 0 };
  for (const clip of clips) result[clip.status] += 1;
  return result;
}

/**
 * Clips grouped by `actionCode`, optionally only one status. The BE returns clips ordered by action then angle, so
 * insertion order keeps both.
 */
export function groupClipsByAction(clips: VideoClip[], status?: VideoClipStatus): [string, VideoClip[]][] {
  const byAction = new Map<string, VideoClip[]>();
  for (const clip of clips) {
    if (status && clip.status !== status) continue;
    const list = byAction.get(clip.actionCode) ?? [];
    list.push(clip);
    byAction.set(clip.actionCode, list);
  }
  return [...byAction.entries()];
}

/** Camera angles by `variant`, in the BE `VideoActionCatalog.VARIANTS` order. */
const VARIANT_LABEL = ["Cận cảnh", "Từ trên xuống", "Góc nghiêng"];

export function variantLabel(variant: number): string {
  return VARIANT_LABEL[variant] ?? `Góc ${variant + 1}`;
}

/** "whisk_eggs" → "Whisk eggs". */
export function actionLabel(actionCode: string): string {
  const text = actionCode.replace(/[_-]+/g, " ").trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** A DONE clip whose last retake failed: it still serves its previous footage. */
export function isRetakeFailed(clip: VideoClip): boolean {
  return clip.status === "DONE" && !!clip.errorMessage;
}

/**
 * The BE stores the AI provider's raw English text in `errorMessage`, without a code, so the kind of failure is
 * guessed from keywords. Temporary exception to "translate by `code` only".
 * TODO: switch to the clip `errorCode` once the BE adds it (BE_REQUESTS_ERROR_CODES_ROUND3.md §3 #5).
 */
const CLIP_ERROR_RULES: { pattern: RegExp; text: string }[] = [
  {
    pattern: /\b403\b|api key|forbidden/i,
    text: "Dịch vụ tạo clip từ chối yêu cầu (khóa API không hợp lệ).",
  },
  { pattern: /\b402\b|credit/i, text: "Dịch vụ tạo clip đã hết hạn mức." },
  { pattern: /\b429\b/, text: "Dịch vụ tạo clip đang quá tải. Thử lại sau ít phút." },
  { pattern: /timed out/i, text: "Tạo clip quá thời gian chờ." },
  { pattern: /could not be downloaded/i, text: "Không tải được clip vừa tạo." },
  { pattern: /never submitted/i, text: "Yêu cầu tạo clip chưa được gửi đi." },
];

/** Vietnamese summary of a clip's raw `errorMessage`. */
export function clipErrorText(errorMessage: string): string {
  return CLIP_ERROR_RULES.find((rule) => rule.pattern.test(errorMessage))?.text ?? "Tạo clip thất bại.";
}

export function clipBadge(clip: VideoClip): { label: string; className: string } {
  if (clip.status === "PENDING") return { label: VIDEO_CLIP_STATUS_LABEL.PENDING, className: STATUS_TONE_CLASS.progress };
  if (clip.status === "FAILED") return { label: VIDEO_CLIP_STATUS_LABEL.FAILED, className: STATUS_TONE_CLASS.danger };
  if (isRetakeFailed(clip)) return { label: "Tạo lại thất bại, đang dùng bản cũ", className: STATUS_TONE_CLASS.warning };
  return { label: VIDEO_CLIP_STATUS_LABEL.DONE, className: STATUS_TONE_CLASS.success };
}
