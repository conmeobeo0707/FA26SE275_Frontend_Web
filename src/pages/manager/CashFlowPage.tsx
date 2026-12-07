import { useEffect, useMemo, useState } from "react"
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"

import { PageHeader } from "@/components/common/PageHeader"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { BarChartSkeleton, TableRowsSkeleton } from "@/components/ui/skeleton-patterns"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useYearCashFlow } from "@/hooks/useYearCashFlow"
import { getApiErrorMessage } from "@/lib/apiError"
import { formatDateTime, formatVND } from "@/lib/format"
import { expenseVoucherService } from "@/services/expenseVoucherService"
import { receiptVoucherService } from "@/services/receiptVoucherService"
import { fetchAllPages } from "@/services/pageParams"
import { STATUS_TONE_CLASS } from "@/lib/statusStyles"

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

// Income in the chart = revenue of delivered orders; expense = expense vouchers. The transaction
// list below additionally shows manually recorded receipt vouchers (money-in) next to expense
// vouchers for the chosen month.
export default function CashFlowPage() {
  const now = new Date()
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth() + 1)
  const { data: monthly, isLoading, error } = useYearCashFlow(year)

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

  const totals = useMemo(() => {
    const revenue = monthly.reduce((s, r) => s + r.revenue, 0)
    const expense = monthly.reduce((s, r) => s + r.expense, 0)
    return { revenue, expense, net: revenue - expense }
  }, [monthly])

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

      {error && <p className="text-sm text-destructive">{error}</p>}

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Doanh thu (đơn đã giao)</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold text-success">{formatVND(totals.revenue)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Tổng chi</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold text-destructive">{formatVND(totals.expense)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Dòng tiền ròng</CardTitle>
          </CardHeader>
          <CardContent>
            <p className={`text-2xl font-semibold ${totals.net >= 0 ? "text-success" : "text-destructive"}`}>{formatVND(totals.net)}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent>
          {isLoading ? (
            <BarChartSkeleton bars={12} height={280} />
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={monthly}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" tickLine={false} axisLine={false} />
                <YAxis tickLine={false} axisLine={false} width={0} />
                <Tooltip
                  formatter={(value, name) => [formatVND(Number(value)), name]}
                  labelFormatter={(label) => {
                    const row = monthly.find((r) => r.label === label)
                    return row ? `${label} · Ròng: ${formatVND(row.net)}` : label
                  }}
                />
                <Legend />
                <Bar dataKey="revenue" name="Doanh thu" fill="var(--color-success)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="expense" name="Chi phí" fill="var(--color-destructive)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold">Giao dịch (phiếu thu / phiếu chi)</h2>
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
            <div className="py-12 text-center text-sm text-muted-foreground">Không có giao dịch trong tháng này</div>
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
