import { useMemo, useState } from "react"
import { Search } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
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

// ─── INTERFACES ───
interface OrderItem { productId: string; productName: string; productImage: string; qty: number; price: number; unit: string }
type OrderStatus = "pending" | "confirmed" | "processing" | "shipped" | "delivered" | "cancelled"
type PaymentMethod = "cod" | "bank_transfer" | "momo"
type PaymentStatus = "unpaid" | "paid" | "refunded"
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
  paymentMethod: PaymentMethod
  paymentStatus: PaymentStatus
  note: string
  createdAt: string
}

const PLACEHOLDER_IMG = "https://placehold.co/48x48/f5e6d3/8b4513?text=P"
const formatVND = (n: number) => n.toLocaleString("vi-VN") + " ₫"
const formatDateTime = (s: string) => new Date(s).toLocaleString("vi-VN")

// ─── MOCK DATA ───
const MOCK_ORDERS: Order[] = [
  { id: "1", orderCode: "ORD-2610-001", customerName: "Nguyễn Thị Hoa", customerPhone: "0901111111", customerAddress: "123 Nguyễn Huệ, Q1, HCM", items: [{ productId: "1", productName: "Bột mì số 8", productImage: PLACEHOLDER_IMG, qty: 2, price: 50000, unit: "kg" }], subtotal: 100000, shippingFee: 30000, total: 130000, status: "pending", paymentMethod: "cod", paymentStatus: "unpaid", note: "Giao giờ hành chính", createdAt: "2026-10-08T08:30:00" },
  { id: "2", orderCode: "ORD-2610-002", customerName: "Trần Văn Bắc", customerPhone: "0912222222", customerAddress: "456 Lê Lợi, Q3, HCM", items: [{ productId: "2", productName: "Đường cát", productImage: PLACEHOLDER_IMG, qty: 5, price: 28000, unit: "kg" }, { productId: "4", productName: "Vani liquid", productImage: PLACEHOLDER_IMG, qty: 2, price: 35000, unit: "chai" }], subtotal: 210000, shippingFee: 25000, total: 235000, status: "processing", paymentMethod: "momo", paymentStatus: "paid", note: "", createdAt: "2026-10-08T07:15:00" },
  { id: "3", orderCode: "ORD-2610-003", customerName: "Lê Thị Cúc", customerPhone: "0923333333", customerAddress: "789 CMT8, Q10, HCM", items: [{ productId: "3", productName: "Bơ Anchor 1kg", productImage: PLACEHOLDER_IMG, qty: 1, price: 180000, unit: "hộp" }], subtotal: 180000, shippingFee: 35000, total: 215000, status: "delivered", paymentMethod: "bank_transfer", paymentStatus: "paid", note: "", createdAt: "2026-10-07T16:45:00" },
  { id: "4", orderCode: "ORD-2610-004", customerName: "Phạm Minh Đức", customerPhone: "0934444444", customerAddress: "101 Đinh Tiên Hoàng, Bình Thạnh", items: [{ productId: "5", productName: "Khuôn bánh tròn", productImage: PLACEHOLDER_IMG, qty: 3, price: 120000, unit: "cái" }], subtotal: 360000, shippingFee: 40000, total: 400000, status: "shipped", paymentMethod: "cod", paymentStatus: "unpaid", note: "Gọi trước khi giao", createdAt: "2026-10-07T14:20:00" },
  { id: "5", orderCode: "ORD-2610-005", customerName: "Đặng Thị Em", customerPhone: "0945555555", customerAddress: "22 Võ Văn Tần, Q3, HCM", items: [{ productId: "6", productName: "Bột hạnh nhân", productImage: PLACEHOLDER_IMG, qty: 1, price: 145000, unit: "kg" }], subtotal: 145000, shippingFee: 20000, total: 165000, status: "cancelled", paymentMethod: "momo", paymentStatus: "refunded", note: "Khách hủy", createdAt: "2026-10-07T11:00:00" },
]
// TODO: const { data: { orders = [], total = 0 } = {} } = useQuery({ queryKey: ['orders', { status, page }], queryFn: () => api.get('/manager/orders', { params }) })

const STATUS_TABS: { value: OrderStatus | "all"; label: string }[] = [
  { value: "all", label: "Tất cả" },
  { value: "pending", label: "Chờ xác nhận" },
  { value: "processing", label: "Đang xử lý" },
  { value: "shipped", label: "Đang giao" },
  { value: "delivered", label: "Đã giao" },
  { value: "cancelled", label: "Đã hủy" },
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
const PAYMENT_METHOD_BADGE_CLASS: Record<PaymentMethod, string> = {
  cod: "bg-gray-500/10 text-gray-600 border border-gray-500/30",
  bank_transfer: "bg-blue-500/10 text-blue-600 border border-blue-500/30",
  momo: "bg-pink-500/10 text-pink-600 border border-pink-500/30",
}
const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  cod: "COD",
  bank_transfer: "Chuyển khoản",
  momo: "MoMo",
}
const PAYMENT_STATUS_BADGE_CLASS: Record<PaymentStatus, string> = {
  unpaid: "bg-amber-500/10 text-amber-600 border border-amber-500/30",
  paid: "bg-green-500/10 text-green-600 border border-green-500/30",
  refunded: "bg-orange-500/10 text-orange-600 border border-orange-500/30",
}
const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  unpaid: "Chưa thanh toán",
  paid: "Đã thanh toán",
  refunded: "Đã hoàn tiền",
}

export default function OrderManagementPage() {
  const [statusTab, setStatusTab] = useState<OrderStatus | "all">("all")
  const [search, setSearch] = useState("")
  const [paymentFilter, setPaymentFilter] = useState<PaymentMethod | "all">("all")
  const [fromDate, setFromDate] = useState("")
  const [toDate, setToDate] = useState("")
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)

  const filteredOrders = useMemo(() => {
    const term = search.trim().toLowerCase()
    return MOCK_ORDERS.filter((order) => {
      const matchesStatus = statusTab === "all" || order.status === statusTab
      const matchesTerm =
        !term || order.orderCode.toLowerCase().includes(term) || order.customerName.toLowerCase().includes(term)
      const matchesPayment = paymentFilter === "all" || order.paymentMethod === paymentFilter
      const orderDate = order.createdAt.slice(0, 10)
      const matchesFrom = !fromDate || orderDate >= fromDate
      const matchesTo = !toDate || orderDate <= toDate
      return matchesStatus && matchesTerm && matchesPayment && matchesFrom && matchesTo
    })
  }, [statusTab, search, paymentFilter, fromDate, toDate])

  function countFor(status: OrderStatus | "all") {
    return status === "all" ? MOCK_ORDERS.length : MOCK_ORDERS.filter((o) => o.status === status).length
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Quản lý đơn hàng</h1>
        <Badge variant="secondary">{MOCK_ORDERS.length}</Badge>
      </div>

      <Tabs value={statusTab} onValueChange={(value) => setStatusTab(value as OrderStatus | "all")}>
        <TabsList className="h-auto flex-wrap">
          {STATUS_TABS.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value} className="gap-1.5">
              {tab.label}
              <Badge variant="secondary" className="px-1.5">{countFor(tab.value)}</Badge>
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Tìm theo mã đơn hoặc tên khách..." className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Select value={paymentFilter} onValueChange={(value) => setPaymentFilter(value as PaymentMethod | "all")}>
          <SelectTrigger className="w-full sm:w-44">
            <SelectValue placeholder="PTTT" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả PTTT</SelectItem>
            <SelectItem value="cod">COD</SelectItem>
            <SelectItem value="bank_transfer">Chuyển khoản</SelectItem>
            <SelectItem value="momo">MoMo</SelectItem>
          </SelectContent>
        </Select>
        <Input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="w-full sm:w-40" />
        <Input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="w-full sm:w-40" />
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
                  <TableHead>PTTT</TableHead>
                  <TableHead>TT đơn</TableHead>
                  <TableHead>TT TT</TableHead>
                  <TableHead>Ngày đặt</TableHead>
                  <TableHead className="text-right">Xem</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredOrders.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell className="font-medium">{order.orderCode}</TableCell>
                    <TableCell>
                      <p>{order.customerName}</p>
                      <p className="text-xs text-muted-foreground">{order.customerPhone}</p>
                    </TableCell>
                    <TableCell>{formatVND(order.total)}</TableCell>
                    <TableCell>
                      <Badge className={PAYMENT_METHOD_BADGE_CLASS[order.paymentMethod]}>{PAYMENT_METHOD_LABEL[order.paymentMethod]}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge className={STATUS_BADGE_CLASS[order.status]}>{STATUS_LABEL[order.status]}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge className={PAYMENT_STATUS_BADGE_CLASS[order.paymentStatus]}>{PAYMENT_STATUS_LABEL[order.paymentStatus]}</Badge>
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
                <div className="flex items-center gap-2">
                  <Badge className={STATUS_BADGE_CLASS[selectedOrder.status]}>{STATUS_LABEL[selectedOrder.status]}</Badge>
                  <Badge className={PAYMENT_STATUS_BADGE_CLASS[selectedOrder.paymentStatus]}>{PAYMENT_STATUS_LABEL[selectedOrder.paymentStatus]}</Badge>
                </div>
                {selectedOrder.note && <p className="text-sm text-muted-foreground italic">{selectedOrder.note}</p>}
              </div>
              <SheetFooter className="flex-row justify-end gap-2">
                {selectedOrder.status === "pending" && (
                  <>
                    <Button variant="outline" className="border-destructive text-destructive hover:bg-destructive/10">Hủy đơn</Button>
                    <Button className="bg-blue-600 hover:bg-blue-700">Xác nhận đơn</Button>
                  </>
                )}
                {selectedOrder.status === "confirmed" && (
                  <>
                    <Button variant="outline" className="border-destructive text-destructive hover:bg-destructive/10">Hủy đơn</Button>
                    <Button className="bg-indigo-600 hover:bg-indigo-700">Bắt đầu xử lý</Button>
                  </>
                )}
                {selectedOrder.status === "processing" && (
                  <Button className="bg-purple-600 hover:bg-purple-700">Giao vận chuyển</Button>
                )}
              </SheetFooter>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  )
}
