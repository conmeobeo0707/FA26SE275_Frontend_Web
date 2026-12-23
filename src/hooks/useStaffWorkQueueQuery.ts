import { useDashboardQuery } from "@/hooks/useDashboardQuery"
import { roleDashboardService } from "@/services/roleDashboardService"
import type { StaffWorkKey } from "@/types"

const REFRESH_MS = 60_000

/** Shared work counts shown in the KPI row. The work-queue card leaves them out so each number is shown once. */
export const STAFF_KPI_KEYS = ["ORDER_CONFIRM", "ORDER_SHIP", "SHIPMENT_ISSUE", "QUOTE_CLAIM"] as const satisfies
  readonly StaffWorkKey[]

/**
 * `GET /api/v1/staff/dashboard/work-queue`, shared by the KPI row and the work-queue card so it is fetched once
 * and both refresh together.
 */
export function useStaffWorkQueueQuery() {
  return useDashboardQuery(["work-queue"], roleDashboardService.workQueue, { refetchInterval: REFRESH_MS })
}
