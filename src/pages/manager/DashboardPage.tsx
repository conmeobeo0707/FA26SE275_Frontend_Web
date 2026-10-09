import { useState } from "react"
import { AlertTriangle, Package, ShoppingCart, TrendingDown, TrendingUp } from "lucide-react"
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

// ─── INTERFACES ───
interface DashboardStats {
  totalRevenue: number
  totalOrders: number
  newOrders: number
  lowStockCount: number
  revenueChangePct: number
  ordersChangePct: number
}
interface ChartPoint { label: string; revenue: number; orders: number }
interface TopProduct { id: string; name: string; image: string; category: string; soldQty: number; revenue: number }
interface RecentOrder {
  id: string
  orderCode: string
  customerName: string
  total: number
  status: "pending" | "confirmed" | "processing" | "shipped" | "delivered" | "cancelled"
  createdAt: string
}

const PLACEHOLDER_IMG = "https://placehold.co/40x40/f5e6d3/8b4513?text=P"
const formatVND = (n: number) => n.toLocaleString("vi-VN") + " ₫"
const formatDate = (s: string) => new Date(s).toLocaleDateString("vi-VN")

// ─── MOCK DATA ───
const MOCK_STATS: DashboardStats = { totalRevenue: 45800000, totalOrders: 234, newOrders: 12, lowStockCount: 5, revenueChangePct: 12.5, ordersChangePct: -3.2 }
const MOCK_CHART: ChartPoint[] = [
  { label: "T1", revenue: 18000000, orders: 89 }, { label: "T2", revenue: 22000000, orders: 102 },
  { label: "T3", revenue: 19500000, orders: 95 }, { label: "T4", revenue: 28000000, orders: 134 },
  { label: "T5", revenue: 31000000, orders: 148 }, { label: "T6", revenue: 26000000, orders: 121 },
  { label: "T7", revenue: 35000000, orders: 162 }, { label: "T8", revenue: 38000000, orders: 178 },
  { label: "T9", revenue: 42000000, orders: 195 }, { label: "T10", revenue: 45800000, orders: 234 },
  { label: "T11", revenue: 0, orders: 0 }, { label: "T12", revenue: 0, orders: 0 },
]
const MOCK_TOP: TopProduct[] = [
  { id: "1", name: "Bột mì số 8", image: PLACEHOLDER_IMG, category: "Bột", soldQty: 245, revenue: 12250000 },
  { id: "2", name: "Đường nâu Demerara", image: PLACEHOLDER_IMG, category: "Đường", soldQty: 189, revenue: 8505000 },
  { id: "3", name: "Bơ Anchor 1kg", image: PLACEHOLDER_IMG, category: "Bơ & Sữa", soldQty: 134, revenue: 10720000 },
  { id: "4", name: "Vani liquid 30ml", image: PLACEHOLDER_IMG, category: "Phụ gia", soldQty: 98, revenue: 1960000 },
  { id: "5", name: "Khuôn bánh tròn 20cm", image: PLACEHOLDER_IMG, category: "Dụng cụ", soldQty: 67, revenue: 3350000 },
]
const MOCK_ORDERS: RecentOrder[] = [
  { id: "1", orderCode: "ORD-2610-001", customerName: "Nguyễn Thị Hoa", total: 285000, status: "pending", createdAt: "2026-10-08T08:30:00" },
  { id: "2", orderCode: "ORD-2610-002", customerName: "Trần Văn Bắc", total: 520000, status: "processing", createdAt: "2026-10-08T07:15:00" },
  { id: "3", orderCode: "ORD-2610-003", customerName: "Lê Thị Cúc", total: 145000, status: "delivered", createdAt: "2026-10-07T16:45:00" },
  { id: "4", orderCode: "ORD-2610-004", customerName: "Phạm Minh Đức", total: 890000, status: "shipped", createdAt: "2026-10-07T14:20:00" },
  { id: "5", orderCode: "ORD-2610-005", customerName: "Đặng Thị Em", total: 340000, status: "cancelled", createdAt: "2026-10-07T11:00:00" },
]
// TODO: const { data } = useQuery({ queryKey: ['dashboard', period], queryFn: () => api.get('/manager/dashboard?period=' + period) })

const ORDER_STATUS_BADGE_CLASS: Record<RecentOrder["status"], string> = {
  pending: "bg-amber-500/10 text-amber-600 border border-amber-500/30",
  confirmed: "bg-blue-500/10 text-blue-600 border border-blue-500/30",
  processing: "bg-blue-500/10 text-blue-600 border border-blue-500/30",
  shipped: "bg-purple-500/10 text-purple-600 border border-purple-500/30",
  delivered: "bg-green-500/10 text-green-600 border border-green-500/30",
  cancelled: "bg-red-500/10 text-red-600 border border-red-500/30",
}
const ORDER_STATUS_LABEL: Record<RecentOrder["status"], string> = {
  pending: "Chờ xác nhận",
  confirmed: "Đã xác nhận",
  processing: "Đang xử lý",
  shipped: "Đang giao",
  delivered: "Đã giao",
  cancelled: "Đã hủy",
}

type Period = "today" | "week" | "month"

export default function DashboardPage() {
  const navigate = useNavigate()
  const [period, setPeriod] = useState<Period>("month")

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-end gap-2">
        <div className="inline-flex rounded-md border p-1">
          {([
            { value: "today", label: "Hôm nay" },
            { value: "week", label: "Tuần này" },
            { value: "month", label: "Tháng này" },
          ] as { value: Period; label: string }[]).map((option) => (
            <Button
              key={option.value}
              type="button"
              size="sm"
              variant={period === option.value ? "default" : "ghost"}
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
            <div className="text-2xl font-semibold">{formatVND(MOCK_STATS.totalRevenue)}</div>
            <p className={`mt-1 flex items-center gap-1 text-xs font-medium ${MOCK_STATS.revenueChangePct >= 0 ? "text-green-600" : "text-red-600"}`}>
              {MOCK_STATS.revenueChangePct >= 0 ? <TrendingUp className="size-3" /> : <TrendingDown className="size-3" />}
              {Math.abs(MOCK_STATS.revenueChangePct)}%
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Tổng đơn</CardTitle>
            <ShoppingCart className="size-5 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold">{MOCK_STATS.totalOrders}</div>
            <p className={`mt-1 flex items-center gap-1 text-xs font-medium ${MOCK_STATS.ordersChangePct >= 0 ? "text-green-600" : "text-red-600"}`}>
              {MOCK_STATS.ordersChangePct >= 0 ? <TrendingUp className="size-3" /> : <TrendingDown className="size-3" />}
              {Math.abs(MOCK_STATS.ordersChangePct)}%
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Đơn mới</CardTitle>
            <Package className="size-5 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold">{MOCK_STATS.newOrders}</div>
            <p className="mt-1 text-xs text-muted-foreground">hôm nay</p>
          </CardContent>
        </Card>

        <Card className="cursor-pointer" onClick={() => navigate(ROUTES.MANAGER.inventory)}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Cảnh báo kho</CardTitle>
            <AlertTriangle className="size-5 text-amber-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold">{MOCK_STATS.lowStockCount}</div>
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
            <BarChart data={MOCK_CHART}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="label" tickLine={false} axisLine={false} />
              <YAxis tickLine={false} axisLine={false} width={0} />
              <Tooltip
                formatter={(value, name) => (name === "Doanh thu" ? formatVND(Number(value)) : value)}
              />
              <Legend />
              <Bar dataKey="revenue" name="Doanh thu" fill="var(--color-chart-1)" radius={[4, 4, 0, 0]} />
              <Bar dataKey="orders" name="Đơn hàng" fill="var(--color-chart-2)" radius={[4, 4, 0, 0]} />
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
            {MOCK_ORDERS.map((order) => (
              <div key={order.id} className="flex items-center justify-between gap-3 rounded-lg border p-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{order.orderCode}</p>
                  <p className="truncate text-xs text-muted-foreground">{order.customerName}</p>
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
