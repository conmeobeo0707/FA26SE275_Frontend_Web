import { STATUS_TONE_CLASS } from "@/lib/statusStyles";
import type { VideoClip } from "@/types";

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
  if (clip.status === "PENDING") return { label: "Đang tạo", className: STATUS_TONE_CLASS.progress };
  if (clip.status === "FAILED") return { label: "Lỗi", className: STATUS_TONE_CLASS.danger };
  if (isRetakeFailed(clip)) return { label: "Tạo lại thất bại, đang dùng bản cũ", className: STATUS_TONE_CLASS.warning };
  return { label: "Xong", className: STATUS_TONE_CLASS.success };
}
