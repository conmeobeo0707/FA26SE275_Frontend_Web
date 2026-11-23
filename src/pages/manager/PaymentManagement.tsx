import { useEffect, useState } from "react"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { TableRowsSkeleton } from "@/components/ui/skeleton-patterns"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { PageHeader } from "@/components/common/PageHeader"
import { useYearCashFlow } from "@/hooks/useYearCashFlow"
import { getApiErrorMessage } from "@/lib/apiError"
import { formatDate, formatVND } from "@/lib/format"
import { staffOrderService } from "@/services/staffOrderService"
import { TREND_TONE_CLASS } from "@/lib/statusStyles"
import type { RevenuePoint } from "@/types"

const YEARS = [2025, 2026, 2027]

// The backend has no payment-history / payment-listing endpoint (only `POST /payments/orders/{id}/payos-link`),
// so the old per-payment table cannot be rebuilt. This page shows what the backend CAN report:
// monthly revenue vs expense, and daily revenue for the last 30 days.
// TODO(BE): replace the daily table with a real payments list once a listing endpoint exists.
export default function PaymentManagement() {
  const [year, setYear] = useState(new Date().getFullYear())
  const { data: monthly, isLoading, error } = useYearCashFlow(year)

  const [daily, setDaily] = useState<RevenuePoint[]>([])
  const [dailyError, setDailyError] = useState<string | null>(null)
  const [dailyLoading, setDailyLoading] = useState(true)

  useEffect(() => {
    // Defaults to the last 30 days ending today when `from`/`to` are omitted.
    staffOrderService
      .revenueReport({ type: "DAY" })
      .then((report) => setDaily([...report.points].sort((a, b) => b.period.localeCompare(a.period))))
      .catch((e) => setDailyError(getApiErrorMessage(e, "Không tải được doanh thu theo ngày.")))
      .finally(() => setDailyLoading(false))
  }, [])

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Quản lý thanh toán"
        description="Doanh thu nhận được (đơn đã giao) so với chi phí, theo tháng và theo ngày."
        actions={
          <Select value={String(year)} onValueChange={(v) => setYear(Number(v))}>
            <SelectTrigger className="w-28">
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

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Dòng tiền theo tháng</CardTitle>
        </CardHeader>
        <CardContent>
          {error && <p className="mb-2 text-sm text-destructive">{error}</p>}
          {isLoading ? (
            <TableRowsSkeleton columns={["text", "text", "text", "text", "text"]} rows={6} />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tháng</TableHead>
                  <TableHead className="text-right">Đơn hàng</TableHead>
                  <TableHead className="text-right">Thu</TableHead>
                  <TableHead className="text-right">Chi</TableHead>
                  <TableHead className="text-right">Ròng</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {monthly.map((row) => (
                  <TableRow key={row.month}>
                    <TableCell className="font-medium">{row.label}</TableCell>
                    <TableCell className="text-right">{row.orders}</TableCell>
                    <TableCell className={`text-right ${TREND_TONE_CLASS.up}`}>{formatVND(row.revenue)}</TableCell>
                    <TableCell className={`text-right ${TREND_TONE_CLASS.down}`}>{formatVND(row.expense)}</TableCell>
                    <TableCell className="text-right font-medium">{formatVND(row.net)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Doanh thu theo ngày — 30 ngày gần nhất</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {dailyError && <p className="p-4 text-sm text-destructive">{dailyError}</p>}
          {dailyLoading ? (
            <TableRowsSkeleton columns={["text", "text", "text"]} rows={6} />
          ) : daily.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted-foreground">Không có đơn hàng đã giao trong 30 ngày gần nhất.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Ngày</TableHead>
                  <TableHead className="text-right">Đơn đã giao</TableHead>
                  <TableHead className="text-right">Doanh thu</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {daily.map((p) => (
                  <TableRow key={p.period}>
                    <TableCell className="font-medium">{formatDate(p.period)}</TableCell>
                    <TableCell className="text-right">{p.orderCount}</TableCell>
                    <TableCell className="text-right">{formatVND(p.revenue)}</TableCell>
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
