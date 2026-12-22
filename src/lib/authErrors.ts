import axios from "axios";
import { getUncodedErrorMessage, logUnmappedApiError } from "./apiError";

const AUTH_ERROR_MESSAGES: Record<string, string> = {
  INVALID_CREDENTIALS: "Email hoặc mật khẩu không đúng.",
  EMAIL_ALREADY_EXISTS: "Đã có tài khoản dùng email này.",
  INVALID_VERIFICATION_CODE: "Mã xác minh không đúng hoặc đã hết hạn.",
  VERIFICATION_EMAIL_DELIVERY_FAILED: "Không gửi được email xác minh. Vui lòng thử lại sau.",
  RATE_LIMIT_EXCEEDED: "Bạn thao tác quá nhiều lần. Vui lòng thử lại sau ít phút.",
  EMAIL_NOT_VERIFIED: "Email của tài khoản chưa được xác minh.",
  ACCOUNT_DISABLED: "Tài khoản đã bị vô hiệu hóa. Vui lòng liên hệ quản trị viên.",
  INVALID_PASSWORD_RESET_CODE: "Mã đặt lại mật khẩu không đúng hoặc đã hết hạn.",
  PASSWORD_TOO_LONG: "Mật khẩu quá dài (tối đa 72 byte).",
  INVALID_REFRESH_TOKEN: "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.",
  UNAUTHENTICATED: "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.",
};

// The BE `message` and axios's own `error.message` are English, so neither is shown: an error with no
// Vietnamese text is logged and falls back. Other `Error`s come from `authService`, already in Vietnamese.
export function getAuthErrorMessage(error: unknown, fallbackMessage: string): string {
  if (axios.isAxiosError<{ code?: string }>(error)) {
    const code = error.response?.data?.code;
    const translated = code ? AUTH_ERROR_MESSAGES[code] : undefined;
    const known = translated ?? getUncodedErrorMessage(error);
    if (known) return known;
    logUnmappedApiError(error);
    return fallbackMessage;
  }
  if (error instanceof Error) return error.message;
  return fallbackMessage;
}
