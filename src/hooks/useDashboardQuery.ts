import { useQuery } from "@tanstack/react-query"

import { getApiErrorStatus } from "@/lib/apiError"

const STALE_MS = 60_000

/**
 * One query per dashboard block, so a failing API only breaks its own block. Retries once, and never on a
 * 4xx (wrong range or role), so the error state with its retry button shows up quickly.
 */
export function useDashboardQuery<T>(
  key: readonly unknown[],
  queryFn: () => Promise<T>,
  options?: { refetchInterval?: number },
) {
  return useQuery({
    queryKey: ["dashboard", ...key],
    queryFn,
    staleTime: STALE_MS,
    retry: (failures, error) => {
      const status = getApiErrorStatus(error)
      return failures < 1 && !(status !== undefined && status >= 400 && status < 500)
    },
    ...options,
  })
}
