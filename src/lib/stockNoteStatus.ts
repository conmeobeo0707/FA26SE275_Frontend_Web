import { ApiNoteStatus, ApiStocktakeStatus } from "@/types"
import type { StatusTone } from "@/lib/statusStyles"

/** Shared by stock-in (phiếu nhập) and stock-out (phiếu xuất hủy) notes — same BE enum, same colors. */
export const NOTE_STATUS_TONE = {
  [ApiNoteStatus.Pending]: "warning",
  [ApiNoteStatus.Completed]: "success",
  [ApiNoteStatus.Cancelled]: "danger",
} satisfies Record<ApiNoteStatus, StatusTone>

export const STOCK_IN_STATUS_LABEL = {
  [ApiNoteStatus.Pending]: "Chờ xử lý",
  [ApiNoteStatus.Completed]: "Đã hoàn tất",
  [ApiNoteStatus.Cancelled]: "Đã hủy",
} satisfies Record<ApiNoteStatus, string>

/** Worded differently from stock-in on purpose: a disposal note stays "open" through approve → start → complete. */
export const STOCK_OUT_STATUS_LABEL = {
  [ApiNoteStatus.Pending]: "Đang mở",
  [ApiNoteStatus.Completed]: "Hoàn tất",
  [ApiNoteStatus.Cancelled]: "Đã đóng",
} satisfies Record<ApiNoteStatus, string>

export const STOCKTAKE_STATUS_LABEL = {
  [ApiStocktakeStatus.Draft]: "Chờ phân công",
  [ApiStocktakeStatus.Assigned]: "Đã phân công",
  [ApiStocktakeStatus.PendingReview]: "Chờ duyệt kiểm kê",
  [ApiStocktakeStatus.PendingDisposal]: "Chờ xuất hủy",
  [ApiStocktakeStatus.Completed]: "Hoàn thành",
  [ApiStocktakeStatus.Cancelled]: "Đã hủy",
} satisfies Record<ApiStocktakeStatus, string>

export const STOCKTAKE_STATUS_TONE = {
  [ApiStocktakeStatus.Draft]: "info",
  [ApiStocktakeStatus.Assigned]: "info",
  [ApiStocktakeStatus.PendingReview]: "warning",
  [ApiStocktakeStatus.PendingDisposal]: "warning",
  [ApiStocktakeStatus.Completed]: "success",
  [ApiStocktakeStatus.Cancelled]: "danger",
} satisfies Record<ApiStocktakeStatus, StatusTone>
