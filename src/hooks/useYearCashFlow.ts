import { useEffect, useState } from "react"

import { getApiErrorMessage } from "@/lib/apiError"
import { expenseVoucherService } from "@/services/expenseVoucherService"
import { staffOrderService } from "@/services/staffOrderService"

export interface MonthlyCashFlow {
  month: number
  label: string
  /** Revenue of orders delivered in this month (`GET /api/v1/staff/orders/revenue?type=MONTH`). */
  revenue: number
  orders: number
  /** Sum of non-cancelled expense vouchers (`GET /api/v1/expense-vouchers/report`). */
  expense: number
  net: number
}

/**
 * Builds a 12-month income/expense series by combining the two aggregate endpoints the
 * backend offers. There is no single cash-flow endpoint, so this is the closest real source.
 */
export function useYearCashFlow(year: number) {
  const [data, setData] = useState<MonthlyCashFlow[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    async function load() {
      setIsLoading(true)
      setError(null)
      const now = new Date()
      const lastMonth = year < now.getFullYear() ? 12 : year === now.getFullYear() ? now.getMonth() + 1 : 0
      try {
        const [revenueReport, expenseReports] = await Promise.all([
          staffOrderService.revenueReport({ type: "MONTH", from: `${year}-01-01`, to: `${year}-12-31` }),
          Promise.all(
            Array.from({ length: lastMonth }, (_, i) =>
              expenseVoucherService.report(`${year}-${String(i + 1).padStart(2, "0")}`),
            ),
          ),
        ])
        if (cancelled) return
        const byPeriod = new Map(revenueReport.points.map((p) => [p.period, p]))
        setData(
          Array.from({ length: 12 }, (_, i) => {
            const month = i + 1
            const point = byPeriod.get(`${year}-${String(month).padStart(2, "0")}`)
            const revenue = point?.revenue ?? 0
            const expense = expenseReports[i]?.totalAmount ?? 0
            return { month, label: `T${month}`, revenue, orders: point?.orderCount ?? 0, expense, net: revenue - expense }
          }),
        )
      } catch (e) {
        if (!cancelled) setError(getApiErrorMessage(e, "Không tải được dữ liệu dòng tiền."))
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [year])

  return { data, isLoading, error }
}
