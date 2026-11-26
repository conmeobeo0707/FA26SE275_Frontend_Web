import axios from "axios";
import type { RecipeImportRowError } from "@/types";

/** Pulls the backend's `ApiResponse.message` out of an axios error, with an optional per-status override. */
export function getApiErrorMessage(error: unknown, fallback: string, byStatus?: Partial<Record<number, string>>): string {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    const status = error.response?.status;
    if (status !== undefined && byStatus?.[status]) return byStatus[status] as string;
    return error.response?.data?.message ?? fallback;
  }
  return fallback;
}

export function getApiErrorStatus(error: unknown): number | undefined {
  return axios.isAxiosError(error) ? error.response?.status : undefined;
}

/**
 * Backend error enum code (e.g. `TOOL_NAME_ALREADY_EXISTS`). The `ApiResponse` envelope's documented
 * shape is `{ message, success, data }` with no dedicated `code` field, so a BE error may surface its
 * enum name either as a separate `code`/`errorCode` property or literally as `message` itself — this
 * checks both so callers can match on the code regardless of which convention the endpoint uses.
 */
export function getApiErrorCode(error: unknown): string | undefined {
  if (!axios.isAxiosError<{ code?: string; errorCode?: string; message?: string }>(error)) return undefined;
  const data = error.response?.data;
  return data?.code ?? data?.errorCode ?? data?.message;
}

/** Duplicate-name error codes shared by the Tool/RecipeCategory/Ingredient create-or-update forms. */
export const DUPLICATE_NAME_ERROR_MESSAGES: Record<string, string> = {
  NAME_REQUIRED: "Tên không được để trống.",
  TOOL_NAME_ALREADY_EXISTS: "Tên dụng cụ này đã tồn tại.",
  CATEGORY_NAME_ALREADY_EXISTS: "Tên danh mục này đã tồn tại.",
  NAME_ALREADY_IN_USE: "Tên này đã được sử dụng.",
};

/**
 * Name-input error message for a Tool/RecipeCategory/Ingredient create-or-update failure, or `undefined`
 * if the error isn't a name error.
 *
 * As of BE `dev` (post-7195e4f) `GlobalExceptionHandler.handleAppException` serializes only
 * `exception.getMessage()` — the enum code (`TOOL_NAME_ALREADY_EXISTS`, `CATEGORY_NAME_ALREADY_EXISTS`,
 * `NAME_ALREADY_IN_USE`, `NAME_REQUIRED`) never reaches the client. The messages it does send are already
 * specific Vietnamese text (e.g. "Dụng cụ 'X' đã tồn tại", "Tên không được để trống"), so: match the code
 * if the BE ever starts sending one, otherwise use the BE message for 409 (duplicate) / 400 (required).
 */
export function getDuplicateNameErrorMessage(error: unknown): string | undefined {
  const code = getApiErrorCode(error);
  if (code && DUPLICATE_NAME_ERROR_MESSAGES[code]) return DUPLICATE_NAME_ERROR_MESSAGES[code];
  const status = getApiErrorStatus(error);
  if (status === 409 || status === 400) {
    return axios.isAxiosError<{ message?: string }>(error) ? error.response?.data?.message || undefined : undefined;
  }
  return undefined;
}

function isRowErrorArray(value: unknown): value is RecipeImportRowError[] {
  return Array.isArray(value) && value.every((item) => typeof item === "object" && item !== null && "message" in item);
}

/**
 * Row-level validation errors from a failed `POST /api/v1/recipes/import` (400). The exact field the
 * backend puts the `RecipeImportRowError[]` list on isn't settled yet (see the BE questions raised for
 * this feature), so this checks the likely spots (`data`, `errors`) before giving up.
 */
export function getRecipeImportRowErrors(error: unknown): RecipeImportRowError[] | undefined {
  if (!axios.isAxiosError<{ data?: unknown; errors?: unknown }>(error)) return undefined;
  const body = error.response?.data;
  if (isRowErrorArray(body?.data)) return body.data;
  if (isRowErrorArray(body?.errors)) return body.errors;
  return undefined;
}
