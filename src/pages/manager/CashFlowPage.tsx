import { useEffect, useMemo, useState } from "react"
import { ArrowLeftRight } from "lucide-react"

import { PageHeader } from "@/components/common/PageHeader"
import { EmptyState } from "@/components/common/EmptyState"
import { DashboardCard } from "@/components/dashboard/DashboardCard"
import { CashFlowChart } from "@/components/dashboard/manager/CashFlowChart"
import { SupplierDebtCard } from "@/components/dashboard/manager/SupplierDebtCard"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { BarChartSkeleton, TableRowsSkeleton } from "@/components/ui/skeleton-patterns"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useDashboardQuery } from "@/hooks/useDashboardQuery"
import { getApiErrorMessage } from "@/lib/apiError"
import { formatDateTime, formatVND } from "@/lib/format"
import { expenseVoucherService } from "@/services/expenseVoucherService"
import { receiptVoucherService } from "@/services/receiptVoucherService"
import { roleDashboardService } from "@/services/roleDashboardService"
import { fetchAllPages } from "@/services/pageParams"
import { STATUS_TONE_CLASS } from "@/lib/statusStyles"
import { cn } from "@/lib/utils"
import type { CashFlowReport } from "@/types"

interface Transaction {
  id: string
  type: "income" | "expense"
  category: string
  amount: number
  description: string
  date: string
}

const YEARS = [2025, 2026, 2027]
const RECEIPT_FETCH_SIZE = 100

// BE-FALLBACK(#3): receipt vouchers can't be filtered by date. They come newest first, so pages
// are walked until one reaches past the chosen month.
async function fetchReceiptsOfMonth(monthKey: string) {
  const matches = []
  for (let page = 0; ; page++) {
    const result = await receiptVoucherService.list(undefined, { page, size: RECEIPT_FETCH_SIZE })
    matches.push(...result.content.filter((r) => r.createdAt.startsWith(monthKey)))
    const oldest = result.content.at(-1)
    if (!oldest || page + 1 >= result.totalPages || oldest.createdAt.slice(0, 7) < monthKey) return matches
  }
}

interface TotalCardProps {
  label: string
  value: number | undefined
  isLoading: boolean
  className: string
}

function TotalCard({ label, value, isLoading, className }: TotalCardProps) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Skeleton className="h-8 w-32" />
        ) : (
          <p className={cn("text-2xl font-semibold", value !== undefined && className)}>
            {value === undefined ? "—" : formatVND(value)}
          </p>
        )}
      </CardContent>
    </Card>
  )
}

// The chart and totals are on a cash basis: receipt vouchers in, expense vouchers and supplier payments out.
// The transaction list only has the vouchers; supplier payments live on the supplier debt page.
export default function CashFlowPage() {
  const now = new Date()
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth() + 1)
  const cashFlow = useDashboardQuery(["cash-flow", year], () =>
    roleDashboardService.cashFlow({ from: `${year}-01`, to: `${year}-12` }),
  )
  const months = cashFlow.data?.months

  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [txLoading, setTxLoading] = useState(true)
  const [txError, setTxError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    async function load() {
      setTxLoading(true)
      setTxError(null)
      const monthKey = `${year}-${String(month).padStart(2, "0")}`
      try {
        const [expenses, receipts] = await Promise.all([
          fetchAllPages((params) => expenseVoucherService.reportDetail(monthKey, undefined, params)),
          fetchReceiptsOfMonth(monthKey),
        ])
        if (cancelled) return
        const rows: Transaction[] = [
          ...receipts
            .map((r) => ({
              id: `r-${r.id}`,
              type: "income" as const,
              category: r.receiptCategoryName,
              amount: r.amount,
              description: r.note ?? r.code,
              date: r.createdAt,
            })),
          ...expenses
            .filter((e) => e.status === "ACTIVE")
            .map((e) => ({
              id: `e-${e.id}`,
              type: "expense" as const,
              category: e.expenseCategoryName,
              amount: e.amount,
              description: e.reason ?? e.code,
              date: e.createdAt,
            })),
        ]
        setTransactions(rows.sort((a, b) => b.date.localeCompare(a.date)))
      } catch (e) {
        if (!cancelled) setTxError(getApiErrorMessage(e, "Không tải được danh sách giao dịch."))
      } finally {
        if (!cancelled) setTxLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [year, month])

  // The BE has no yearly total; `months` always holds all 12 months, so the sums are exact.
  const totals = useMemo(() => {
    if (!months) return undefined
    const sum = (pick: (month: CashFlowReport["months"][number]) => number) =>
      months.reduce((total, month) => total + pick(month), 0)
    return {
      cashIn: sum((month) => month.cashIn),
      cashOut: sum((month) => month.expenses + month.supplierPayments),
      net: sum((month) => month.net),
    }
  }, [months])

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Báo cáo dòng tiền"
        actions={
          <Select value={String(year)} onValueChange={(v) => setYear(Number(v))}>
            <SelectTrigger aria-label="Năm" className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {YEARS.map((y) => (
                <SelectItem key={y} value={String(y)}>
                  {y}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <TotalCard label="Tiền thu" value={totals?.cashIn} isLoading={cashFlow.isPending} className="text-success" />
        <TotalCard
          label="Tiền chi"
          value={totals?.cashOut}
          isLoading={cashFlow.isPending}
          className="text-destructive"
        />
        <TotalCard
          label="Dòng tiền ròng"
          value={totals?.net}
          isLoading={cashFlow.isPending}
          className={totals && totals.net < 0 ? "text-destructive" : "text-success"}
        />
      </div>

      <DashboardCard
        title={`Tiền vào, tiền ra năm ${year}`}
        description="Tiền thu gồm cả phí ship và tính theo ngày thu, nên khác doanh thu"
        query={cashFlow}
        skeleton={<BarChartSkeleton bars={12} height={280} />}
        isEmpty={(data) => data.months.every((m) => m.cashIn === 0 && m.expenses === 0 && m.supplierPayments === 0)}
        emptyText="Chưa có khoản thu chi nào trong năm này."
      >
        {(data) => <CashFlowChart months={data.months} />}
      </DashboardCard>

      <SupplierDebtCard query={cashFlow} />

      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">Giao dịch (phiếu thu / phiếu chi)</h2>
          <p className="text-sm text-muted-foreground">Không gồm tiền trả nhà cung cấp</p>
        </div>
        <Select value={String(month)} onValueChange={(v) => setMonth(Number(v))}>
          <SelectTrigger aria-label="Tháng" className="w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
              <SelectItem key={m} value={String(m)}>
                Tháng {m}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {txError && <p className="text-sm text-destructive">{txError}</p>}

      <Card>
        <CardContent className="p-0">
          {!txLoading && transactions.length === 0 ? (
            <EmptyState icon={ArrowLeftRight} title="Không có giao dịch trong tháng này" />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Ngày</TableHead>
                  <TableHead>Loại</TableHead>
                  <TableHead>Danh mục</TableHead>
                  <TableHead>Mô tả</TableHead>
                  <TableHead className="text-right">Số tiền</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {txLoading ? (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={5} className="p-0">
                      <TableRowsSkeleton columns={["text", "badge", "text", "text", "actions"]} rows={4} />
                    </TableCell>
                  </TableRow>
                ) : transactions.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell className="text-muted-foreground">{formatDateTime(t.date)}</TableCell>
                    <TableCell>
                      <Badge
                        className={
                          t.type === "income"
                            ? STATUS_TONE_CLASS.success
                            : STATUS_TONE_CLASS.danger
                        }
                      >
                        {t.type === "income" ? "Thu" : "Chi"}
                      </Badge>
                    </TableCell>
                    <TableCell>{t.category}</TableCell>
                    <TableCell className="text-muted-foreground">{t.description}</TableCell>
                    <TableCell className={`text-right font-medium ${t.type === "income" ? "text-success" : "text-destructive"}`}>
                      {t.type === "income" ? "+" : "-"}
                      {formatVND(t.amount)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
