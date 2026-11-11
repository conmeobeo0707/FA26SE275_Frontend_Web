import { ApiOrderPaymentMethod, ApiOrderStatus } from "@/types";
import { STATUS_TONE_CLASS } from "@/lib/statusStyles";

export const ORDER_STATUS_LABEL: Record<ApiOrderStatus, string> = {
  AWAITING_PAYMENT: "Chờ thanh toán",
  PENDING: "Chờ xác nhận",
  CONFIRMED: "Đã xác nhận",
  READY_TO_SHIP: "Sẵn sàng giao",
  SHIPPING: "Đang giao",
  DELIVERED: "Đã giao",
  CANCELLED: "Đã hủy",
};

export const ORDER_STATUS_BADGE_CLASS: Record<ApiOrderStatus, string> = {
  AWAITING_PAYMENT: STATUS_TONE_CLASS.neutral,
  PENDING: STATUS_TONE_CLASS.warning,
  CONFIRMED: STATUS_TONE_CLASS.info,
  READY_TO_SHIP: STATUS_TONE_CLASS.progress,
  SHIPPING: STATUS_TONE_CLASS.active,
  DELIVERED: STATUS_TONE_CLASS.success,
  CANCELLED: STATUS_TONE_CLASS.danger,
};

export const PAYMENT_METHOD_LABEL: Record<ApiOrderPaymentMethod, string> = {
  COD: "COD",
  PAYOS: "Chuyển khoản",
};

export const PAYMENT_METHOD_BADGE_CLASS: Record<ApiOrderPaymentMethod, string> = {
  COD: STATUS_TONE_CLASS.neutral,
  PAYOS: STATUS_TONE_CLASS.info,
};

/** The only forward transition `PATCH /status` accepts from each status (CANCELLED goes through `/cancel`). */
export const NEXT_ORDER_STATUS: Partial<Record<ApiOrderStatus, { next: ApiOrderStatus; label: string }>> = {
  PENDING: { next: ApiOrderStatus.Confirmed, label: "Xác nhận đơn" },
  CONFIRMED: { next: ApiOrderStatus.ReadyToShip, label: "Sẵn sàng giao" },
  READY_TO_SHIP: { next: ApiOrderStatus.Shipping, label: "Giao vận chuyển" },
  SHIPPING: { next: ApiOrderStatus.Delivered, label: "Đã giao thành công" },
};

/** Statuses staff/manager may cancel from (mirrors `OrderStatus.STAFF_CANCELLABLE` on the backend). */
export const STAFF_CANCELLABLE: ApiOrderStatus[] = [
  ApiOrderStatus.AwaitingPayment,
  ApiOrderStatus.Pending,
  ApiOrderStatus.Confirmed,
  ApiOrderStatus.ReadyToShip,
];

export const STATUS_TABS: { value: ApiOrderStatus | "all"; label: string }[] = [
  { value: "all", label: "Tất cả" },
  { value: "AWAITING_PAYMENT", label: ORDER_STATUS_LABEL.AWAITING_PAYMENT },
  { value: "PENDING", label: ORDER_STATUS_LABEL.PENDING },
  { value: "CONFIRMED", label: ORDER_STATUS_LABEL.CONFIRMED },
  { value: "READY_TO_SHIP", label: ORDER_STATUS_LABEL.READY_TO_SHIP },
  { value: "SHIPPING", label: ORDER_STATUS_LABEL.SHIPPING },
  { value: "DELIVERED", label: ORDER_STATUS_LABEL.DELIVERED },
  { value: "CANCELLED", label: ORDER_STATUS_LABEL.CANCELLED },
];

export const SHIPMENT_STATUS_LABEL: Record<string, string> = {
  PENDING: "Chờ lấy hàng",
  PICKING: "Đang lấy hàng",
  IN_TRANSIT: "Đang vận chuyển",
  DELIVERED: "Đã giao",
  FAILED: "Giao thất bại",
  RETURNED: "Hoàn hàng",
  CANCELLED: "Đã hủy",
};
