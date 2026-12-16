import { ApiReplacementCause, ApiSupportRequestReason, ApiSupportRequestStatus } from "@/types"
import type { StatusTone } from "@/lib/statusStyles"

export const SUPPORT_STATUS_LABEL = {
  [ApiSupportRequestStatus.Pending]: "Chờ tiếp nhận",
  [ApiSupportRequestStatus.InProgress]: "Đang xử lý",
  [ApiSupportRequestStatus.Completed]: "Đã xử lý",
  [ApiSupportRequestStatus.Rejected]: "Đã từ chối",
} satisfies Record<ApiSupportRequestStatus, string>

/** Same tones as wholesale quote requests, and as the customer app. */
export const SUPPORT_STATUS_TONE = {
  [ApiSupportRequestStatus.Pending]: "warning",
  [ApiSupportRequestStatus.InProgress]: "info",
  [ApiSupportRequestStatus.Completed]: "success",
  [ApiSupportRequestStatus.Rejected]: "danger",
} satisfies Record<ApiSupportRequestStatus, StatusTone>

export const SUPPORT_REASON_LABEL = {
  [ApiSupportRequestReason.CancelledPaid]: "Hoàn tiền: đơn đã hủy",
  [ApiSupportRequestReason.DeliveryReturned]: "Hoàn tiền: hàng hoàn về",
  [ApiSupportRequestReason.LateDelivery]: "Khiếu nại: giao trễ",
  [ApiSupportRequestReason.MissingItem]: "Khiếu nại: thiếu hàng",
} satisfies Record<ApiSupportRequestReason, string>

export const REPLACEMENT_CAUSE_LABEL = {
  [ApiReplacementCause.PackingMissing]: "Đóng gói thiếu",
  [ApiReplacementCause.Lost]: "Thất lạc",
  [ApiReplacementCause.Damaged]: "Hư hỏng",
} satisfies Record<ApiReplacementCause, string>

/** What the cause does to the stock: only goods that never left the shelf aren't deducted again. */
export const REPLACEMENT_CAUSE_STOCK_NOTE = {
  [ApiReplacementCause.PackingMissing]: "Hàng còn trong kho, không trừ kho thêm.",
  [ApiReplacementCause.Lost]: "Trừ kho cho phần giao bù.",
  [ApiReplacementCause.Damaged]: "Trừ kho cho phần giao bù.",
} satisfies Record<ApiReplacementCause, string>
