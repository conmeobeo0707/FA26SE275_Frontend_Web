import { useEffect, useState } from "react"
import { CheckCircle2, Clock, ListTodo, UserCheck } from "lucide-react"

import { StatCard } from "@/components/common/StatCard"
import { StatCardSkeleton } from "@/components/ui/skeleton-patterns"
import { getApiErrorMessage } from "@/lib/apiError"
import { requestQuoteService } from "@/services/requestQuoteService"
import type { ApiRequestQuoteStaffSummary } from "@/types"

interface RequestQuoteSummaryCardsProps {
  /** Bump after claim / reject / ordered so the snapshot is reloaded. */
  refreshKey?: number
}

/** Request quote summary cards (`/api/v1/staff/request-quotes/summary`), shared by the Manager and Staff pages. No time filter, no click-to-filter. */
export function RequestQuoteSummaryCards({ refreshKey = 0 }: RequestQuoteSummaryCardsProps) {
  const [summary, setSummary] = useState<ApiRequestQuoteStaffSummary | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    setError(null)
    requestQuoteService
      .summary()
      .then((data) => {
        if (!cancelled) setSummary(data)
      })
      .catch((e) => {
        if (!cancelled) setError(getApiErrorMessage(e, "Không tải được thống kê yêu cầu đặt sỉ."))
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [refreshKey])

  return (
    <div className="flex flex-col gap-3">
      {error && <p className="text-sm text-destructive">{error}</p>}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {isLoading || !summary ? (
          Array.from({ length: 4 }).map((_, i) => <StatCardSkeleton key={i} />)
        ) : (
          <>
            <StatCard label="Tổng yêu cầu" value={summary.totalRequests} icon={ListTodo} />
            <StatCard label="Chờ tiếp nhận" value={summary.waitingClaim} icon={Clock} />
            <StatCard label="Bạn đã xử lý" value={summary.handledByMe} icon={UserCheck} />
            <StatCard label="Đã tạo đơn" value={summary.ordered} icon={CheckCircle2} />
          </>
        )}
      </div>
    </div>
  )
}
