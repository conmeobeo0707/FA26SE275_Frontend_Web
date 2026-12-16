import { ApiOrderStatus } from "@/types"
import type { StatusTone } from "@/lib/statusStyles"

export const ORDER_STATUS_LABEL = {
  [ApiOrderStatus.AwaitingPayment]: "Chờ thanh toán",
  [ApiOrderStatus.Pending]: "Chờ xác nhận",
  [ApiOrderStatus.Confirmed]: "Đã xác nhận",
  [ApiOrderStatus.ReadyToShip]: "Sẵn sàng giao",
  [ApiOrderStatus.Shipping]: "Đang giao",
  [ApiOrderStatus.Delivered]: "Đã giao",
  [ApiOrderStatus.Returned]: "Đã hoàn hàng",
  [ApiOrderStatus.Cancelled]: "Đã hủy",
} satisfies Record<ApiOrderStatus, string>

export const ORDER_STATUS_TONE = {
  [ApiOrderStatus.AwaitingPayment]: "neutral",
  [ApiOrderStatus.Pending]: "warning",
  [ApiOrderStatus.Confirmed]: "info",
  [ApiOrderStatus.ReadyToShip]: "progress",
  [ApiOrderStatus.Shipping]: "active",
  [ApiOrderStatus.Delivered]: "success",
  [ApiOrderStatus.Returned]: "returned",
  [ApiOrderStatus.Cancelled]: "danger",
} satisfies Record<ApiOrderStatus, StatusTone>
