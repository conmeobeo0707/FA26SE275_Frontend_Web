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

/**
 * What staff should know about a category type, or `null`. SALARY is manager-only (see below);
 * the BE creates SHIPPING vouchers for replacement orders and REFUND vouchers for completed refunds.
 */
export const EXPENSE_CATEGORY_TYPE_NOTE: Partial<Record<ExpenseCategoryType, string>> = {
  SALARY: "Chỉ Quản lý được tạo phiếu",
  SHIPPING: "Hệ thống tự tạo khi giao đơn bù",
  REFUND: "Hệ thống tự tạo khi hoàn tiền khiếu nại",
}

// BE `ExpenseVoucherServiceImpl.create/update` rejects non-managers with `REQUIRE_MANAGER_ROLE`
// when the category type is SALARY — there is no per-category flag in `ExpenseCategoryResponse`.
const MANAGER_ONLY_CATEGORY_TYPES: ReadonlySet<ExpenseCategoryType> = new Set<ExpenseCategoryType>(["SALARY"])

/** `type` is undefined when the voucher's category is no longer in the list. */
export const canUseCategoryType = (type: ExpenseCategoryType | undefined, isManager: boolean): boolean =>
  isManager || !type || !MANAGER_ONLY_CATEGORY_TYPES.has(type)

/** Form state. The amount stays a string while it is being typed. */
export interface ExpenseVoucherForm {
  categoryId: string
  amount: string
  description: string
}

/** BE `reason` is `@Size(max = 500)`. */
export const EXPENSE_DESCRIPTION_MAX = 500

/** Vietnamese message for the first rule the form breaks, or `null` if it can be saved. */
export function findExpenseFormError(form: ExpenseVoucherForm): string | null {
  if (!form.categoryId) return "Vui lòng chọn danh mục."
  // BE: `@DecimalMin("0.01")`.
  if (!(Number(form.amount) >= 0.01)) return "Số tiền phải lớn hơn 0."
  if (!form.description.trim()) return "Vui lòng nhập mô tả."
  return null
}
