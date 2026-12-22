import axios from "axios";
import type { RecipeImportRowError } from "@/types";
import { ORDER_STATUS_LABEL } from "@/lib/orderStatus";

/** Optional lookups a caller can supply so coded messages can name the offending row. */
export interface ApiErrorContext {
  /** Resolves a catalog / recipe-row id found in the error's `data` to a display name. */
  itemName?: (id: string) => string | undefined;
}

type ApiErrorData = Record<string, unknown>;

/**
 * Vietnamese message for an API error. In order: the BE `code`, the caller's per-status text, 413 (no code), then
 * `fallback`. The BE's own `message` is never shown; an error nothing matches is logged.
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
    if (status === 413) return RECIPE_STATUS_ERRORS[413] as string;
    logUnmappedApiError(error);
  }
  return fallback;
}

const loggedErrors = new WeakSet<object>();

/** Logs an error response that has no Vietnamese text yet, once per error (callers may run during render). */
export function logUnmappedApiError(error: unknown): void {
  if (!axios.isAxiosError<{ code?: string; message?: string }>(error) || !error.response) return;
  if (loggedErrors.has(error)) return;
  loggedErrors.add(error);
  const { status, data } = error.response;
  console.warn("[apiError] unmapped", {
    method: error.config?.method,
    url: error.config?.url,
    status,
    code: data?.code,
    message: data?.message,
  });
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

/**
 * The system expense category (REFUND, SHIPPING…) a support request or an order step needs is missing.
 * BE round 3 renamed `EXPENSE_CATEGORY_NOT_FOUND` to `SYSTEM_EXPENSE_CATEGORY_MISSING` for this case.
 * TODO: drop the old code once BE `feature/fix-error-msg-codes` (round 3) is merged into dev.
 */
export function isSystemExpenseCategoryMissing(error: unknown): boolean {
  const code = getApiErrorCode(error);
  return code === "SYSTEM_EXPENSE_CATEGORY_MISSING" || code === "EXPENSE_CATEGORY_NOT_FOUND";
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

  // Shared (BE `CommonErrorCode`)
  VALIDATION_FAILED: "Dữ liệu nhập chưa hợp lệ. Vui lòng kiểm tra lại các trường.",
  MALFORMED_REQUEST: "Yêu cầu gửi lên không hợp lệ. Vui lòng tải lại trang và thử lại.",
  ENDPOINT_NOT_FOUND: "Chức năng này không còn khả dụng. Vui lòng tải lại trang.",
  METHOD_NOT_ALLOWED: "Chức năng này không còn khả dụng. Vui lòng tải lại trang.",
  CONCURRENT_MODIFICATION: "Dữ liệu vừa được người khác cập nhật. Vui lòng tải lại rồi thử lại.",
  DATA_CONFLICT: "Dữ liệu trùng với một bản ghi vừa được lưu. Vui lòng tải lại rồi thử lại.",
  UPLOAD_TOO_LARGE: "Tệp tải lên quá lớn (tối đa 250 MB).",
  INTERNAL_ERROR: "Có lỗi hệ thống, vui lòng thử lại.",

  RECIPE_NOT_FOUND: "Không tìm thấy công thức.",
  RECIPE_NOT_PUBLISHED: "Công thức không tồn tại hoặc chưa được đăng.",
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
  CATEGORY_IN_USE: "Danh mục đang có công thức nên không thể xóa.",
  // Measurement units
  UNIT_NOT_FOUND: "Không tìm thấy đơn vị — hãy chọn lại.",
  UNIT_IN_USE: "Đơn vị đang được dùng trong công thức nên không thể xóa.",
  // Comments
  COMMENT_NOT_FOUND: "Không tìm thấy bình luận.",
  PARENT_COMMENT_NOT_FOUND: "Bình luận gốc không còn tồn tại.",
  COMMENT_ACCESS_DENIED: "Bạn chỉ có thể sửa hoặc xóa bình luận của chính mình.",
  COMMENT_ALREADY_DELETED: "Bình luận này đã bị xóa.",
  RATING_NOT_FOUND: "Không tìm thấy đánh giá.",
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
  REQUEST_QUOTE_INVALID_STATUS_TRANSITION: "Trạng thái yêu cầu đã thay đổi, vui lòng tải lại.",
  REQUEST_QUOTE_NOT_HANDLER: "Chỉ người đã nhận xử lý hoặc Manager mới được thao tác trên yêu cầu đang xử lý.",
  REQUEST_QUOTE_ALREADY_HANDLED: "Yêu cầu đã được xử lý hoặc không còn khả dụng.",
  REQUEST_QUOTE_ITEMS_MISMATCH: "Sản phẩm và số lượng phải khớp với yêu cầu đặt sỉ.",
  REQUEST_QUOTE_MANUAL_DISCOUNT: "Đơn từ yêu cầu đặt sỉ dùng mức giảm đã tính, không nhập giảm giá tay được.",
  REQUEST_QUOTE_CANNOT_EDIT: "Chỉ sửa được yêu cầu đặt sỉ khi đang chờ nhận.",
  REQUEST_QUOTE_CANNOT_CANCEL: "Trạng thái hiện tại của yêu cầu không cho phép hủy.",
  DUPLICATE_ITEM: "Có sản phẩm bị lặp trong yêu cầu.",

  // Codes below are shared by several BE modules with the same meaning (Order / RequestQuote /
  // CustomerAddress / Warehouse / Product), so one message fits all of them.
  CUSTOMER_NOT_FOUND: "Không tìm thấy khách hàng.",
  PRODUCT_UNIT_NOT_FOUND: "Không tìm thấy đơn vị sản phẩm — có thể đã bị xóa.",
  PRODUCT_NOT_AVAILABLE: "Có sản phẩm hoặc đơn vị hiện không còn bán.",
  INSUFFICIENT_STOCK: "Tồn kho không đủ cho số lượng yêu cầu.",
  EMAIL_ALREADY_EXISTS: "Đã có tài khoản dùng email này.",
  NOT_FOUND: "Không tìm thấy dữ liệu, có thể đã bị xóa. Hãy tải lại trang.",
  CONFLICT: "Dữ liệu đã thay đổi hoặc trạng thái hiện tại không cho phép thao tác này. Hãy tải lại trang và thử lại.",
  FORBIDDEN: "Bạn không có quyền thực hiện thao tác này.",
  UNAUTHENTICATED: "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.",

  // Warehouse
  EXPIRY_DISCOUNT_STOCK_CHANGED: "Số lượng hàng giảm giá sắp hết hạn đã thay đổi. Vui lòng kiểm tra giỏ hàng và đặt lại đơn.",
  PRODUCT_DISCONTINUED: "Có sản phẩm trong đơn đã ngừng bán.",
  ORDER_RESERVATION_NOT_ACTIVE: "Đơn không còn được giữ hàng nên không thể tiếp tục thanh toán hoặc xuất kho.",
  LOT_LOCKED_BY_STOCKTAKE: "Lô hàng đang được kiểm kê. Hãy thử lại sau khi kiểm kê xong.",
  STOCK_RESTORE_LOT_MISSING: "Lô hàng của đơn không còn nên không thể hoàn kho. Vui lòng liên hệ quản trị viên.",
  STOCK_IN_NOT_PENDING: "Phiếu nhập đã hoàn tất hoặc đã hủy. Vui lòng tải lại phiếu.",
  STOCK_IN_EXPIRY_DATE_REQUIRED: "Hãy nhập hạn sử dụng cho mọi sản phẩm trước khi hoàn tất phiếu nhập.",
  STOCK_IN_EXPIRY_DATE_PAST: "Có sản phẩm đã quá hạn sử dụng nên không thể nhập kho.",
  STOCK_IN_PAID_EXCEEDS_TOTAL: "Số tiền đã trả không được lớn hơn tổng tiền phiếu nhập.",
  STOCK_IN_DATE_IN_FUTURE: "Ngày nhập không được ở tương lai.",
  STOCK_IN_NOT_FOUND: "Không tìm thấy phiếu nhập.",
  AMOUNT_OUT_OF_RANGE: "Số tiền vượt mức cho phép. Hãy kiểm tra số lượng và đơn giá.",
  STOCK_OUT_ALREADY_APPROVED: "Phiếu xuất hủy đã được duyệt trước đó.",
  STOCK_OUT_NOT_APPROVED: "Phiếu xuất hủy chưa được duyệt.",
  STOCK_OUT_ALREADY_STARTED: "Phiếu này đã được bắt đầu xử lý.",
  STOCK_OUT_NOT_STARTED: "Hãy bắt đầu xử lý trước khi hoàn tất phiếu.",
  STOCK_OUT_NOT_PENDING: "Phiếu xuất đã kết thúc nên không thể thao tác.",
  STOCK_OUT_INVALID_TYPE: "Thao tác này chỉ áp dụng cho phiếu xuất hủy.",
  WAREHOUSE_NOTE_NOT_ASSIGNED: "Bạn không phải nhân viên được giao xử lý phiếu này.",
  LOT_DISPOSAL_PENDING: "Lô hàng đã có phiếu xuất hủy đang chờ xử lý.",
  STOCKTAKE_DISPOSAL_PENDING: "Phiếu kiểm kê đã có phiếu xuất hủy đang chờ xử lý.",
  STOCKTAKE_NOTHING_TO_DISPOSE: "Phiếu kiểm kê không có hàng cần hủy.",
  DISPOSAL_STOCK_CHANGED: "Dữ liệu kiểm kê hoặc tồn kho đã thay đổi. Vui lòng tải lại phiếu.",
  LOT_EMPTY: "Lô hàng không còn số lượng để hủy.",
  LOT_NOT_EXPIRED: "Lô hàng chưa hết hạn sử dụng.",
  DISPOSAL_LOT_REQUIRED: "Hãy chọn lô hàng cần hủy.",
  LOT_PRODUCT_MISMATCH: "Lô hàng không thuộc sản phẩm đã chọn.",
  STOCK_OUT_REJECT_REASON_INVALID: "Nhập lý do từ chối, tối đa 1000 ký tự.",
  STOCK_OUT_NOT_FOUND: "Không tìm thấy phiếu xuất.",
  LOT_NOT_FOUND: "Không tìm thấy lô hàng.",
  DISPOSAL_STOCKTAKE_MISMATCH: "Các dòng xuất hủy không khớp với kết quả kiểm kê.",
  DISPOSAL_EMPTY: "Phiếu xuất hủy phải có ít nhất một dòng hàng.",
  STOCKTAKE_INVALID_STATUS: "Trạng thái hiện tại của phiếu kiểm kê không cho phép thao tác này. Hãy tải lại phiếu.",
  STOCKTAKE_LOT_CHANGED: "Tồn kho của lô đã thay đổi trong lúc kiểm kê. Cần hủy và tạo lại phiếu.",
  STOCKTAKE_COUNT_INCOMPLETE: "Hãy nhập số lượng thực tế cho tất cả các lô.",
  STOCKTAKE_DIFF_REASON_REQUIRED: "Hãy nhập lý do cho tất cả các lô có chênh lệch.",
  STOCKTAKE_DAMAGE_REASON_REQUIRED: "Hãy nhập lý do cho lô có hàng hỏng.",
  LOT_HAS_ACTIVE_RESERVATION: "Có lô đang được giữ hàng cho đơn đặt hàng. Hãy thử lại khi đơn đã được xử lý.",
  LOT_HELD_FOR_DISPOSAL: "Có lô đang được giữ cho phiếu xuất hủy đã duyệt.",
  STOCKTAKE_DISPOSAL_APPROVED: "Phiếu xuất hủy liên quan đã được duyệt. Không thể hủy phiếu kiểm kê.",
  STOCKTAKE_PRODUCT_NO_LOTS: "Sản phẩm không có lô hàng để kiểm kê.",
  STOCKTAKE_PRODUCT_DUPLICATE: "Có sản phẩm được chọn nhiều lần trong phiếu kiểm kê.",
  STOCKTAKE_ASSIGNEE_INVALID: "Hãy chọn nhân viên đang hoạt động.",
  STOCKTAKE_ACTUAL_QUANTITY_INVALID: "Số lượng thực tế phải lớn hơn hoặc bằng 0.",
  STOCKTAKE_DAMAGED_QUANTITY_INVALID: "Số lượng hỏng phải từ 0 đến số lượng thực tế.",
  STOCKTAKE_RETURN_REASON_INVALID: "Nhập lý do trả kết quả, tối đa 1000 ký tự.",
  STOCKTAKE_NOT_FOUND: "Không tìm thấy phiếu kiểm kê.",
  LOT_NOT_COUNTABLE: "Lô hàng không còn khả dụng để kiểm kê.",
  STOCKTAKE_COUNT_DUPLICATE: "Có lô hàng được gửi kết quả đếm nhiều lần.",
  STOCKTAKE_ITEM_MISMATCH: "Lô hàng không thuộc sản phẩm hoặc phiếu kiểm kê này.",
  STOCKTAKE_LOT_MISSING: "Lô hàng trong phiếu kiểm kê không còn tồn tại.",
  STOCKTAKE_EMPTY: "Phiếu kiểm kê phải có ít nhất một lô hàng.",
  SUPPLIER_IN_USE: "Nhà cung cấp đã có phiếu nhập nên không thể xóa.",
  SUPPLIER_PAYMENT_EXCEEDS_DEBT: "Số tiền phân bổ vượt quá công nợ còn lại.",
  SUPPLIER_PAYMENT_TOTAL_MISMATCH: "Tổng số tiền phân bổ phải bằng số tiền thanh toán.",
  SUPPLIER_PAYMENT_NOTE_DUPLICATE: "Mỗi phiếu nhập chỉ được phân bổ một lần trong lần thanh toán.",
  SUPPLIER_PAYMENT_NOTE_INVALID: "Có phiếu nhập chưa hoàn tất hoặc không thuộc nhà cung cấp này.",
  SUPPLIER_PAYMENT_NOT_FOUND: "Không tìm thấy lần thanh toán.",
  SUPPLIER_NOT_FOUND: "Không tìm thấy nhà cung cấp.",
  COMBO_NOT_STOCKABLE: "Combo không có tồn kho riêng. Hãy chọn sản phẩm thành phần.",
  PRODUCT_UNIT_CONVERSION_INVALID: "Hệ số quy đổi của đơn vị sản phẩm không hợp lệ.",
  KEYWORD_TOO_LONG: "Từ khóa tìm kiếm không được vượt quá 100 ký tự.",
  QUANTITY_OUT_OF_RANGE: "Số lượng quy đổi ra đơn vị cơ sở quá lớn hoặc nhỏ hơn mức cho phép.",

  // Orders (BE `OrderErrorCode`)
  ORDER_NOT_FOUND: "Không tìm thấy đơn hàng.",
  ORDER_INVALID_STATUS_TRANSITION: "Không thể chuyển đơn hàng sang trạng thái này từ trạng thái hiện tại.",
  ORDER_USE_CANCEL_ENDPOINT: "Hãy dùng chức năng Hủy đơn để hủy đơn hàng.",
  ORDER_CANNOT_CANCEL: "Không thể hủy đơn hàng ở trạng thái hiện tại.",
  ORDER_NOT_DELIVERED: "Đơn hàng chưa được giao.",
  ORDER_PAYMENT_REQUIRED: "Đơn đang chờ khách thanh toán nên chưa chuyển được bước tiếp theo.",
  ORDER_NOT_AWAITING_PAYMENT: "Đơn hàng không còn ở trạng thái chờ thanh toán.",
  INVALID_DATE_RANGE: "Ngày bắt đầu phải trước ngày kết thúc.",
  DATE_RANGE_TOO_LONG: "Khoảng thời gian quá dài.",
  PRODUCT_WEIGHT_MISSING: "Có đơn vị sản phẩm chưa khai báo khối lượng nên chưa tính được phí vận chuyển.",

  // Shipping (BE `ShipmentErrorCode`)
  SHIPMENT_NOT_FOUND: "Không tìm thấy vận đơn.",
  GOSHIP_UNAVAILABLE: "Đơn vị vận chuyển đang không phản hồi. Vui lòng thử lại sau.",
  GOSHIP_CREATE_FAILED: "Không tạo được vận đơn ở đơn vị vận chuyển. Vui lòng thử lại sau.",
  SHIPPING_RATE_NOT_FOUND: "Gói vận chuyển đã chọn không còn khả dụng. Hãy lấy phí vận chuyển và chọn lại.",

  // Refunds and complaints (BE `SupportErrorCode`)
  SUPPORT_REQUEST_NOT_FOUND: "Không tìm thấy yêu cầu này.",
  SUPPORT_REQUEST_NOT_PENDING: "Yêu cầu này đã có người nhận hoặc đã xử lý xong.",
  SUPPORT_REQUEST_NOT_IN_PROGRESS: "Yêu cầu chưa được nhận hoặc đã kết thúc.",
  SUPPORT_REQUEST_TYPE_MISMATCH: "Thao tác này không áp dụng cho loại yêu cầu này.",
  VIDEO_RENDER_IN_PROGRESS: "Công thức này đang có video được tạo.",
  VIDEO_RENDER_BUSY: "Đang có quá nhiều video chờ xử lý. Vui lòng thử lại sau ít phút.",
  VIDEO_RENDER_ACCESS_DENIED: "Chỉ chủ công thức hoặc Admin mới tạo hoặc hủy được video này.",
  VIDEO_RENDER_NOT_FOUND: "Không có video nào đang được tạo cho công thức này.",
  NOT_CLAIMED_BY_YOU: "Yêu cầu này do Manager khác phụ trách.",
  INVALID_FILE_URL: "Ảnh không hợp lệ. Hãy xóa và tải lại ảnh.",
  // Shared by the proof photo and the media uploads, so they must read right for a video too.
  FILE_REQUIRED: "Hãy chọn tệp.",
  FILE_TOO_LARGE: "Tệp quá lớn: ảnh tối đa 5 MB, video tối đa 100 MB.",
  TOO_MANY_FILES: "Chỉ tải được tối đa 10 ảnh mỗi lần.",
  TOTAL_SIZE_EXCEEDED: "Tổng dung lượng ảnh tối đa 25 MB mỗi lần tải.",
  FILE_READ_FAILED: "Không đọc được tệp. Hãy chọn tệp khác.",
  INVALID_IMAGE_TYPE: "Chỉ nhận ảnh JPG, PNG hoặc WebP.",
  INVALID_VIDEO_TYPE: "Chỉ nhận video MP4, MOV hoặc WebM.",
  MEDIA_NOT_FOUND: "Không tìm thấy ảnh/video này.",
  MEDIA_IN_USE: "Ảnh/video đang được sử dụng nên không xóa được.",
  // Recipe media and step numbering (BE `RecipeMediaHelper`)
  MEDIA_ALREADY_ATTACHED: "Ảnh hoặc video này đã dùng ở nơi khác, hãy tải lên tệp khác.",
  MEDIA_TYPE_MISMATCH: "Có tệp sai loại: ảnh đặt ở chỗ video hoặc ngược lại.",
  DUPLICATE_MEDIA_IDS: "Một ảnh đang được dùng hai lần trong công thức.",
  STEP_NUMBER_DUPLICATE: "Có hai bước trùng số thứ tự.",
  STEP_NUMBER_NOT_CONTINUOUS: "Số thứ tự các bước phải liên tục từ 1.",
  INVALID_FILE_TYPE: "Chỉ nhận ảnh JPG, PNG hoặc WebP.",
  FILE_STORAGE_FAILED: "Không lưu được ảnh. Vui lòng thử lại.",

  // Products
  DUPLICATE_SKU: "Mã SKU này đã được dùng.",
  PRODUCT_UNIT_NAME_DUPLICATE: "Tên đơn vị trong cùng một sản phẩm không được trùng nhau.",
  PRODUCT_BASE_UNIT_INVALID: "Sản phẩm phải có đúng một đơn vị cơ sở đang hoạt động.",
  PRODUCT_UNIT_WEIGHT_REQUIRED: "Hãy nhập khối lượng lớn hơn 0 cho đơn vị bán.",
  PRODUCT_UNIT_INACTIVE: "Đơn vị sản phẩm đã ngừng hoạt động. Hãy chọn lại đơn vị.",
  PRODUCT_BASE_UNIT_FACTOR_INVALID: "Hệ số quy đổi của đơn vị cơ sở phải bằng 1.",
  PRODUCT_UNIT_REQUIRED: "Sản phẩm phải có ít nhất một đơn vị.",
  PRODUCT_UNIT_DUPLICATE: "Có đơn vị xuất hiện nhiều lần trong yêu cầu.",
  PRODUCT_BASE_UNIT_MISSING: "Sản phẩm không có đơn vị cơ sở đang hoạt động.",
  COMBO_REQUIREMENTS_INCOMPLETE: "Combo chưa đủ thông tin thành phần nên không thể bán.",
  COMBO_EMPTY: "Combo phải có ít nhất một sản phẩm thành phần.",
  COMBO_CYCLE: "Thành phần combo không được tạo vòng lặp.",
  COMBO_ITEM_DUPLICATE: "Mỗi sản phẩm chỉ được xuất hiện một lần trong combo.",
  COMBO_ITEM_NO_BASE_UNIT: "Sản phẩm thành phần chưa có đơn vị cơ sở đang hoạt động.",
  COMBO_ITEM_NO_WEIGHT: "Đơn vị cơ sở của sản phẩm thành phần chưa có khối lượng hợp lệ.",
  COMBO_WEIGHT_OUT_OF_RANGE: "Khối lượng của mỗi đơn vị combo phải từ 1 đến 1.000.000 gram.",
  COMBO_EXPIRY_DISCOUNT_NOT_SUPPORTED: "Combo không hỗ trợ giảm giá hàng sắp hết hạn.",
  PRODUCT_NOT_COMBO: "Sản phẩm này không phải combo.",
  PRODUCT_STOCK_LIMIT_INVALID: "Tồn tối đa không được nhỏ hơn tồn tối thiểu.",
  PRODUCT_EXPIRY_DISCOUNT_INVALID: "Số ngày gần hết hạn phải từ 0 đến 3650, phần trăm giảm phải lớn hơn 0 và nhỏ hơn 100.",
  WHOLESALE_TIER_QUANTITY_INVALID: "Ngưỡng giảm giá đặt sỉ phải từ 0,01 đến 99.999.999,99 và có tối đa 2 chữ số thập phân.",
  WHOLESALE_TIER_DUPLICATE: "Ngưỡng số lượng của các bậc giảm giá đặt sỉ không được trùng nhau.",
  WHOLESALE_TIER_DISCOUNT_INVALID: "Mức giảm giá đặt sỉ phải từ 0,01% đến 99,99% và có tối đa 2 chữ số thập phân.",
  STOCK_DATA_INCONSISTENT: "Tồn kho không khớp với số lượng trong các lô. Vui lòng liên hệ quản trị viên.",
  STOCK_QUANTITY_OUT_OF_RANGE: "Tồn kho vượt mức tối đa hệ thống cho phép.",
  PRODUCT_CATEGORY_IN_USE: "Danh mục đang có sản phẩm nên không thể xóa.",
  PRODUCT_CATEGORY_NOT_FOUND: "Không tìm thấy danh mục sản phẩm.",
  PRODUCT_NOT_FOUND: "Không tìm thấy một hoặc nhiều sản phẩm.",
  PRODUCT_IMAGE_UNAVAILABLE: "Ảnh sản phẩm không còn khả dụng. Hãy tải lại ảnh.",

  // Expense / receipt vouchers and their categories
  EXPENSE_VOUCHER_NOT_FOUND: "Không tìm thấy phiếu chi.",
  EXPENSE_VOUCHER_ALREADY_CANCELLED: "Phiếu chi này đã được hủy.",
  EXPENSE_VOUCHER_CANNOT_UPDATE: "Không thể cập nhật phiếu chi này.",
  REQUIRE_MANAGER_ROLE: "Danh mục này chỉ Manager mới được dùng.",
  EXPENSE_CATEGORY_NOT_FOUND: "Không tìm thấy danh mục chi.",
  EXPENSE_CATEGORY_NAME_EXISTED: "Tên danh mục chi đã tồn tại.",
  SYSTEM_EXPENSE_CATEGORY_MISSING: "Chưa có danh mục phiếu chi hệ thống cần dùng. Manager cần tạo danh mục ở trang Phiếu chi.",
  EXPENSE_CATEGORY_IN_USE: "Danh mục chi đang được dùng trong phiếu chi nên không thể xóa.",
  RECEIPT_VOUCHER_NOT_FOUND: "Không tìm thấy phiếu thu.",
  RECEIPT_CATEGORY_NOT_MANUAL: "Phiếu thu tạo tay chỉ được dùng danh mục Khác.",
  SYSTEM_RECEIPT_CATEGORY_MISSING: "Hệ thống chưa cấu hình danh mục phiếu thu mặc định. Vui lòng liên hệ quản trị viên.",
  RECEIPT_CATEGORY_NOT_FOUND: "Không tìm thấy danh mục thu.",
  RECEIPT_CATEGORY_NAME_EXISTED: "Tên danh mục thu đã tồn tại.",
  RECEIPT_CATEGORY_IN_USE: "Danh mục thu đang được dùng trong phiếu thu nên không thể xóa.",

  // Accounts, profile, customers
  FULL_NAME_REQUIRED: "Họ tên không được để trống.",
  ACCOUNT_NOT_FOUND: "Không tìm thấy tài khoản nhân viên.",
  INVALID_STAFF_ROLE: "Chỉ hỗ trợ vai trò Staff, Manager và Baker Staff.",
  INVALID_PAGE_REQUEST: "Tham số phân trang không hợp lệ.",
  AVATAR_REQUIRED: "Hãy chọn ảnh đại diện.",
  INVALID_AVATAR_TYPE: "Ảnh đại diện phải là JPEG, PNG hoặc WebP.",
  AVATAR_TOO_LARGE: "Ảnh đại diện không được vượt quá 5 MB.",
  AVATAR_STORAGE_FAILED: "Không lưu được ảnh đại diện. Vui lòng thử lại.",
  CUSTOMER_PROFILE_NOT_FOUND: "Không tìm thấy hồ sơ khách hàng.",
  INVALID_HOBBY_SELECTION: "Có sở thích đã chọn không hợp lệ.",
  ADDRESS_NOT_FOUND: "Không tìm thấy địa chỉ.",
  ADDRESS_LIMIT_REACHED: "Khách hàng đã đạt số địa chỉ tối đa.",
  HOBBY_NOT_FOUND: "Không tìm thấy sở thích.",
  HOBBY_NAME_ALREADY_EXISTS: "Tên sở thích này đã tồn tại.",
  ALLERGEN_NOT_FOUND: "Không tìm thấy chất gây dị ứng.",
  ALLERGEN_NAME_ALREADY_EXISTS: "Tên chất gây dị ứng này đã tồn tại.",
  INVALID_ALLERGEN_SELECTION: "Có chất gây dị ứng đã chọn không tồn tại hoặc đã ngừng sử dụng.",
  NOTIFICATION_NOT_FOUND: "Không tìm thấy thông báo.",

  // AI video clip library (BE `VideoRenderErrorCode`)
  VIDEO_CLIP_LIBRARY_DISABLED: "Tính năng clip AI đang tắt.",
  VIDEO_CLIP_IN_PROGRESS: "Clip này đang được tạo. Vui lòng chờ xong rồi thử lại.",
  VIDEO_CLIP_NOT_FOUND: "Không tìm thấy clip.",
  VIDEO_CLIP_RETAKE_LIMIT_REACHED: "Clip này đã được tạo lại nhiều lần với cùng mô tả. Hãy nhập mô tả mới.",
};

/** Expense category types the BE uses for system vouchers (`SYSTEM_EXPENSE_CATEGORY_MISSING.data.type`). */
export const EXPENSE_CATEGORY_TYPE_LABEL: Record<string, string> = {
  SALARY: "Lương",
  RENT: "Mặt bằng",
  MARKETING: "Marketing",
  SHIPPING: "Vận chuyển",
  UTILITY: "Điện nước",
  REFUND: "Hoàn tiền",
  OTHER: "Khác",
};

const orderStatusLabel = (status: unknown): string | undefined =>
  typeof status === "string" ? (ORDER_STATUS_LABEL as Record<string, string>)[status] ?? status : undefined;

/** `minOrderValue` may come as a JSON number or, for a BigDecimal, a string. */
const toAmount = (value: unknown): number | undefined => {
  const n = typeof value === "string" ? Number(value) : value;
  return typeof n === "number" && Number.isFinite(n) ? n : undefined;
};

/** One code for many cases: the BE `message` says which one, `STATIC_ERRORS` only has a generic text. */
const SHARED_CODES = new Set(["CONFLICT", "NOT_FOUND", "INVALID_REQUEST"]);

const STEP_TYPE_LABEL: Record<string, string> = { PREPARATION: "sơ chế", COOKING: "nấu" };

/** Codes whose message depends on `data` (ids, step number, quantities). */
const DYNAMIC_ERRORS: Record<string, (data: ApiErrorData, context?: ApiErrorContext) => string> = {
  INSUFFICIENT_STOCK: (d) => {
    const name = typeof d.productName === "string" ? `“${d.productName}”` : "Sản phẩm";
    if (typeof d.available !== "number" || d.quantityUnit !== "BASE") return STATIC_ERRORS.INSUFFICIENT_STOCK;
    const unit = typeof d.unitName === "string" ? d.unitName : "đơn vị cơ sở";
    const subject = d.lotId ? `Lô hàng của ${name}` : name;
    return d.available === 0
      ? `${subject} hiện không còn hàng khả dụng.`
      : `${subject} chỉ còn ${d.available.toLocaleString("vi-VN")} ${unit} khả dụng.`;
  },
  PRODUCT_NOT_AVAILABLE: (d) =>
    typeof d.productName === "string" ? `“${d.productName}” hiện không còn bán.` : STATIC_ERRORS.PRODUCT_NOT_AVAILABLE,
  PRODUCT_WEIGHT_MISSING: (d) =>
    typeof d.productName === "string"
      ? `“${d.productName}” chưa khai báo khối lượng nên chưa tính được phí vận chuyển.`
      : STATIC_ERRORS.PRODUCT_WEIGHT_MISSING,
  ORDER_INVALID_STATUS_TRANSITION: (d) => {
    const current = orderStatusLabel(d.currentStatus);
    const next = orderStatusLabel(d.nextStatus);
    return current && next
      ? `Không thể chuyển đơn từ “${current}” sang “${next}”. Vui lòng tải lại đơn hàng.`
      : STATIC_ERRORS.ORDER_INVALID_STATUS_TRANSITION;
  },
  ORDER_NOT_AWAITING_PAYMENT: (d) => {
    const current = orderStatusLabel(d.currentStatus);
    return current ? `Đơn hàng đang ở trạng thái “${current}”, không còn chờ thanh toán.` : STATIC_ERRORS.ORDER_NOT_AWAITING_PAYMENT;
  },
  VOUCHER_MIN_ORDER_NOT_MET: (d) => {
    const min = toAmount(d.minOrderValue);
    return min !== undefined
      ? `Đơn hàng phải đạt tối thiểu ${min.toLocaleString("vi-VN")} ₫ để dùng voucher này.`
      : STATIC_ERRORS.VOUCHER_MIN_ORDER_NOT_MET;
  },
  // data has either maxDays (daily charts) or maxMonths (financial / cash-flow reports).
  DATE_RANGE_TOO_LONG: (d) =>
    typeof d.maxDays === "number"
      ? `Chỉ xem được tối đa ${d.maxDays} ngày. Hãy chọn khoảng thời gian ngắn hơn.`
      : typeof d.maxMonths === "number"
        ? `Chỉ xem được tối đa ${d.maxMonths} tháng. Hãy chọn khoảng thời gian ngắn hơn.`
        : STATIC_ERRORS.DATE_RANGE_TOO_LONG,
  SYSTEM_EXPENSE_CATEGORY_MISSING: (d) => {
    const type = typeof d.type === "string" ? EXPENSE_CATEGORY_TYPE_LABEL[d.type] ?? d.type : undefined;
    return type
      ? `Chưa có danh mục phiếu chi loại “${type}”. Manager cần tạo danh mục này ở trang Phiếu chi.`
      : STATIC_ERRORS.SYSTEM_EXPENSE_CATEGORY_MISSING;
  },
  ADDRESS_LIMIT_REACHED: (d) =>
    typeof d.max === "number" ? `Khách hàng đã lưu tối đa ${d.max} địa chỉ.` : STATIC_ERRORS.ADDRESS_LIMIT_REACHED,
  PRODUCT_DISCONTINUED: (d) =>
    typeof d.productName === "string" ? `“${d.productName}” đã ngừng bán.` : STATIC_ERRORS.PRODUCT_DISCONTINUED,
  STOCKTAKE_PRODUCT_NO_LOTS: (d) =>
    typeof d.productName === "string" ? `“${d.productName}” không có lô hàng để kiểm kê.` : STATIC_ERRORS.STOCKTAKE_PRODUCT_NO_LOTS,
  LOT_LOCKED_BY_STOCKTAKE: (d) =>
    typeof d.lotCode === "string" ? `Lô ${d.lotCode} đang được kiểm kê. Hãy thử lại sau khi kiểm kê xong.` : STATIC_ERRORS.LOT_LOCKED_BY_STOCKTAKE,
  STOCKTAKE_LOT_CHANGED: (d) =>
    typeof d.lotCode === "string" ? `Tồn kho lô ${d.lotCode} đã thay đổi trong lúc kiểm kê. Cần hủy và tạo lại phiếu.` : STATIC_ERRORS.STOCKTAKE_LOT_CHANGED,
  LOT_DISPOSAL_PENDING: (d) =>
    typeof d.lotCode === "string" ? `Lô ${d.lotCode} đã có phiếu xuất hủy đang chờ xử lý.` : STATIC_ERRORS.LOT_DISPOSAL_PENDING,
  SUPPLIER_PAYMENT_EXCEEDS_DEBT: (d) =>
    typeof d.noteCode === "string" ? `Số tiền phân bổ cho phiếu ${d.noteCode} vượt công nợ còn lại.` : STATIC_ERRORS.SUPPLIER_PAYMENT_EXCEEDS_DEBT,
  KEYWORD_TOO_LONG: (d) => {
    const maxLength = typeof d.maxLength === "number" ? d.maxLength : 100;
    const field = d.field === "brand" ? "Thương hiệu cần lọc" : d.field === "name" ? "Tên sản phẩm" : "Từ khóa tìm kiếm";
    return `${field} không được dài quá ${maxLength} ký tự.`;
  },
  PRODUCT_UNIT_NAME_DUPLICATE: (d) =>
    typeof d.unitName === "string" ? `Tên đơn vị “${d.unitName}” bị trùng trong sản phẩm.` : STATIC_ERRORS.PRODUCT_UNIT_NAME_DUPLICATE,
  PRODUCT_UNIT_WEIGHT_REQUIRED: (d) =>
    typeof d.unitName === "string" ? `Hãy nhập khối lượng lớn hơn 0 cho đơn vị “${d.unitName}”.` : STATIC_ERRORS.PRODUCT_UNIT_WEIGHT_REQUIRED,
  PRODUCT_UNIT_INACTIVE: (d) =>
    typeof d.productName === "string" ? `Đơn vị đã chọn của “${d.productName}” đã ngừng hoạt động. Hãy chọn lại đơn vị.` : STATIC_ERRORS.PRODUCT_UNIT_INACTIVE,
  COMBO_REQUIREMENTS_INCOMPLETE: (d) =>
    typeof d.productName === "string" ? `Combo “${d.productName}” chưa đủ thông tin thành phần nên không thể bán.` : STATIC_ERRORS.COMBO_REQUIREMENTS_INCOMPLETE,
  COMBO_ITEM_NO_BASE_UNIT: (d) =>
    typeof d.productName === "string" ? `“${d.productName}” chưa có đơn vị cơ sở đang hoạt động.` : STATIC_ERRORS.COMBO_ITEM_NO_BASE_UNIT,
  COMBO_ITEM_NO_WEIGHT: (d) =>
    typeof d.productName === "string" ? `Đơn vị cơ sở của “${d.productName}” chưa có khối lượng hợp lệ.` : STATIC_ERRORS.COMBO_ITEM_NO_WEIGHT,
  STEP_INGREDIENT_DUPLICATE: (d, c) => `${errorSubject(d, c)}Nguyên liệu này đã có trong bước.`,
  STEP_TOOL_DUPLICATE: (d, c) => `${errorSubject(d, c)}Dụng cụ này đã có trong bước.`,
  DUPLICATE_ITEM_IDS: (d) =>
    `${d.itemType === "tool" ? "Một dụng cụ" : "Một nguyên liệu"} xuất hiện nhiều lần trong ${d.scope === "recipe step" ? "cùng một bước" : "công thức"}.`,
  STEP_QUANTITY_EXCEEDS_RECIPE: (d, c) =>
    `${errorSubject(d, c)}Số lượng ở các bước (${d.total ?? d.quantity}) vượt số lượng của công thức (${d.recipeQuantity}).`,
  STEP_QUANTITY_MISMATCH: (d, c) =>
    `${errorSubject(d, c)}Tổng số lượng ở các bước (${d.total}) phải bằng đúng số lượng của công thức (${d.recipeQuantity}).`,
  STEP_UNIT_NOT_CONVERTIBLE: (d, c) =>
    `${errorSubject(d, c)}Đơn vị ở bước (${d.stepUnit ?? "chưa chọn"}) không quy đổi được sang đơn vị trong công thức (${d.recipeUnit ?? "chưa chọn"}).`,
  STEP_QUANTITY_TOO_SMALL_FOR_UNIT: (d, c) =>
    `${errorSubject(d, c)}Số lượng ${d.quantity} ${d.stepUnit} quá nhỏ so với đơn vị trong công thức (${d.recipeUnit}). Hãy dùng ${d.stepUnit} cho nguyên liệu này.`,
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
  if (SHARED_CODES.has(code)) logUnmappedApiError(error);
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
 * status, then `fallback`. Never returns the BE's English `message`. A 409 with an unmapped code goes straight
 * to `fallback`: the generic 409 text only fits the uncoded media conflict.
 */
export function getRecipeErrorMessage(error: unknown, fallback: string, context?: ApiErrorContext): string {
  const coded = getCodedErrorMessage(error, context);
  if (coded) return coded;
  logUnmappedApiError(error);
  const status = getApiErrorStatus(error);
  if (status === 409 && getApiErrorCode(error)) return fallback;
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
