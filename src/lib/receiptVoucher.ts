import type { ApiReceiptCategoryType, ApiReceiptVoucher } from "@/types"

export const RECEIPT_CATEGORY_TYPE_LABEL: Record<ApiReceiptCategoryType, string> = {
  SALE: "Bán hàng",
  SETTLEMENT: "Tất toán",
  OTHER: "Khác",
}

/** What each type is for: the BE files PayOS payments under SALE and Goship COD settlements under SETTLEMENT. */
export const RECEIPT_CATEGORY_TYPE_USAGE: Record<ApiReceiptCategoryType, string> = {
  SALE: "Khách thanh toán online (PayOS)",
  SETTLEMENT: "Goship đối soát tiền COD",
  OTHER: "Khoản thu nhập tay",
}

/** Vouchers made from a customer payment have no creator. */
export const receiptCreatorName = (voucher: ApiReceiptVoucher): string =>
  voucher.createdBy?.fullName ?? (voucher.paymentId ? "Hệ thống (tự động)" : "—")

/** Made by the system from a customer payment (PayOS or a COD settlement), not by a person. */
export const isAutoReceipt = (voucher: ApiReceiptVoucher): boolean => voucher.paymentId != null
