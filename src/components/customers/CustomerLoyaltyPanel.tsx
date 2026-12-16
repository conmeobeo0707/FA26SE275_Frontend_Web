import { useEffect, useState } from "react"

import { Button } from "@/components/ui/button"
import { getApiErrorMessage } from "@/lib/apiError"
import { formatInstant, formatNumber } from "@/lib/format"
import { TREND_TONE_CLASS } from "@/lib/statusStyles"
import { cn } from "@/lib/utils"
import { adminLoyaltyService } from "@/services/adminLoyaltyService"
import { LoyaltyTransactionType, type LoyaltyBalance, type LoyaltyTransaction } from "@/types"
import { LIST_PAGE_SIZE } from "@/lib/pagination"
import { LinesSkeleton } from "@/components/ui/skeleton-patterns"

const TRANSACTION_TYPE_LABEL = {
  [LoyaltyTransactionType.Welcome]: "Thưởng chào mừng",
  [LoyaltyTransactionType.OrderEarn]: "Tích điểm từ đơn hàng",
  [LoyaltyTransactionType.AiSpend]: "Dùng cho AI",
  [LoyaltyTransactionType.AiRefundError]: "Hoàn điểm (AI lỗi)",
  [LoyaltyTransactionType.AiRefundPurchase]: "Hoàn điểm (AI)",
} satisfies Record<LoyaltyTransactionType, string>

interface CustomerLoyaltyPanelProps {
  /** `AdminCustomerResponse.customerId` — not the userId. */
  customerId: string
}

/**
 * "Điểm thưởng" block of the ADMIN customer detail sheet. Read-only: the BE gives ADMIN no way to add or
 * deduct points. Render it with `key={customerId}` so switching customers starts from a clean state.
 */
export function CustomerLoyaltyPanel({ customerId }: CustomerLoyaltyPanelProps) {
  const [balance, setBalance] = useState<LoyaltyBalance | null>(null)
  const [transactions, setTransactions] = useState<LoyaltyTransaction[]>([])
  const [page, setPage] = useState(0)
  const [hasMore, setHasMore] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    Promise.all([adminLoyaltyService.getBalance(customerId), adminLoyaltyService.listTransactions(customerId, 0, LIST_PAGE_SIZE)])
      .then(([nextBalance, firstPage]) => {
        if (cancelled) return
        setBalance(nextBalance)
        setTransactions(firstPage.content)
        setHasMore(!firstPage.last)
      })
      .catch((e) => {
        if (!cancelled) setError(getApiErrorMessage(e, "Không tải được điểm thưởng.", { 404: "Không tìm thấy khách hàng." }))
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [customerId])

  async function loadMore() {
    const next = page + 1
    setIsLoadingMore(true)
    setError(null)
    try {
      const result = await adminLoyaltyService.listTransactions(customerId, next, LIST_PAGE_SIZE)
      setTransactions((prev) => [...prev, ...result.content])
      setHasMore(!result.last)
      setPage(next)
    } catch (e) {
      setError(getApiErrorMessage(e, "Không tải thêm được lịch sử điểm."))
    } finally {
      setIsLoadingMore(false)
    }
  }

  return (
    <div className="flex flex-col gap-3 text-sm">
      <p className="font-medium">Điểm thưởng</p>

      {isLoading ? (
        <LinesSkeleton lines={3} />
      ) : !balance ? (
        <p className="text-muted-foreground">{error}</p>
      ) : (
        <>
          <div className="flex flex-col gap-1 rounded-lg border p-3">
            <p className="text-2xl font-semibold">
              {formatNumber(balance.balance)} <span className="text-sm font-normal text-muted-foreground">điểm</span>
            </p>
            <p className="text-xs text-muted-foreground">
              Ảnh nguyên liệu AI: {formatNumber(balance.ingredientImagePrice)} điểm · Video công thức:{" "}
              {formatNumber(balance.recipeVideoPrice)} điểm
            </p>
          </div>

          {transactions.length === 0 ? (
            <p className="text-muted-foreground">Chưa có giao dịch điểm.</p>
          ) : (
            <ul className="flex flex-col divide-y rounded-lg border">
              {transactions.map((tx) => (
                <li key={tx.id} className="flex items-start justify-between gap-3 px-3 py-2">
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <span>{TRANSACTION_TYPE_LABEL[tx.type] ?? tx.type}</span>
                    <span className="text-xs text-muted-foreground">
                      {formatInstant(tx.createdAt)} · Số dư {formatNumber(tx.balanceAfter)}
                    </span>
                    {tx.note && <span className="text-xs wrap-break-word text-muted-foreground italic">{tx.note}</span>}
                  </div>
                  <span
                    className={cn(
                      "shrink-0 font-medium tabular-nums",
                      tx.points > 0 && TREND_TONE_CLASS.up,
                      tx.points < 0 && TREND_TONE_CLASS.down,
                    )}
                  >
                    {tx.points > 0 ? "+" : ""}
                    {formatNumber(tx.points)}
                  </span>
                </li>
              ))}
            </ul>
          )}

          {error && <p className="text-destructive">{error}</p>}

          {hasMore && (
            <Button variant="outline" size="sm" className="self-center" disabled={isLoadingMore} onClick={() => void loadMore()}>
              {isLoadingMore ? "Đang tải..." : "Xem thêm"}
            </Button>
          )}
        </>
      )}
    </div>
  )
}
