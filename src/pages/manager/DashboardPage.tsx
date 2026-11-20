import { useEffect, useState } from "react"
import { AlertTriangle, CalendarDays, Package, ShoppingCart, TrendingDown, TrendingUp } from "lucide-react"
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
import { useNavigate } from "react-router-dom"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ROUTES } from "@/config/routes"
import { useYearCashFlow } from "@/hooks/useYearCashFlow"
import { getApiErrorMessage } from "@/lib/apiError"
import { formatDate } from "@/lib/format"
import { staffOrderService } from "@/services/staffOrderService"
import type { ApiOrderStatus, ApiOrderSummary } from "@/types"
import { STATUS_TONE_CLASS } from "@/lib/statusStyles"

// ─── INTERFACES ───
interface TopProduct { id: string; name: string; image: string; category: string; soldQty: number; revenue: number }
const PLACEHOLDER_IMG = "https://placehold.co/40x40/f5e6d3/8b4513?text=P"
const formatVND = (n: number) => n.toLocaleString("vi-VN") + " ₫"

// ─── MOCK DATA ───
const MOCK_TOP: TopProduct[] = [
  { id: "1", name: "Bột mì số 8", image: PLACEHOLDER_IMG, category: "Bột", soldQty: 245, revenue: 12250000 },
  { id: "2", name: "Đường nâu Demerara", image: PLACEHOLDER_IMG, category: "Đường", soldQty: 189, revenue: 8505000 },
  { id: "3", name: "Bơ Anchor 1kg", image: PLACEHOLDER_IMG, category: "Bơ & Sữa", soldQty: 134, revenue: 10720000 },
  { id: "4", name: "Vani liquid 30ml", image: PLACEHOLDER_IMG, category: "Phụ gia", soldQty: 98, revenue: 1960000 },
  { id: "5", name: "Khuôn bánh tròn 20cm", image: PLACEHOLDER_IMG, category: "Dụng cụ", soldQty: 67, revenue: 3350000 },
]
// TODO(BE): top products and low-stock count have no backend source on the manager side yet
// (no sales-by-product report; `GET /api/warehouse/inventory/low-stock` exists but is outside this
// integration's scope). They stay mock until wired.
const MOCK_LOW_STOCK_COUNT = 5

const ORDER_STATUS_BADGE_CLASS: Record<ApiOrderStatus, string> = {
  AWAITING_PAYMENT: STATUS_TONE_CLASS.neutral,
  PENDING: STATUS_TONE_CLASS.warning,
  CONFIRMED: STATUS_TONE_CLASS.info,
  READY_TO_SHIP: STATUS_TONE_CLASS.progress,
  SHIPPING: STATUS_TONE_CLASS.active,
  DELIVERED: STATUS_TONE_CLASS.success,
  CANCELLED: STATUS_TONE_CLASS.danger,
}
const ORDER_STATUS_LABEL: Record<ApiOrderStatus, string> = {
  AWAITING_PAYMENT: "Chờ thanh toán",
  PENDING: "Chờ xác nhận",
  CONFIRMED: "Đã xác nhận",
  READY_TO_SHIP: "Sẵn sàng giao",
  SHIPPING: "Đang giao",
  DELIVERED: "Đã giao",
  CANCELLED: "Đã hủy",
}

type Period = "today" | "week" | "month"

export default function DashboardPage() {
  const navigate = useNavigate()
  const [period, setPeriod] = useState<Period>("month")
  const { data: monthly } = useYearCashFlow(new Date().getFullYear())
  const [stats, setStats] = useState({ revenue: 0, orders: 0, revenueChangePct: null as number | null, ordersChangePct: null as number | null })
  const [pendingCount, setPendingCount] = useState(0)
  const [recentOrders, setRecentOrders] = useState<ApiOrderSummary[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    // Current window vs the equally long window right before it, for the % change.
    const days = period === "today" ? 1 : period === "week" ? 7 : 30
    const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
    const shift = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
    const today = new Date()
    const curFrom = shift(today, -(days - 1))
    const prevTo = shift(curFrom, -1)
    const prevFrom = shift(prevTo, -(days - 1))
    const pct = (cur: number, prev: number) => (prev === 0 ? null : Math.round(((cur - prev) / prev) * 1000) / 10)
    Promise.all([
      staffOrderService.revenueReport({ type: "DAY", from: iso(curFrom), to: iso(today) }),
      staffOrderService.revenueReport({ type: "DAY", from: iso(prevFrom), to: iso(prevTo) }),
    ])
      .then(([cur, prev]) => {
        setError(null)
        setStats({
          revenue: cur.totalRevenue,
          orders: cur.totalOrders,
          revenueChangePct: pct(cur.totalRevenue, prev.totalRevenue),
          ordersChangePct: pct(cur.totalOrders, prev.totalOrders),
        })
      })
      .catch((e) => setError(getApiErrorMessage(e, "Không tải được số liệu doanh thu.")))
  }, [period])

  useEffect(() => {
    staffOrderService.list({ status: "PENDING", page: 0, size: 1 }).then((r) => setPendingCount(r.totalElements)).catch(() => setPendingCount(0))
    staffOrderService.list({ page: 0, size: 5 }).then((r) => setRecentOrders(r.content)).catch(() => setRecentOrders([]))
  }, [])

  return (
    <div className="flex flex-col gap-6">
      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="flex flex-col gap-3 rounded-xl border bg-card p-3 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-primary/10 p-2 text-primary">
            <CalendarDays className="size-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-semibold">Khoảng thời gian</p>
            <p className="text-xs text-muted-foreground">Chọn kỳ báo cáo cần xem</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Khoảng thời gian báo cáo">
          {([
            { value: "today", label: "Hôm nay" },
            { value: "week", label: "7 ngày" },
            { value: "month", label: "30 ngày" },
          ] as { value: Period; label: string }[]).map((option) => (
            <Button
              key={option.value}
              type="button"
              variant="outline"
              aria-pressed={period === option.value}
              className={`h-10 border px-3 text-sm font-medium ${
                period === option.value
                  ? "border-primary/40 bg-primary/10 text-primary hover:bg-primary/15"
                  : "border-transparent bg-muted text-muted-foreground hover:bg-muted/80"
              }`}
              onClick={() => setPeriod(option.value)}
            >
              {option.label}
            </Button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Doanh thu</CardTitle>
            <TrendingUp className="size-5 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold">{formatVND(stats.revenue)}</div>
            {stats.revenueChangePct === null ? (
              <p className="mt-1 text-xs text-muted-foreground">chưa có kỳ trước để so sánh</p>
            ) : (
              <p className={`mt-1 flex items-center gap-1 text-xs font-medium ${stats.revenueChangePct >= 0 ? "text-success" : "text-destructive"}`}>
                {stats.revenueChangePct >= 0 ? <TrendingUp className="size-3" /> : <TrendingDown className="size-3" />}
                {Math.abs(stats.revenueChangePct)}%
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Đơn đã giao</CardTitle>
            <ShoppingCart className="size-5 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold">{stats.orders}</div>
            {stats.ordersChangePct === null ? (
              <p className="mt-1 text-xs text-muted-foreground">chưa có kỳ trước để so sánh</p>
            ) : (
              <p className={`mt-1 flex items-center gap-1 text-xs font-medium ${stats.ordersChangePct >= 0 ? "text-success" : "text-destructive"}`}>
                {stats.ordersChangePct >= 0 ? <TrendingUp className="size-3" /> : <TrendingDown className="size-3" />}
                {Math.abs(stats.ordersChangePct)}%
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Đơn mới</CardTitle>
            <Package className="size-5 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold">{pendingCount}</div>
            <p className="mt-1 text-xs text-muted-foreground">chờ xác nhận</p>
          </CardContent>
        </Card>

        <Card className="cursor-pointer" onClick={() => navigate(ROUTES.MANAGER.inventory)}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Cảnh báo kho</CardTitle>
            <AlertTriangle className="size-5 text-warning" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold">{MOCK_LOW_STOCK_COUNT}</div>
            <p className="mt-1 text-xs text-muted-foreground">sản phẩm sắp hết</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Doanh thu &amp; đơn hàng theo tháng</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={monthly}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="label" tickLine={false} axisLine={false} />
              <YAxis tickLine={false} axisLine={false} width={0} />
              <Tooltip
                formatter={(value, name) => (name === "Doanh thu" ? formatVND(Number(value)) : value)}
              />
              <Legend />
              <Bar dataKey="revenue" name="Doanh thu" fill="var(--color-chart-1)" radius={[4, 4, 0, 0]} />
              <Bar dataKey="orders" name="Đơn đã giao" fill="var(--color-chart-2)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle className="text-base">Top sản phẩm tháng này</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>#</TableHead>
                  <TableHead>Sản phẩm</TableHead>
                  <TableHead>Danh mục</TableHead>
                  <TableHead>SL bán</TableHead>
                  <TableHead className="text-right">Doanh thu</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {MOCK_TOP.map((product, index) => (
                  <TableRow key={product.id}>
                    <TableCell className="text-muted-foreground">{index + 1}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <img src={product.image} alt={product.name} className="size-8 rounded object-cover" />
                        <span className="font-medium">{product.name}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{product.category}</Badge>
                    </TableCell>
                    <TableCell>{product.soldQty}</TableCell>
                    <TableCell className="text-right">{formatVND(product.revenue)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Đơn hàng gần đây</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {recentOrders.map((order) => (
              <div key={order.id} className="flex items-center justify-between gap-3 rounded-lg border p-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{order.code}</p>
                  <p className="truncate text-xs text-muted-foreground">{order.receiverName}</p>
                  <p className="text-xs text-muted-foreground">{formatDate(order.createdAt)}</p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span className="text-sm font-medium">{formatVND(order.total)}</span>
                  <Badge className={ORDER_STATUS_BADGE_CLASS[order.status]}>{ORDER_STATUS_LABEL[order.status]}</Badge>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
