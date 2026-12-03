import axios from "axios";
import type { RecipeImportRowError } from "@/types";

/** Optional lookups a caller can supply so coded messages can name the offending row. */
export interface ApiErrorContext {
  /** Resolves a catalog / recipe-row id found in the error's `data` to a display name. */
  itemName?: (id: string) => string | undefined;
}

type ApiErrorData = Record<string, unknown>;

/**
 * Pulls the backend's `ApiResponse.message` out of an axios error, with an optional per-status override.
 * A BE error `code` with a Vietnamese entry in `API_ERROR_MESSAGES` wins over both; codes with no entry
 * (every other module) keep the old behaviour. The BE `message` is English and meant for devs/logs — for
 * recipe flows use `getRecipeErrorMessage`, which never surfaces it.
 */
export function getApiErrorMessage(
  error: unknown,
  fallback: string,
  byStatus?: Partial<Record<number, string>>,
  context?: ApiErrorContext,
): string {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    const coded = getCodedErrorMessage(error, context);
    if (coded) return coded;
    const status = error.response?.status;
    if (status !== undefined && byStatus?.[status]) return byStatus[status] as string;
    return error.response?.data?.message ?? fallback;
  }
  return fallback;
}

/**
 * With `responseType: "blob"` the error body is a Blob as well. Parses it in place so the helpers here can
 * read `code`/`message`, and returns the same error.
 */
export async function readBlobError(error: unknown): Promise<unknown> {
  if (axios.isAxiosError(error) && error.response?.data instanceof Blob) {
    try {
      error.response.data = JSON.parse(await error.response.data.text());
    } catch {
      // Not JSON (e.g. a proxy error page): the status alone decides the message.
    }
  }
  return error;
}

export function getApiErrorStatus(error: unknown): number | undefined {
  return axios.isAxiosError(error) ? error.response?.status : undefined;
}

/**
 * Backend error enum code (e.g. `TOOL_NAME_ALREADY_EXISTS`) — `ApiResponse.code`, set for every
 * `AppException`. Errors that don't go through `AppException` (`@Valid`, `ResponseStatusException`,
 * 500s) carry no code.
 */
export function getApiErrorCode(error: unknown): string | undefined {
  if (!axios.isAxiosError<{ code?: string }>(error)) return undefined;
  return error.response?.data?.code ?? undefined;
}

/** `ApiResponse.data` of an error response when it is an object (step errors carry ids and quantities here). */
function getApiErrorData(error: unknown): ApiErrorData {
  if (!axios.isAxiosError<{ data?: unknown }>(error)) return {};
  const data = error.response?.data?.data;
  return typeof data === "object" && data !== null && !Array.isArray(data) ? (data as ApiErrorData) : {};
}

/** "Bước 2 · Bột mì: " — which step / row an error is about, from whatever the BE put in `data`. */
function errorSubject(data: ApiErrorData, context?: ApiErrorContext): string {
  const parts: string[] = [];
  if (typeof data.stepNumber === "number") parts.push(`Bước ${data.stepNumber}`);
  for (const key of ["ingredientId", "recipeIngredientId", "toolId", "recipeToolId"]) {
    const id = data[key];
    const name = typeof id === "string" ? context?.itemName?.(id) : undefined;
    if (name) {
      parts.push(name);
      break;
    }
  }
  return parts.length ? `${parts.join(" · ")}: ` : "";
}

const NAME_ERRORS: Record<string, string> = {
  NAME_REQUIRED: "Tên không được để trống.",
  INVALID_INGREDIENT_NAME: "Tên nguyên liệu không hợp lệ hoặc đang để trống.",
  TOOL_NAME_ALREADY_EXISTS: "Tên dụng cụ này đã tồn tại.",
  CATEGORY_NAME_ALREADY_EXISTS: "Tên danh mục này đã tồn tại.",
  NAME_ALREADY_IN_USE: "Tên này đã được sử dụng.",
  INVALID_UNIT_NAME: "Tên đơn vị không hợp lệ hoặc đang để trống.",
};

/** Plain code → Vietnamese message. */
const STATIC_ERRORS: Record<string, string> = {
  ...NAME_ERRORS,
  RECIPE_NOT_FOUND: "Không tìm thấy công thức.",
  RECIPE_PDF_EXPORT_FAILED: "Không tạo được file PDF, vui lòng thử lại.",
  RECIPE_ACCESS_DENIED: "Bạn không có quyền chỉnh sửa hoặc xóa công thức này.",
  PERSONAL_STATUS_LOCKED: "Chỉ chủ sở hữu mới đặt được trạng thái Cá nhân.",
  INVALID_RECIPE_STATUS: "Chỉ đổi được trạng thái công thức sang Đã đăng, Ẩn hoặc Nháp.",
  RECIPE_STEP_NOT_FOUND: "Không tìm thấy bước này.",
  RECIPE_STEP_INGREDIENT_NOT_FOUND: "Không tìm thấy nguyên liệu của bước này.",
  RECIPE_STEP_TOOL_NOT_FOUND: "Không tìm thấy dụng cụ của bước này.",
  RECIPE_INGREDIENT_NOT_FOUND: "Không tìm thấy nguyên liệu của công thức.",
  RECIPE_TOOL_NOT_FOUND: "Không tìm thấy dụng cụ của công thức.",
  TOOL_NOT_FOUND: "Không tìm thấy dụng cụ.",
  CATEGORY_NOT_FOUND: "Không tìm thấy danh mục.",
  INGREDIENT_NOT_FOUND: "Không tìm thấy nguyên liệu trong danh mục — hãy chọn lại.",
  ALIAS_NOT_FOUND: "Không tìm thấy tên gọi khác này.",
  ALIAS_ALREADY_EXISTS: "Tên gọi khác này đã tồn tại.",
  DUPLICATE_NAMES_IN_REQUEST: "Có tên bị lặp trong danh sách vừa nhập.",
  USER_NOT_FOUND: "Không tìm thấy người dùng.",
  INVALID_REQUEST: "Dữ liệu không hợp lệ. Vui lòng kiểm tra lại.",
  // Catalog status (PUBLISHED / AI_GENERATED) and catalog deletes
  NOT_PUBLISHED: "Có nguyên liệu, dụng cụ hoặc đơn vị chưa được duyệt trong danh mục — hãy chọn mục đã duyệt.",
  STATUS_FORBIDDEN: "Bạn không có quyền xem các mục chưa được duyệt.",
  ALREADY_PUBLISHED: "Mục này đã được duyệt rồi.",
  INGREDIENT_IN_USE: "Nguyên liệu đang được dùng trong công thức nên không thể xóa.",
  TOOL_IN_USE: "Dụng cụ đang được dùng trong công thức nên không thể xóa.",
  // Measurement units
  UNIT_NOT_FOUND: "Không tìm thấy đơn vị — hãy chọn lại.",
  UNIT_IN_USE: "Đơn vị đang được dùng trong công thức nên không thể xóa.",
  // Comments
  COMMENT_NOT_FOUND: "Không tìm thấy bình luận.",
  PARENT_COMMENT_NOT_FOUND: "Bình luận gốc không còn tồn tại.",
  COMMENT_ACCESS_DENIED: "Bạn chỉ có thể sửa hoặc xóa bình luận của chính mình.",
  COMMENT_ALREADY_DELETED: "Bình luận này đã bị xóa.",
  PARENT_RECIPE_MISMATCH: "Bình luận gốc không thuộc công thức này.",
  // Vouchers — applying one to an order (BE `VoucherErrorCode`)
  VOUCHER_NOT_FOUND: "Mã voucher không tồn tại.",
  VOUCHER_NOT_ACTIVE: "Voucher đang tạm tắt.",
  VOUCHER_NOT_STARTED: "Voucher chưa đến ngày áp dụng.",
  VOUCHER_EXPIRED: "Voucher đã hết hạn.",
  VOUCHER_OUT_OF_STOCK: "Voucher đã hết lượt sử dụng.",
  VOUCHER_MIN_ORDER_NOT_MET: "Đơn hàng chưa đạt giá trị tối thiểu để dùng voucher này.",
  VOUCHER_USAGE_LIMIT_REACHED: "Khách hàng đã dùng hết số lần cho phép của voucher này.",
  // Vouchers — manager CRUD
  VOUCHER_CODE_EXISTED: "Mã voucher đã tồn tại.",
  VOUCHER_INVALID_DATE_RANGE: "Ngày kết thúc phải sau ngày bắt đầu.",
  VOUCHER_INVALID_DISCOUNT_VALUE: "Giá trị giảm không hợp lệ.",
  VOUCHER_ALREADY_USED_BY_USAGE: "Voucher đã có lượt sử dụng nên không thể đổi trường này.",
  VOUCHER_QUANTITY_BELOW_USED: "Tổng số lượng không được nhỏ hơn số lượt đã dùng.",
  REQUEST_QUOTE_NOT_FOUND: "Không tìm thấy yêu cầu đặt sỉ.",
  REQUEST_QUOTE_CUSTOMER_MISMATCH: "Yêu cầu đặt sỉ thuộc về khách hàng khác.",
  REQUEST_QUOTE_INVALID_STATUS_TRANSITION: "Trạng thái hiện tại của yêu cầu không cho phép thao tác này.",
  REQUEST_QUOTE_NOT_HANDLER: "Chỉ người đã nhận xử lý hoặc Manager mới được thao tác trên yêu cầu đang xử lý.",
};

const STEP_TYPE_LABEL: Record<string, string> = { PREPARATION: "sơ chế", COOKING: "nấu" };

/** Codes whose message depends on `data` (ids, step number, quantities). */
const DYNAMIC_ERRORS: Record<string, (data: ApiErrorData, context?: ApiErrorContext) => string> = {
  STEP_INGREDIENT_DUPLICATE: (d, c) => `${errorSubject(d, c)}Nguyên liệu này đã có trong bước.`,
  STEP_TOOL_DUPLICATE: (d, c) => `${errorSubject(d, c)}Dụng cụ này đã có trong bước.`,
  DUPLICATE_ITEM_IDS: (d) =>
    `${d.itemType === "tool" ? "Một dụng cụ" : "Một nguyên liệu"} xuất hiện nhiều lần trong ${d.scope === "recipe step" ? "cùng một bước" : "công thức"}.`,
  STEP_QUANTITY_EXCEEDS_RECIPE: (d, c) =>
    `${errorSubject(d, c)}Số lượng ở các bước (${d.total ?? d.quantity}) vượt số lượng của công thức (${d.recipeQuantity}).`,
  STEP_QUANTITY_MISMATCH: (d, c) =>
    `${errorSubject(d, c)}Tổng số lượng ở các bước (${d.total}) phải bằng đúng số lượng của công thức (${d.recipeQuantity}).`,
  STEP_ITEM_NOT_IN_RECIPE: (d, c) => `${errorSubject(d, c)}Mục này chưa có trong danh sách của công thức.`,
  RECIPE_ITEM_USED_BY_STEPS: (d, c) => `${errorSubject(d, c)}Mục này vẫn đang được dùng ở các bước, hãy gỡ khỏi bước trước.`,
  RECIPE_QUANTITY_BELOW_STEP_USAGE: (d, c) =>
    `${errorSubject(d, c)}Số lượng của công thức (${d.recipeQuantity}) nhỏ hơn số lượng đã dùng ở các bước (${d.used ?? d.maxUsed}).`,
  // data: { field: "prepTimeMinutes" | "cookTimeMinutes", stepType, recipeMinutes, stepsTotalMinutes, stepNumbers }
  STEP_DURATION_MISMATCH: (d) => {
    const timeLabel = d.field === "cookTimeMinutes" ? "Thời gian nấu" : "Thời gian chuẩn bị";
    const stepType = typeof d.stepType === "string" ? STEP_TYPE_LABEL[d.stepType] ?? d.stepType : "";
    const steps = Array.isArray(d.stepNumbers) && d.stepNumbers.length ? ` (bước ${d.stepNumbers.join(", ")})` : "";
    return `Tổng thời gian các bước ${stepType}${steps} là ${d.stepsTotalMinutes} phút, phải bằng ${timeLabel.toLowerCase()} của công thức (${d.recipeMinutes} phút).`;
  },
};

/** Vietnamese message for an error that carries a known BE `code`, or `undefined`. */
function getCodedErrorMessage(error: unknown, context?: ApiErrorContext): string | undefined {
  const code = getApiErrorCode(error);
  if (!code) return undefined;
  const dynamic = DYNAMIC_ERRORS[code];
  if (dynamic) return dynamic(getApiErrorData(error), context);
  return STATIC_ERRORS[code];
}

const RECIPE_STATUS_ERRORS: Partial<Record<number, string>> = {
  400: "Dữ liệu gửi lên không hợp lệ. Vui lòng kiểm tra lại các trường bắt buộc.",
  403: "Bạn không có quyền thực hiện thao tác này.",
  404: "Không tìm thấy dữ liệu yêu cầu.",
  // Only uncoded 409 on recipes: "Media was modified by another request".
  409: "Ảnh/video đang được cập nhật bởi thao tác khác. Vui lòng thử lại.",
  413: "Tệp tải lên quá lớn.",
  500: "Có lỗi hệ thống, vui lòng thử lại.",
};

/**
 * Error message for recipe / catalog flows: BE `code` first, then a generic Vietnamese message for the
 * status, then `fallback`. Never returns the BE's English `message`.
 */
export function getRecipeErrorMessage(error: unknown, fallback: string, context?: ApiErrorContext): string {
  const coded = getCodedErrorMessage(error, context);
  if (coded) return coded;
  const status = getApiErrorStatus(error);
  return (status !== undefined && RECIPE_STATUS_ERRORS[status]) || fallback;
}

/**
 * Name-input error message for a Tool/RecipeCategory/Ingredient create-or-update failure, or `undefined`
 * if the error isn't a name error (callers then show their own Vietnamese fallback).
 */
export function getDuplicateNameErrorMessage(error: unknown): string | undefined {
  const code = getApiErrorCode(error);
  return code ? NAME_ERRORS[code] : undefined;
}

function isRowErrorArray(value: unknown): value is RecipeImportRowError[] {
  return Array.isArray(value) && value.every((item) => typeof item === "object" && item !== null && "message" in item);
}

/**
 * Row-level validation errors from a failed `POST /api/v1/recipes/import` (400). BE puts the
 * `RecipeImportRowError[]` list on `data`; `errors` is kept as a defensive fallback.
 */
export function getRecipeImportRowErrors(error: unknown): RecipeImportRowError[] | undefined {
  if (!axios.isAxiosError<{ data?: unknown; errors?: unknown }>(error)) return undefined;
  const body = error.response?.data;
  if (isRowErrorArray(body?.data)) return body.data;
  if (isRowErrorArray(body?.errors)) return body.errors;
  return undefined;
}
