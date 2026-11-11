import axios from "axios";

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
