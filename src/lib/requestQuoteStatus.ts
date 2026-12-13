import type { StatusTone } from "@/lib/statusStyles"
import type { ApiActorSummary, ApiRequestQuoteStatus } from "@/types"

export const REQUEST_QUOTE_STATUS_LABEL: Record<ApiRequestQuoteStatus, string> = {
  PENDING: "Chờ tiếp nhận",
  IN_PROGRESS: "Đang xử lý",
  ORDERED: "Đã tạo đơn",
  REJECTED: "Đã từ chối",
  CANCELLED: "Khách đã hủy",
}

export const REQUEST_QUOTE_STATUS_TONE: Record<ApiRequestQuoteStatus, StatusTone> = {
  PENDING: "warning",
  IN_PROGRESS: "info",
  ORDERED: "success",
  REJECTED: "danger",
  CANCELLED: "neutral",
}

/** Name of the staff member handling a quote; BE sends no name for deleted accounts. */
export const handlerName = (actor: ApiActorSummary | null | undefined): string => actor?.fullName ?? "Nhân viên không xác định"
