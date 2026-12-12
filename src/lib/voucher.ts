import { formatVND } from "@/lib/format";
import type { StatusTone } from "@/lib/statusStyles";
import type { ApiVoucher, CreateVoucherRequest, VoucherDiscountType, VoucherDisplayStatus } from "@/types";

export const VOUCHER_STATUSES: VoucherDisplayStatus[] = [
  "UPCOMING",
  "RUNNING",
  "EXPIRED",
  "OUT_OF_STOCK",
  "DISABLED",
];

export const VOUCHER_STATUS_LABEL: Record<VoucherDisplayStatus, string> = {
  UPCOMING: "Sắp diễn ra",
  RUNNING: "Đang áp dụng",
  EXPIRED: "Đã hết hạn",
  OUT_OF_STOCK: "Hết lượt",
  DISABLED: "Đã tắt",
};

export const VOUCHER_STATUS_TONE: Record<VoucherDisplayStatus, StatusTone> = {
  UPCOMING: "warning",
  RUNNING: "success",
  EXPIRED: "neutral",
  OUT_OF_STOCK: "danger",
  DISABLED: "neutral",
};

export function formatDiscount(voucher: ApiVoucher): string {
  return voucher.discountType === "PERCENT"
    ? `${voucher.discountValue.toLocaleString("vi-VN")}%`
    : formatVND(voucher.discountValue);
}

/** Form state. Numbers stay strings while they are being typed. */
export interface VoucherForm {
  code: string;
  name: string;
  description: string;
  discountType: VoucherDiscountType;
  discountValue: string;
  maxDiscountAmount: string;
  minOrderValue: string;
  totalQuantity: string;
  maxUsagePerCustomer: string;
  startDate: string;
  endDate: string;
}

export const EMPTY_VOUCHER_FORM: VoucherForm = {
  code: "",
  name: "",
  description: "",
  discountType: "PERCENT",
  discountValue: "",
  maxDiscountAmount: "",
  minOrderValue: "",
  totalQuantity: "",
  maxUsagePerCustomer: "1",
  startDate: "",
  endDate: "",
};

export function toVoucherForm(voucher: ApiVoucher): VoucherForm {
  return {
    code: voucher.code,
    name: voucher.name,
    description: voucher.description ?? "",
    discountType: voucher.discountType,
    discountValue: String(voucher.discountValue),
    maxDiscountAmount: voucher.maxDiscountAmount == null ? "" : String(voucher.maxDiscountAmount),
    minOrderValue: voucher.minOrderValue == null ? "" : String(voucher.minOrderValue),
    totalQuantity: String(voucher.totalQuantity),
    maxUsagePerCustomer: String(voucher.maxUsagePerCustomer),
    startDate: voucher.startDate.slice(0, 16),
    endDate: voucher.endDate.slice(0, 16),
  };
}

function optionalNumber(value: string): number | undefined {
  return value.trim() === "" ? undefined : Number(value);
}

/** Vietnamese message for the first rule the form breaks, or `null`. `editing` is the voucher being updated, if any. */
export function findVoucherFormError(form: VoucherForm, editing: ApiVoucher | null): string | null {
  const discountValue = Number(form.discountValue);
  const totalQuantity = Number(form.totalQuantity);
  const maxUsagePerCustomer = Number(form.maxUsagePerCustomer);
  const maxDiscountAmount = optionalNumber(form.maxDiscountAmount);
  const minOrderValue = optionalNumber(form.minOrderValue);

  if (!form.name.trim()) return "Vui lòng nhập tên voucher.";
  if (!editing && form.code.trim() && !/^[A-Za-z0-9_-]{1,50}$/.test(form.code.trim())) {
    return "Mã voucher chỉ được gồm chữ không dấu, số, dấu gạch dưới hoặc gạch ngang (tối đa 50 ký tự).";
  }
  if (!Number.isFinite(discountValue) || discountValue <= 0) {
    return "Giá trị giảm phải lớn hơn 0.";
  }
  if (!Number.isInteger(totalQuantity) || totalQuantity < 1) {
    return "Tổng số lượt phải là số nguyên từ 1 trở lên.";
  }
  if (!Number.isInteger(maxUsagePerCustomer) || maxUsagePerCustomer < 1) {
    return "Số lượt tối đa mỗi khách phải là số nguyên từ 1 trở lên.";
  }
  if (maxDiscountAmount !== undefined && (!Number.isFinite(maxDiscountAmount) || maxDiscountAmount <= 0)) {
    return "Mức giảm tối đa phải lớn hơn 0.";
  }
  if (minOrderValue !== undefined && (!Number.isFinite(minOrderValue) || minOrderValue < 0)) {
    return "Giá trị đơn tối thiểu không được âm.";
  }
  if (!form.startDate || !form.endDate || form.startDate >= form.endDate) {
    return "Thời gian kết thúc phải sau thời gian bắt đầu.";
  }
  if (editing?.usedQuantity && totalQuantity < editing.totalQuantity) {
    return "Voucher đã được sử dụng nên chỉ có thể tăng tổng số lượt.";
  }
  return null;
}

/** Call after `findVoucherFormError`. The code is only sent when creating; left blank, the BE generates one. */
export function buildVoucherRequest(form: VoucherForm, isNew: boolean): CreateVoucherRequest {
  return {
    ...(isNew ? { code: form.code.trim().toUpperCase() || undefined } : {}),
    name: form.name.trim(),
    description: form.description.trim() || undefined,
    discountType: form.discountType,
    discountValue: Number(form.discountValue),
    maxDiscountAmount: form.discountType === "PERCENT" ? optionalNumber(form.maxDiscountAmount) : undefined,
    minOrderValue: optionalNumber(form.minOrderValue),
    totalQuantity: Number(form.totalQuantity),
    maxUsagePerCustomer: Number(form.maxUsagePerCustomer),
    startDate: form.startDate,
    endDate: form.endDate,
  };
}
