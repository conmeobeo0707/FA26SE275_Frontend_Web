import type { StatusTone } from "@/lib/statusStyles"
import type { ApiExpenseVoucherStatus, ExpenseCategoryType } from "@/types"

// The BE has only two states: a voucher is ACTIVE as soon as it is created (no draft or approval step), or CANCELLED.
export const EXPENSE_STATUS_LABEL: Record<ApiExpenseVoucherStatus, string> = {
  ACTIVE: "Hoạt động",
  CANCELLED: "Đã hủy",
}
export const EXPENSE_STATUS_TONE: Record<ApiExpenseVoucherStatus, StatusTone> = {
  ACTIVE: "success",
  CANCELLED: "danger",
}

export const EXPENSE_CATEGORY_TYPE_LABEL: Record<ExpenseCategoryType, string> = {
  SALARY: "Lương",
  RENT: "Thuê mặt bằng",
  MARKETING: "Marketing",
  SHIPPING: "Vận chuyển",
  UTILITY: "Tiện ích",
  REFUND: "Hoàn tiền",
  OTHER: "Khác",
}

// BE `ExpenseVoucherServiceImpl.create/update` rejects non-managers with `REQUIRE_MANAGER_ROLE`
// when the category type is SALARY — there is no per-category flag in `ExpenseCategoryResponse`.
const MANAGER_ONLY_CATEGORY_TYPES: ReadonlySet<ExpenseCategoryType> = new Set<ExpenseCategoryType>(["SALARY"])

/** `type` is undefined when the voucher's category is no longer in the list. */
export const canUseCategoryType = (type: ExpenseCategoryType | undefined, isManager: boolean): boolean =>
  isManager || !type || !MANAGER_ONLY_CATEGORY_TYPES.has(type)
