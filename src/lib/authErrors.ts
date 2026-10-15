import axios from "axios";
import type { TFunction } from "i18next";

// Axios sets `error.message` to a generic "Request failed with status code
// N" string; the real reason the backend gave lives in `error.response.data.message`.
export function getAuthErrorMessage(error: unknown, t: TFunction<"auth">, fallbackKey: string): string {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message ?? t(fallbackKey, { defaultValue: fallbackKey });
  }
  if (error instanceof Error) return t(error.message, { defaultValue: error.message });
  return t(fallbackKey, { defaultValue: fallbackKey });
}
