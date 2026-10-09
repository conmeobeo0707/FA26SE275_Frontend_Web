import { useMemo, useState } from "react"
import { Search } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Separator } from "@/components/ui/separator"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

// ─── INTERFACES (shared with Manager OrderManagementPage) ───
interface OrderItem { productId: string; productName: string; productImage: string; qty: number; price: number; unit: string }
type OrderStatus = "pending" | "confirmed" | "processing" | "shipped" | "delivered" | "cancelled"
interface Order {
  id: string
  orderCode: string
  customerName: string
  customerPhone: string
  customerAddress: string
  items: OrderItem[]
  subtotal: number
  shippingFee: number
  total: number
  status: OrderStatus
  note: string
  createdAt: string
}

const PLACEHOLDER_IMG = "https://placehold.co/48x48/f5e6d3/8b4513?text=P"
const formatVND = (n: number) => n.toLocaleString("vi-VN") + " ₫"
const formatDateTime = (s: string) => new Date(s).toLocaleString("vi-VN")

// ─── MOCK DATA ───
const MOCK_ORDERS: Order[] = [
  { id: "1", orderCode: "ORD-2610-001", customerName: "Nguyễn Thị Hoa", customerPhone: "0901111111", customerAddress: "123 Nguyễn Huệ, Q1, HCM", items: [{ productId: "1", productName: "Bột mì số 8", productImage: PLACEHOLDER_IMG, qty: 2, price: 50000, unit: "kg" }], subtotal: 100000, shippingFee: 30000, total: 130000, status: "pending", note: "Giao giờ hành chính", createdAt: "2026-10-08T08:30:00" },
  { id: "2", orderCode: "ORD-2610-002", customerName: "Trần Văn Bắc", customerPhone: "0912222222", customerAddress: "456 Lê Lợi, Q3, HCM", items: [{ productId: "2", productName: "Đường cát", productImage: PLACEHOLDER_IMG, qty: 5, price: 28000, unit: "kg" }, { productId: "4", productName: "Vani liquid", productImage: PLACEHOLDER_IMG, qty: 2, price: 35000, unit: "chai" }], subtotal: 210000, shippingFee: 25000, total: 235000, status: "confirmed", note: "", createdAt: "2026-10-08T07:50:00" },
  { id: "3", orderCode: "ORD-2610-003", customerName: "Lê Thị Cúc", customerPhone: "0923333333", customerAddress: "789 CMT8, Q10, HCM", items: [{ productId: "3", productName: "Bơ Anchor 1kg", productImage: PLACEHOLDER_IMG, qty: 1, price: 180000, unit: "hộp" }], subtotal: 180000, shippingFee: 35000, total: 215000, status: "processing", note: "", createdAt: "2026-10-08T07:15:00" },
  { id: "4", orderCode: "ORD-2610-004", customerName: "Phạm Minh Đức", customerPhone: "0934444444", customerAddress: "101 Đinh Tiên Hoàng, Bình Thạnh", items: [{ productId: "5", productName: "Khuôn bánh tròn", productImage: PLACEHOLDER_IMG, qty: 3, price: 120000, unit: "cái" }], subtotal: 360000, shippingFee: 40000, total: 400000, status: "shipped", note: "Gọi trước khi giao", createdAt: "2026-10-07T14:20:00" },
  { id: "5", orderCode: "ORD-2610-005", customerName: "Đặng Thị Em", customerPhone: "0945555555", customerAddress: "22 Võ Văn Tần, Q3, HCM", items: [{ productId: "6", productName: "Bột hạnh nhân", productImage: PLACEHOLDER_IMG, qty: 1, price: 145000, unit: "kg" }], subtotal: 145000, shippingFee: 20000, total: 165000, status: "delivered", note: "", createdAt: "2026-10-06T11:00:00" },
  { id: "6", orderCode: "ORD-2610-006", customerName: "Võ Thị Phương", customerPhone: "0956666666", customerAddress: "33 Pasteur, Q1, HCM", items: [{ productId: "7", productName: "Màu thực phẩm set", productImage: PLACEHOLDER_IMG, qty: 1, price: 65000, unit: "bộ" }], subtotal: 65000, shippingFee: 20000, total: 85000, status: "cancelled", note: "Khách hủy", createdAt: "2026-10-06T09:00:00" },
  { id: "7", orderCode: "ORD-2610-007", customerName: "Dương Văn Quang", customerPhone: "0967777777", customerAddress: "88 Điện Biên Phủ, Bình Thạnh", items: [{ productId: "1", productName: "Bột mì số 8", productImage: PLACEHOLDER_IMG, qty: 4, price: 50000, unit: "kg" }], subtotal: 200000, shippingFee: 30000, total: 230000, status: "pending", note: "", createdAt: "2026-10-08T06:40:00" },
]
// TODO: const { data: { orders = [] } = {} } = useQuery({ queryKey: ['staff-orders', status], queryFn: () => api.get('/staff/orders', { params: { status } }) })

const STATUS_TABS: { value: OrderStatus | "all"; label: string }[] = [
  { value: "all", label: "Tất cả" },
  { value: "pending", label: "Chờ xác nhận" },
  { value: "processing", label: "Đang xử lý" },
  { value: "shipped", label: "Đang giao" },
  { value: "delivered", label: "Đã giao" },
]
const STATUS_BADGE_CLASS: Record<OrderStatus, string> = {
  pending: "bg-amber-500/10 text-amber-600 border border-amber-500/30",
  confirmed: "bg-blue-500/10 text-blue-600 border border-blue-500/30",
  processing: "bg-indigo-500/10 text-indigo-600 border border-indigo-500/30",
  shipped: "bg-purple-500/10 text-purple-600 border border-purple-500/30",
  delivered: "bg-green-500/10 text-green-600 border border-green-500/30",
  cancelled: "bg-red-500/10 text-red-600 border border-red-500/30",
}
const STATUS_LABEL: Record<OrderStatus, string> = {
  pending: "Chờ xác nhận",
  confirmed: "Đã xác nhận",
  processing: "Đang xử lý",
  shipped: "Đang giao",
  delivered: "Đã giao",
  cancelled: "Đã hủy",
}

export default function StaffOrdersPage() {
  const [statusTab, setStatusTab] = useState<OrderStatus | "all">("all")
  const [search, setSearch] = useState("")
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)

  const filteredOrders = useMemo(() => {
    const term = search.trim().toLowerCase()
    return MOCK_ORDERS.filter((order) => {
      const matchesStatus = statusTab === "all" || order.status === statusTab
      const matchesTerm = !term || order.orderCode.toLowerCase().includes(term)
      return matchesStatus && matchesTerm
    })
  }, [statusTab, search])

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold tracking-tight">Đơn hàng</h1>

      <Tabs value={statusTab} onValueChange={(v) => setStatusTab(v as OrderStatus | "all")}>
        <TabsList className="h-auto flex-wrap">
          {STATUS_TABS.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value}>{tab.label}</TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <div className="relative">
        <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input placeholder="Tìm theo mã đơn..." className="max-w-sm pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      <Card>
        <CardContent className="p-0">
          {filteredOrders.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-16 text-center">
              <p className="text-sm text-muted-foreground">Không tìm thấy đơn hàng nào phù hợp</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mã đơn</TableHead>
                  <TableHead>Khách hàng</TableHead>
                  <TableHead>Tổng tiền</TableHead>
                  <TableHead>TT</TableHead>
                  <TableHead>Ngày đặt</TableHead>
                  <TableHead className="text-right">Xem</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredOrders.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell className="font-medium">{order.orderCode}</TableCell>
                    <TableCell>{order.customerName}</TableCell>
                    <TableCell>{formatVND(order.total)}</TableCell>
                    <TableCell>
                      <Badge className={STATUS_BADGE_CLASS[order.status]}>{STATUS_LABEL[order.status]}</Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{formatDateTime(order.createdAt)}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" onClick={() => setSelectedOrder(order)}>Xem</Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Sheet open={!!selectedOrder} onOpenChange={(open) => !open && setSelectedOrder(null)}>
        <SheetContent className="w-full gap-0 sm:max-w-[480px]">
          {selectedOrder && (
            <>
              <SheetHeader>
                <SheetTitle>Đơn #{selectedOrder.orderCode}</SheetTitle>
                <SheetDescription>{formatDateTime(selectedOrder.createdAt)}</SheetDescription>
              </SheetHeader>
              <div className="flex flex-col gap-4 overflow-y-auto px-4">
                <div className="rounded-lg border p-3 text-sm">
                  <p className="font-medium">{selectedOrder.customerName}</p>
                  <p className="text-muted-foreground">{selectedOrder.customerPhone}</p>
                  <p className="text-muted-foreground">{selectedOrder.customerAddress}</p>
                </div>
                <Separator />
                <div className="flex flex-col gap-3">
                  {selectedOrder.items.map((item) => (
                    <div key={item.productId} className="flex items-center gap-3">
                      <img src={item.productImage} alt={item.productName} className="size-12 rounded object-cover" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{item.productName}</p>
                        <p className="text-xs text-muted-foreground">{item.qty} × {formatVND(item.price)}</p>
                      </div>
                      <p className="text-sm font-medium">{formatVND(item.qty * item.price)}</p>
                    </div>
                  ))}
                </div>
                <div className="flex flex-col gap-1 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Tạm tính</span>
                    <span>{formatVND(selectedOrder.subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Phí ship</span>
                    <span>{formatVND(selectedOrder.shippingFee)}</span>
                  </div>
                  <div className="flex justify-between text-base font-bold">
                    <span>Tổng</span>
                    <span>{formatVND(selectedOrder.total)}</span>
                  </div>
                </div>
                <Separator />
                <Badge className={STATUS_BADGE_CLASS[selectedOrder.status]}>{STATUS_LABEL[selectedOrder.status]}</Badge>
                {selectedOrder.note && <p className="text-sm text-muted-foreground italic">{selectedOrder.note}</p>}
              </div>
              <SheetFooter className="flex-row justify-end gap-2">
                {selectedOrder.status === "pending" && <Button className="bg-blue-600 hover:bg-blue-700">Xác nhận đơn</Button>}
                {selectedOrder.status === "confirmed" && <Button className="bg-indigo-600 hover:bg-indigo-700">Bắt đầu đóng gói</Button>}
                {selectedOrder.status === "processing" && <Button className="bg-purple-600 hover:bg-purple-700">Bàn giao vận chuyển</Button>}
              </SheetFooter>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  )
}
