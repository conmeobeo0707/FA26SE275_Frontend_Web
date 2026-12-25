import { useState } from "react"
import { Link } from "react-router-dom"
import { ArrowDownLeft, ArrowUpRight, Scale, Truck } from "lucide-react"

import { PageHeader } from "@/components/common/PageHeader"
import { StatCard } from "@/components/common/StatCard"
import { DashboardCard } from "@/components/dashboard/DashboardCard"
import { CashFlowChart } from "@/components/dashboard/manager/CashFlowChart"
import { SupplierDebtCard } from "@/components/dashboard/manager/SupplierDebtCard"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { BarChartSkeleton, TableRowsSkeleton } from "@/components/ui/skeleton-patterns"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ROUTES } from "@/config/routes"
import { useDashboardQuery } from "@/hooks/useDashboardQuery"
import { formatVND } from "@/lib/format"
import { TREND_TONE_CLASS } from "@/lib/statusStyles"
import { cn } from "@/lib/utils"
import { roleDashboardService } from "@/services/roleDashboardService"
import { yearsUntilNow } from "@/lib/yearOptions"
import type { CashFlowReport } from "@/types"

type CashFlowMonth = CashFlowReport["months"][number]

const monthKey = (year: number, month: number) => `${year}-${String(month).padStart(2, "0")}`

/** Money figure for a card: "—" while there is no report. */
const money = (value: number | undefined) => (value === undefined ? "—" : formatVND(value))

/** Net is the only figure that can be negative, so its color follows the sign. */
const netTone = (net: number) => (net < 0 ? TREND_TONE_CLASS.down : TREND_TONE_CLASS.up)

/**
 * Cash basis: receipt vouchers in, active expense vouchers and supplier payments out.
 * Two `cash-flow` calls: the current month for the stat cards, the chosen year for the chart and
 * the monthly table. Every figure is a field the BE returns as is (nothing is added up here).
 * Individual vouchers are on the receipt and expense pages, linked from the monthly table.
 */
export default function CashFlowPage() {
  const now = new Date()
  const currentKey = monthKey(now.getFullYear(), now.getMonth() + 1)
  const [year, setYear] = useState(now.getFullYear())
  /** The stat cards always show the current month, whatever year is chosen below. */
  const current = useDashboardQuery(["cash-flow", "current", currentKey], () =>
    roleDashboardService.cashFlow({ from: currentKey, to: currentKey }),
  )
  const cashFlow = useDashboardQuery(["cash-flow", year], () =>
    roleDashboardService.cashFlow({ from: `${year}-01`, to: `${year}-12` }),
  )
  const selected = current.data?.months.find((m) => m.month === currentKey)
  const monthLabel = `${now.getMonth() + 1}/${now.getFullYear()}`

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Báo cáo dòng tiền"
        actions={
          <>
            <Select value={String(year)} onValueChange={(v) => setYear(Number(v))}>
              <SelectTrigger aria-label="Năm" className="w-28">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {yearsUntilNow().map((y) => (
                  <SelectItem key={y} value={String(y)}>
                    {y}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label={`Tiền thu tháng ${monthLabel}`}
          icon={ArrowDownLeft}
          value={money(selected?.cashIn)}
          isLoading={current.isPending}
          valueClassName={selected ? TREND_TONE_CLASS.up : undefined}
        />
        <StatCard
          label="Phiếu chi"
          icon={ArrowUpRight}
          value={money(selected?.expenses)}
          isLoading={current.isPending}
          valueClassName={selected ? TREND_TONE_CLASS.down : undefined}
        />
        <StatCard
          label="Trả nhà cung cấp"
          icon={Truck}
          value={money(selected?.supplierPayments)}
          isLoading={current.isPending}
          valueClassName={selected ? TREND_TONE_CLASS.down : undefined}
        />
        <StatCard
          label="Dòng tiền ròng"
          icon={Scale}
          value={money(selected?.net)}
          isLoading={current.isPending}
          valueClassName={selected ? netTone(selected.net) : undefined}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <DashboardCard
          className="lg:col-span-2"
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
      </div>

      <DashboardCard
        title={`Chi tiết theo tháng năm ${year}`}
        query={cashFlow}
        skeleton={<TableRowsSkeleton columns={["text", "text", "text", "text", "text"]} rows={6} />}
        action={
          <div className="flex gap-2">
            <Button asChild variant="outline" size="sm">
              <Link to={ROUTES.MANAGER.receiptVouchers}>Xem phiếu thu</Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link to={ROUTES.MANAGER.expenseVouchers}>Xem phiếu chi</Link>
            </Button>
          </div>
        }
      >
        {(data) => (
          <MonthlyTable months={data.months} currentKey={currentKey} />
        )}
      </DashboardCard>
    </div>
  )
}

/** One row per month of the chosen year; the current month (if it is in that year) is highlighted. */
function MonthlyTable({ months, currentKey }: { months: CashFlowMonth[]; currentKey: string }) {
  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Tháng</TableHead>
            <TableHead className="text-right">Tiền thu</TableHead>
            <TableHead className="text-right">Phiếu chi</TableHead>
            <TableHead className="text-right">Trả nhà cung cấp</TableHead>
            <TableHead className="text-right">Dòng tiền ròng</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {months.map((m) => {
            const monthNumber = Number(m.month.slice(5, 7))
            const isCurrent = m.month === currentKey
            return (
              <TableRow key={m.month} data-state={isCurrent ? "selected" : undefined}>
                <TableCell className={cn("whitespace-nowrap", isCurrent && "font-semibold")}>
                  Tháng {monthNumber}
                  {isCurrent && <span className="ml-2 text-xs font-normal text-muted-foreground">(tháng này)</span>}
                </TableCell>
                <TableCell className={cn("text-right tabular-nums", m.cashIn > 0 && TREND_TONE_CLASS.up)}>
                  {formatVND(m.cashIn)}
                </TableCell>
                <TableCell className={cn("text-right tabular-nums", m.expenses > 0 && TREND_TONE_CLASS.down)}>
                  {formatVND(m.expenses)}
                </TableCell>
                <TableCell className={cn("text-right tabular-nums", m.supplierPayments > 0 && TREND_TONE_CLASS.down)}>
                  {formatVND(m.supplierPayments)}
                </TableCell>
                <TableCell className={cn("text-right font-semibold tabular-nums", m.net !== 0 && netTone(m.net))}>
                  {formatVND(m.net)}
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}
