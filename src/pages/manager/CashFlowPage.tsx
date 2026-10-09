import { useMemo, useState } from "react"
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"

import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

// ─── INTERFACES ───
interface MonthlyCashFlow { month: number; year: number; label: string; totalIncome: number; totalExpense: number; netCashFlow: number }
interface CashFlowTransaction { id: string; type: "income" | "expense"; category: string; amount: number; description: string; date: string; month: number; year: number }

const formatVND = (n: number) => n.toLocaleString("vi-VN") + " ₫"

// ─── MOCK DATA ───
const MOCK_MONTHLY: MonthlyCashFlow[] = [
  { month: 5, year: 2026, label: "T5", totalIncome: 38000000, totalExpense: 22000000, netCashFlow: 16000000 },
  { month: 6, year: 2026, label: "T6", totalIncome: 31000000, totalExpense: 19500000, netCashFlow: 11500000 },
  { month: 7, year: 2026, label: "T7", totalIncome: 42000000, totalExpense: 25000000, netCashFlow: 17000000 },
  { month: 8, year: 2026, label: "T8", totalIncome: 45000000, totalExpense: 28000000, netCashFlow: 17000000 },
  { month: 9, year: 2026, label: "T9", totalIncome: 39000000, totalExpense: 24000000, netCashFlow: 15000000 },
  { month: 10, year: 2026, label: "T10", totalIncome: 48000000, totalExpense: 30000000, netCashFlow: 18000000 },
]
const MOCK_TRANSACTIONS: CashFlowTransaction[] = [
  { id: "1", type: "income", category: "Đơn hàng", amount: 2850000, description: "Thanh toán ORD-001→012", date: "2026-10-01", month: 10, year: 2026 },
  { id: "2", type: "expense", category: "Nhập hàng", amount: 8500000, description: "Nhập bột mì Predma", date: "2026-10-02", month: 10, year: 2026 },
  { id: "3", type: "income", category: "Đơn hàng", amount: 4200000, description: "Thanh toán ORD-013→025", date: "2026-10-03", month: 10, year: 2026 },
  { id: "4", type: "expense", category: "Nhân sự", amount: 15000000, description: "Lương NV tháng 10", date: "2026-10-05", month: 10, year: 2026 },
  { id: "5", type: "income", category: "Đơn hàng", amount: 6800000, description: "Thanh toán ORD-026→040", date: "2026-10-06", month: 10, year: 2026 },
]
// TODO: useQuery(['cash-flow', year], ...)

const YEARS = [2025, 2026]

export default function CashFlowPage() {
  const [year, setYear] = useState(2026)
  const [monthFilter, setMonthFilter] = useState<number | "all">("all")

  const yearlyData = useMemo(() => MOCK_MONTHLY.filter((row) => row.year === year), [year])

  const totals = useMemo(() => {
    const totalIncome = yearlyData.reduce((sum, row) => sum + row.totalIncome, 0)
    const totalExpense = yearlyData.reduce((sum, row) => sum + row.totalExpense, 0)
    return { totalIncome, totalExpense, net: totalIncome - totalExpense }
  }, [yearlyData])

  const availableMonths = useMemo(() => yearlyData.map((row) => row.month), [yearlyData])

  const transactions = useMemo(() => {
    return MOCK_TRANSACTIONS
      .filter((t) => t.year === year && (monthFilter === "all" || t.month === monthFilter))
      .sort((a, b) => b.date.localeCompare(a.date))
  }, [year, monthFilter])

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Báo cáo dòng tiền</h1>
        <Select value={String(year)} onValueChange={(v) => setYear(Number(v))}>
          <SelectTrigger className="w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {YEARS.map((y) => (
              <SelectItem key={y} value={String(y)}>{y}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Tổng thu</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold text-green-600">{formatVND(totals.totalIncome)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Tổng chi</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold text-red-600">{formatVND(totals.totalExpense)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Dòng tiền ròng</CardTitle>
          </CardHeader>
          <CardContent>
            <p className={`text-2xl font-semibold ${totals.net >= 0 ? "text-green-600" : "text-red-600"}`}>{formatVND(totals.net)}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={yearlyData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="label" tickLine={false} axisLine={false} />
              <YAxis tickLine={false} axisLine={false} width={0} />
              <Tooltip
                formatter={(value, name) => [formatVND(Number(value)), name]}
                labelFormatter={(label) => {
                  const row = yearlyData.find((r) => r.label === label)
                  return row ? `${label} · Ròng: ${formatVND(row.netCashFlow)}` : label
                }}
              />
              <Legend />
              <Bar dataKey="totalIncome" name="Doanh thu" fill="#22c55e" radius={[4, 4, 0, 0]} />
              <Bar dataKey="totalExpense" name="Chi phí" fill="#ef4444" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold">Giao dịch</h2>
        <Select value={String(monthFilter)} onValueChange={(v) => setMonthFilter(v === "all" ? "all" : Number(v))}>
          <SelectTrigger className="w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả tháng</SelectItem>
            {availableMonths.map((m) => (
              <SelectItem key={m} value={String(m)}>Tháng {m}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardContent className="p-0">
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
              {transactions.map((t) => (
                <TableRow key={t.id}>
                  <TableCell className="text-muted-foreground">{new Date(t.date).toLocaleDateString("vi-VN")}</TableCell>
                  <TableCell>
                    <Badge className={t.type === "income" ? "bg-green-500/10 text-green-600 border border-green-500/30" : "bg-red-500/10 text-red-600 border border-red-500/30"}>
                      {t.type === "income" ? "Thu" : "Chi"}
                    </Badge>
                  </TableCell>
                  <TableCell>{t.category}</TableCell>
                  <TableCell className="text-muted-foreground">{t.description}</TableCell>
                  <TableCell className={`text-right font-medium ${t.type === "income" ? "text-green-600" : "text-red-600"}`}>
                    {t.type === "income" ? "+" : "-"}{formatVND(t.amount)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
