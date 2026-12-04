import axios from "axios";
import type { TFunction } from "i18next";

// Axios sets `error.message` to a generic "Request failed with status code
// N" string; the real reason the backend gave lives in `error.response.data.message`.
// A BE `code` with an `errors.codes.<CODE>` entry wins, so the message follows the UI language
// instead of the BE's English text.
export function getAuthErrorMessage(error: unknown, t: TFunction<"auth">, fallbackKey: string): string {
  if (axios.isAxiosError<{ message?: string; code?: string }>(error)) {
    const code = error.response?.data?.code;
    const translated = code ? t(`errors.codes.${code}`, { defaultValue: "" }) : "";
    if (translated) return translated;
    return error.response?.data?.message ?? t(fallbackKey, { defaultValue: fallbackKey });
  }
  if (error instanceof Error) return t(error.message, { defaultValue: error.message });
  return t(fallbackKey, { defaultValue: fallbackKey });
}
