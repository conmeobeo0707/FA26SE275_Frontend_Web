import type { ApiReceiptCategoryType, ApiReceiptVoucher } from "@/types"

export const RECEIPT_CATEGORY_TYPE_LABEL: Record<ApiReceiptCategoryType, string> = {
  SALE: "Bán hàng",
  SETTLEMENT: "Tất toán",
  OTHER: "Khác",
}

/** Vouchers made from a customer payment have no creator. */
export const receiptCreatorName = (voucher: ApiReceiptVoucher): string =>
  voucher.createdBy?.fullName ?? (voucher.paymentId ? "Hệ thống (tự động)" : "—")
