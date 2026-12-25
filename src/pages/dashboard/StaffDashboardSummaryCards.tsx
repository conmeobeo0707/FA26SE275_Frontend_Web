import { ClipboardCheck, FileText, PackageCheck, TriangleAlert } from "lucide-react"

import { ErrorState } from "@/components/common/ErrorState"
import { StatCard } from "@/components/common/StatCard"
import { StatCardSkeleton } from "@/components/ui/skeleton-patterns"
import { STAFF_KPI_KEYS, useStaffWorkQueueQuery } from "@/hooks/useStaffWorkQueueQuery"
import { formatNumber } from "@/lib/format"
import type { StaffWorkKey } from "@/types"

const UNAVAILABLE = "Không tải được dữ liệu"

const KPI: Record<(typeof STAFF_KPI_KEYS)[number], { label: string; icon: typeof ClipboardCheck }> = {
  ORDER_CONFIRM: { label: "Đơn chờ xác nhận", icon: ClipboardCheck },
  ORDER_SHIP: { label: "Đơn chờ giao", icon: PackageCheck },
  SHIPMENT_ISSUE: { label: "Vận đơn gặp sự cố", icon: TriangleAlert },
  QUOTE_CLAIM: { label: "Yêu cầu đặt sỉ chưa nhận", icon: FileText },
}

/** STAFF stat cards: current counts from the work-queue endpoint. A failed call shows "—" on every card. */
export function StaffDashboardSummaryCards() {
  const { data: queue, isLoading, isError, refetch, isFetching } = useStaffWorkQueueQuery()

  if (isLoading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {STAFF_KPI_KEYS.map((key) => (
          <StatCardSkeleton key={key} />
        ))}
      </div>
    )
  }

  if (isError) {
    return <ErrorState compact message="Không tải được số liệu tổng quan." onRetry={() => refetch()} isRetrying={isFetching} />
  }

  const countOf = (key: StaffWorkKey) => queue?.items.find((item) => item.key === key)?.count ?? 0

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {STAFF_KPI_KEYS.map((key) => (
        <StatCard
          key={key}
          label={KPI[key].label}
          value={queue ? formatNumber(countOf(key)) : "—"}
          icon={KPI[key].icon}
          description={queue ? undefined : UNAVAILABLE}
        />
      ))}
    </div>
  )
}
