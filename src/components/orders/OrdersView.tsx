import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { Banknote, ClipboardCheck, PackageCheck, Plus, Search, Truck } from "lucide-react"

import { SortableTableHead, type SortDir } from "@/components/common/SortableTableHead"
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { DatePicker } from "@/components/common/DatePicker"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { DetailPaneSkeleton, TableRowsSkeleton } from "@/components/ui/skeleton-patterns"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import { getApiErrorMessage } from "@/lib/apiError"
import { formatDateTime, formatVND } from "@/lib/format"
import { STATUS_TONE_CLASS } from "@/lib/statusStyles"
import { staffOrderService } from "@/services/staffOrderService"
import { staffShipmentService } from "@/services/staffShipmentService"
import { ApiOrderStatus } from "@/types"
import type { ApiOrder, ApiOrderPaymentMethod, ApiOrderSummary, ApiShipment } from "@/types"
import { CreateOrderDialog } from "@/components/orders/CreateOrderDialog"

const PAGE_SIZE = 20
const CANCEL_REASON_MAX = 500

function getCurrentMonthRange() {
  const today = new Date()
  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, "0")
  const day = String(today.getDate()).padStart(2, "0")
  return { from: `${year}-${month}-01`, to: `${year}-${month}-${day}` }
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

const ORDER_STATUS_BADGE_CLASS: Record<ApiOrderStatus, string> = {
  AWAITING_PAYMENT: STATUS_TONE_CLASS.neutral,
  PENDING: STATUS_TONE_CLASS.warning,
  CONFIRMED: STATUS_TONE_CLASS.info,
  READY_TO_SHIP: STATUS_TONE_CLASS.progress,
  SHIPPING: STATUS_TONE_CLASS.active,
  DELIVERED: STATUS_TONE_CLASS.success,
  CANCELLED: STATUS_TONE_CLASS.danger,
}

const PAYMENT_METHOD_LABEL: Record<ApiOrderPaymentMethod, string> = {
  COD: "COD",
  PAYOS: "Chuyển khoản",
}

const PAYMENT_METHOD_BADGE_CLASS: Record<ApiOrderPaymentMethod, string> = {
  COD: STATUS_TONE_CLASS.neutral,
  PAYOS: STATUS_TONE_CLASS.info,
}

const ORDER_BADGE_SHAPE_CLASS = "h-7 rounded-sm px-2.5 text-sm font-semibold"

/** The only forward transition `PATCH /status` accepts from each status (CANCELLED goes through `/cancel`). */
const NEXT_ORDER_STATUS: Partial<Record<ApiOrderStatus, { next: ApiOrderStatus; label: string }>> = {
  PENDING: { next: ApiOrderStatus.Confirmed, label: "Xác nhận đơn" },
  CONFIRMED: { next: ApiOrderStatus.ReadyToShip, label: "Sẵn sàng giao" },
  READY_TO_SHIP: { next: ApiOrderStatus.Shipping, label: "Giao vận chuyển" },
  SHIPPING: { next: ApiOrderStatus.Delivered, label: "Đã giao thành công" },
}

/** Statuses the order can still be cancelled from (mirrors `OrderStatus.STAFF_CANCELLABLE` on the backend). */
const CANCELLABLE_STATUSES: ApiOrderStatus[] = [
  ApiOrderStatus.AwaitingPayment,
  ApiOrderStatus.Pending,
  ApiOrderStatus.Confirmed,
  ApiOrderStatus.ReadyToShip,
]

type VisibleOrderStatus = Exclude<ApiOrderStatus, "AWAITING_PAYMENT">
type StatusTabValue = VisibleOrderStatus | "all"

const VISIBLE_ORDER_STATUSES: VisibleOrderStatus[] = [
  ApiOrderStatus.Pending,
  ApiOrderStatus.Confirmed,
  ApiOrderStatus.ReadyToShip,
  ApiOrderStatus.Shipping,
  ApiOrderStatus.Delivered,
  ApiOrderStatus.Cancelled,
]

const STATUS_TABS: { value: StatusTabValue; label: string }[] = [
  { value: "all", label: "Tất cả" },
  ...VISIBLE_ORDER_STATUSES.map((value) => ({ value, label: ORDER_STATUS_LABEL[value] })),
]

const STATUS_TAB_COUNT_CLASS: Record<StatusTabValue, string> = {
  all: "bg-muted text-muted-foreground",
  PENDING: "bg-warning/10 text-warning",
  CONFIRMED: "bg-primary/10 text-primary",
  READY_TO_SHIP: "bg-secondary/20 text-secondary-foreground",
  SHIPPING: "bg-accent/15 text-accent",
  DELIVERED: "bg-success/10 text-success",
  CANCELLED: "bg-destructive/10 text-destructive",
}

const STATUS_TAB_DOT_CLASS: Record<StatusTabValue, string> = {
  all: "bg-muted-foreground",
  PENDING: "bg-warning",
  CONFIRMED: "bg-primary",
  READY_TO_SHIP: "bg-secondary-foreground",
  SHIPPING: "bg-accent",
  DELIVERED: "bg-success",
  CANCELLED: "bg-destructive",
}

type SortField = "total" | "createdAt"

const SORT_ACCESSOR: Record<SortField, (o: ApiOrderSummary) => number> = {
  total: (o) => o.total,
  createdAt: (o) => new Date(o.createdAt).getTime(),
}

const SHIPMENT_STATUS_LABEL: Record<string, string> = {
  PENDING: "Chờ lấy hàng",
  PICKING: "Đang lấy hàng",
  IN_TRANSIT: "Đang vận chuyển",
  DELIVERED: "Đã giao",
  FAILED: "Giao thất bại",
  RETURNED: "Hoàn hàng",
  CANCELLED: "Đã hủy",
}

/** Order list + detail/cancel/advance-status flows, backed by `/api/v1/staff/orders`. Shared by the Manager and Staff order pages. */
export function OrdersView() {
  const currentMonthRange = useMemo(getCurrentMonthRange, [])
  const {
    data: currentMonthRevenue,
    isLoading: isCurrentMonthRevenueLoading,
    error: currentMonthRevenueError,
    refetch: refetchCurrentMonthRevenue,
  } = useQuery({
    queryKey: ["orders-current-month-revenue", currentMonthRange.from, currentMonthRange.to],
    queryFn: () =>
      staffOrderService.revenueReport({
        type: "DAY",
        from: currentMonthRange.from,
        to: currentMonthRange.to,
      }),
  })
  const [statusTab, setStatusTab] = useState<StatusTabValue>("all")
  const [paymentFilter, setPaymentFilter] = useState<ApiOrderPaymentMethod | "all">("all")
  const [page, setPage] = useState(0)
  const [orders, setOrders] = useState<ApiOrderSummary[]>([])
  const [totalElements, setTotalElements] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [statusCounts, setStatusCounts] = useState<Partial<Record<StatusTabValue, number>>>({})
  const [isStatusCountsLoading, setIsStatusCountsLoading] = useState(true)
  const [statusCountError, setStatusCountError] = useState<string | null>(null)
  const statusCountRequestId = useRef(0)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Search / date range only narrow the page that was already fetched — the backend list
  // endpoint filters by status + payment method only.
  const [search, setSearch] = useState("")
  const [fromDate, setFromDateRaw] = useState("")
  const [toDate, setToDateRaw] = useState("")

  const today = new Date()

  // Keep the range valid: moving "from" past the current "to" (or vice versa) clears the
  // other side instead of leaving a silently-invalid from > to combination.
  function setFromDate(next: string) {
    setFromDateRaw(next)
    if (next && toDate && next > toDate) setToDateRaw("")
  }
  function setToDate(next: string) {
    setToDateRaw(next)
    if (next && fromDate && next < fromDate) setFromDateRaw("")
  }

  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [order, setOrder] = useState<ApiOrder | null>(null)
  const [shipment, setShipment] = useState<ApiShipment | null>(null)
  const [shipmentMissing, setShipmentMissing] = useState(false)
  const [isDetailLoading, setIsDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState<string | null>(null)
  const [isActing, setIsActing] = useState(false)

  const [cancelOpen, setCancelOpen] = useState(false)
  const [cancelReason, setCancelReason] = useState("")
  const [createOpen, setCreateOpen] = useState(false)

  const [sortField, setSortField] = useState<SortField | null>(null)
  const [sortDir, setSortDir] = useState<SortDir>("asc")

  function handleSort(field: SortField) {
    if (sortField !== field) {
      setSortField(field)
      setSortDir("asc")
    } else {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"))
    }
  }

  const loadOrders = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const result = await staffOrderService.list({
        status: statusTab === "all" ? undefined : statusTab,
        paymentMethod: paymentFilter === "all" ? undefined : paymentFilter,
        page,
        size: PAGE_SIZE,
      })
      setOrders(
        statusTab === "all"
          ? result.content.filter((order) => order.status !== ApiOrderStatus.AwaitingPayment)
          : result.content,
      )
      setTotalElements(result.totalElements)
      setTotalPages(result.totalPages)
    } catch (e) {
      setError(getApiErrorMessage(e, "Không tải được danh sách đơn hàng. Vui lòng thử lại."))
    } finally {
      setIsLoading(false)
    }
  }, [statusTab, paymentFilter, page])

  const loadStatusCounts = useCallback(async () => {
    const requestId = ++statusCountRequestId.current
    setIsStatusCountsLoading(true)
    setStatusCountError(null)
    try {
      const counts: Partial<Record<StatusTabValue, number>> = {}
      await Promise.all(
        VISIBLE_ORDER_STATUSES.map(async (status) => {
          const result = await staffOrderService.list({
            status,
            paymentMethod: paymentFilter === "all" ? undefined : paymentFilter,
            page: 0,
            size: 1,
          })
          counts[status] = result.totalElements
        }),
      )
      counts.all = VISIBLE_ORDER_STATUSES.reduce(
        (total, status) => total + (counts[status] ?? 0),
        0,
      )
      if (requestId === statusCountRequestId.current) setStatusCounts(counts)
    } catch (e) {
      if (requestId === statusCountRequestId.current) {
        setStatusCountError(getApiErrorMessage(e, "Không tải được số lượng đơn hàng theo trạng thái."))
      }
    } finally {
      if (requestId === statusCountRequestId.current) setIsStatusCountsLoading(false)
    }
  }, [paymentFilter])

  useEffect(() => {
    loadOrders()
  }, [loadOrders])

  useEffect(() => {
    void loadStatusCounts()
  }, [loadStatusCounts])

  const loadDetail = useCallback(async (id: string) => {
    setIsDetailLoading(true)
    setDetailError(null)
    setShipment(null)
    setShipmentMissing(false)
    try {
      setOrder(await staffOrderService.get(id))
    } catch (e) {
      setDetailError(getApiErrorMessage(e, "Không tải được chi tiết đơn hàng."))
      setIsDetailLoading(false)
      return
    }
    try {
      setShipment(await staffShipmentService.get(id))
    } catch {
      // An order that hasn't been handed to a carrier yet simply has no shipment record.
      setShipmentMissing(true)
    }
    setIsDetailLoading(false)
  }, [])

  useEffect(() => {
    if (selectedId) {
      loadDetail(selectedId)
    } else {
      setOrder(null)
    }
  }, [selectedId, loadDetail])

  const term = search.trim().toLowerCase()
  const visibleOrders = orders.filter((o) => {
    const matchesTerm = !term || o.code.toLowerCase().includes(term) || o.receiverName.toLowerCase().includes(term)
    const day = o.createdAt.slice(0, 10)
    return matchesTerm && (!fromDate || day >= fromDate) && (!toDate || day <= toDate)
  })

  const sortedOrders = useMemo(() => {
    if (!sortField) return visibleOrders
    const accessor = SORT_ACCESSOR[sortField]
    const sorted = [...visibleOrders].sort((a, b) => accessor(a) - accessor(b))
    return sortDir === "asc" ? sorted : sorted.reverse()
  }, [visibleOrders, sortField, sortDir])

  async function handleAdvance() {
    if (!order) return
    const step = NEXT_ORDER_STATUS[order.status]
    if (!step) return
    setIsActing(true)
    setDetailError(null)
    try {
      await staffOrderService.updateStatus(order.id, { status: step.next })
      await Promise.all([loadDetail(order.id), loadOrders(), loadStatusCounts()])
    } catch (e) {
      setDetailError(
        getApiErrorMessage(e, "Không cập nhật được trạng thái đơn hàng.", {
          400: "Không thể chuyển sang trạng thái này từ trạng thái hiện tại của đơn.",
        }),
      )
    } finally {
      setIsActing(false)
    }
  }

  async function handleCancel() {
    if (!order) return
    setIsActing(true)
    setDetailError(null)
    try {
      const reason = cancelReason.trim()
      await staffOrderService.cancel(order.id, reason ? { reason } : undefined)
      setCancelOpen(false)
      setCancelReason("")
      await Promise.all([loadDetail(order.id), loadOrders(), loadStatusCounts()])
    } catch (e) {
      setDetailError(
        getApiErrorMessage(e, "Không hủy được đơn hàng.", {
          400: "Đơn hàng ở trạng thái hiện tại không thể hủy.",
        }),
      )
      setCancelOpen(false)
    } finally {
      setIsActing(false)
    }
  }

  const nextStep = order ? NEXT_ORDER_STATUS[order.status] : undefined
  const canCancel = order ? CANCELLABLE_STATUSES.includes(order.status) : false
  const ordersNeedingProcessing =
    (statusCounts[ApiOrderStatus.Pending] ?? 0) +
    (statusCounts[ApiOrderStatus.Confirmed] ?? 0) +
    (statusCounts[ApiOrderStatus.ReadyToShip] ?? 0)
  const displayStatusCount = (count: number) =>
    isStatusCountsLoading ? "..." : statusCountError ? "—" : count.toLocaleString("vi-VN")

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Quản lý đơn hàng</h1>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="border-primary/20 bg-primary/5">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Doanh thu tháng này</CardTitle>
            <span className="flex size-10 items-center justify-center rounded-lg bg-primary/10">
              <Banknote aria-hidden="true" className="size-5 text-primary" />
            </span>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold tabular-nums text-primary">
              {isCurrentMonthRevenueLoading
                ? "..."
                : currentMonthRevenue
                  ? formatVND(currentMonthRevenue.totalRevenue)
                  : "—"}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">Tính từ đầu tháng đến hôm nay</p>
          </CardContent>
        </Card>

        <Card className="border-success/20 bg-success/5">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Đơn đã giao tháng này</CardTitle>
            <span className="flex size-10 items-center justify-center rounded-lg bg-success/10">
              <PackageCheck aria-hidden="true" className="size-5 text-success" />
            </span>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold tabular-nums text-success">
              {isCurrentMonthRevenueLoading
                ? "..."
                : currentMonthRevenue?.totalOrders.toLocaleString("vi-VN") ?? "—"}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">Đơn hoàn tất giao hàng trong tháng</p>
          </CardContent>
        </Card>

        <Card className="border-warning/20 bg-warning/5">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Đơn cần xử lý</CardTitle>
            <span className="flex size-10 items-center justify-center rounded-lg bg-warning/10">
              <ClipboardCheck aria-hidden="true" className="size-5 text-warning" />
            </span>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold tabular-nums text-warning">
              {displayStatusCount(ordersNeedingProcessing)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">Chờ xác nhận, đã xác nhận hoặc chờ giao</p>
          </CardContent>
        </Card>

        <Card className="border-accent/20 bg-accent/5">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Đang vận chuyển</CardTitle>
            <span className="flex size-10 items-center justify-center rounded-lg bg-accent/10">
              <Truck aria-hidden="true" className="size-5 text-accent" />
            </span>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold tabular-nums text-accent">
              {displayStatusCount(statusCounts[ApiOrderStatus.Shipping] ?? 0)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">Đơn đang trên đường giao đến khách</p>
          </CardContent>
        </Card>
      </div>

      {currentMonthRevenueError && (
        <div role="alert" className="flex flex-wrap items-center gap-3 text-sm text-destructive">
          <p>{getApiErrorMessage(currentMonthRevenueError, "Không tải được doanh thu tháng này.")}</p>
          <Button variant="outline" size="sm" onClick={() => void refetchCurrentMonthRevenue()}>
            Thử tải lại doanh thu
          </Button>
        </div>
      )}

      {error && <p className="text-sm text-destructive">{error}</p>}

      <Tabs
        className="w-full"
        value={statusTab}
        onValueChange={(value) => {
          setStatusTab(value as StatusTabValue)
          setPage(0)
        }}
      >
        <div className="-mx-1 overflow-x-auto px-1 pb-1">
          <TabsList className="h-auto w-max min-w-full flex-wrap justify-start gap-2 rounded-none bg-transparent p-0">
            {STATUS_TABS.map((tab) => (
              <TabsTrigger
                key={tab.value}
                value={tab.value}
                className={`h-10 flex-none gap-2 rounded-none border px-3 text-base font-medium ${
                  statusTab === tab.value
                    ? "border-primary/40 bg-primary/10 text-primary hover:bg-primary/15 data-[state=active]:bg-primary/10"
                    : "border-transparent bg-muted text-muted-foreground hover:bg-muted/80"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`size-2 shrink-0 rounded-full ${statusTab === tab.value ? "bg-primary" : STATUS_TAB_DOT_CLASS[tab.value]}`}
                />
                {tab.label}
                <span
                  className={`inline-flex min-w-6 justify-center rounded-full px-1.5 py-0.5 text-xs font-semibold tabular-nums ${
                    statusTab === tab.value
                      ? "border border-primary bg-primary text-primary-foreground"
                      : STATUS_TAB_COUNT_CLASS[tab.value]
                  }`}
                >
                  {isStatusCountsLoading ? "..." : statusCounts[tab.value]?.toLocaleString("vi-VN") ?? "—"}
                </span>
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
      </Tabs>
      {statusCountError && (
        <div role="alert" className="flex flex-wrap items-center gap-3 text-sm text-destructive">
          <p>{statusCountError}</p>
          <Button variant="outline" size="sm" onClick={() => void loadStatusCounts()}>Tải lại số lượng</Button>
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1 min-w-48">
            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Tìm theo mã đơn hoặc tên người nhận (trong trang hiện tại)..."
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select
            value={paymentFilter}
            onValueChange={(value) => {
              setPaymentFilter(value as ApiOrderPaymentMethod | "all")
              setPage(0)
            }}
          >
            <SelectTrigger className="w-full sm:w-44">
              <SelectValue placeholder="PTTT" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tất cả PTTT</SelectItem>
              <SelectItem value="COD">COD</SelectItem>
              <SelectItem value="PAYOS">Chuyển khoản</SelectItem>
            </SelectContent>
          </Select>
          <DatePicker
            value={fromDate}
            onChange={setFromDate}
            placeholder="Từ ngày"
            className="sm:w-40"
            maxDate={toDate ? new Date(toDate) : today}
          />
          <DatePicker
            value={toDate}
            onChange={setToDate}
            placeholder="Đến ngày"
            className="sm:w-40"
            minDate={fromDate ? new Date(fromDate) : undefined}
            maxDate={today}
          />
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="size-4" />
          Tạo đơn hộ khách
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <TableRowsSkeleton columns={["text", "text", "text", "badge", "badge", "text", "actions"]} />
          ) : sortedOrders.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-16 text-center">
              <p className="text-sm text-muted-foreground">Không tìm thấy đơn hàng nào phù hợp</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mã đơn</TableHead>
                  <TableHead>Người nhận</TableHead>
                  <SortableTableHead label="Tổng tiền" field="total" sortField={sortField} sortDir={sortDir} onSort={handleSort} />
                  <TableHead>PTTT</TableHead>
                  <TableHead>Trạng thái</TableHead>
                  <SortableTableHead label="Ngày đặt" field="createdAt" sortField={sortField} sortDir={sortDir} onSort={handleSort} />
                  <TableHead className="text-right"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedOrders.map((o) => (
                  <TableRow key={o.id}>
                    <TableCell className="font-medium">{o.code}</TableCell>
                    <TableCell>{o.receiverName}</TableCell>
                    <TableCell>{formatVND(o.total)}</TableCell>
                    <TableCell>
                      <Badge className={`${PAYMENT_METHOD_BADGE_CLASS[o.paymentMethod]} ${ORDER_BADGE_SHAPE_CLASS}`}>
                        {PAYMENT_METHOD_LABEL[o.paymentMethod]}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge className={`${ORDER_STATUS_BADGE_CLASS[o.status]} ${ORDER_BADGE_SHAPE_CLASS}`}>
                        {ORDER_STATUS_LABEL[o.status]}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{formatDateTime(o.createdAt)}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" onClick={() => setSelectedId(o.id)}>
                        Xem
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-3 text-sm">
          <span className="text-muted-foreground">
            Trang {page + 1} / {totalPages}
          </span>
          <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
            Trước
          </Button>
          <Button variant="outline" size="sm" disabled={page + 1 >= totalPages} onClick={() => setPage((p) => p + 1)}>
            Sau
          </Button>
        </div>
      )}

      <Sheet open={!!selectedId} onOpenChange={(open) => !open && setSelectedId(null)}>
        <SheetContent className="w-full gap-0 sm:max-w-[520px]">
          <SheetHeader>
            <SheetTitle>{order ? `Đơn #${order.code}` : "Chi tiết đơn hàng"}</SheetTitle>
            <SheetDescription>{order ? formatDateTime(order.createdAt) : ""}</SheetDescription>
          </SheetHeader>
          <div className="flex flex-col gap-4 overflow-y-auto px-4 pb-4">
            {detailError && <p className="text-sm text-destructive">{detailError}</p>}
            {isDetailLoading && !order && <DetailPaneSkeleton />}
            {order && (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge className={`${ORDER_STATUS_BADGE_CLASS[order.status]} ${ORDER_BADGE_SHAPE_CLASS}`}>
                    {ORDER_STATUS_LABEL[order.status]}
                  </Badge>
                  <Badge className={`${PAYMENT_METHOD_BADGE_CLASS[order.paymentMethod]} ${ORDER_BADGE_SHAPE_CLASS}`}>
                    {PAYMENT_METHOD_LABEL[order.paymentMethod]}
                  </Badge>
                </div>

                <div className="rounded-lg border p-3 text-sm">
                  <p className="font-medium">{order.receiverName}</p>
                  <p className="text-muted-foreground">{order.receiverPhone}</p>
                  <p className="text-muted-foreground">{order.fullAddress}</p>
                </div>

                <Separator />
                <div className="flex flex-col gap-3">
                  {order.items.map((item) => (
                    <div key={item.id} className="flex items-center gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{item.productName}</p>
                        <p className="text-xs text-muted-foreground">
                          {item.sku} · {item.quantity} {item.unitName} × {formatVND(item.unitPrice)}
                        </p>
                      </div>
                      <p className="text-sm font-medium">{formatVND(item.lineTotal)}</p>
                    </div>
                  ))}
                </div>

                <div className="flex flex-col gap-1 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Tạm tính</span>
                    <span>{formatVND(order.productsPrice)}</span>
                  </div>
                  {order.discountAmount > 0 && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Giảm giá ({order.discountPercent}%)</span>
                      <span>-{formatVND(order.discountAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Phí vận chuyển</span>
                    <span>{formatVND(order.shippingFee)}</span>
                  </div>
                  <div className="flex justify-between text-base font-bold">
                    <span>Tổng</span>
                    <span>{formatVND(order.total)}</span>
                  </div>
                </div>

                <Separator />
                <div className="flex flex-col gap-1 text-sm">
                  <p className="font-medium">Vận chuyển</p>
                  {shipment ? (
                    <>
                      <p className="text-muted-foreground">
                        {shipment.carrier} · {shipment.provider}
                      </p>
                      <p className="text-muted-foreground">
                        Mã vận đơn: <span className="text-foreground">{shipment.trackingCode}</span>
                      </p>
                      <p className="text-muted-foreground">
                        Trạng thái: {SHIPMENT_STATUS_LABEL[shipment.status] ?? shipment.status} · {shipment.weightGram}g
                      </p>
                      <p className="text-muted-foreground">
                        Phí ship {formatVND(shipment.shippingFee)}
                        {shipment.codAmount > 0 ? ` · Thu hộ ${formatVND(shipment.codAmount)}` : ""}
                      </p>
                      {shipment.shippedAt && <p className="text-muted-foreground">Lấy hàng: {formatDateTime(shipment.shippedAt)}</p>}
                      {shipment.deliveredAt && <p className="text-muted-foreground">Giao xong: {formatDateTime(shipment.deliveredAt)}</p>}
                    </>
                  ) : (
                    <p className="text-muted-foreground">
                      {shipmentMissing
                        ? order.carrierName
                          ? `${order.carrierName}${order.shippingService ? ` · ${order.shippingService}` : ""} — chưa có vận đơn`
                          : "Chưa có thông tin vận chuyển"
                        : "Đang tải..."}
                    </p>
                  )}
                </div>

                {order.note && <p className="text-sm text-muted-foreground italic">Ghi chú: {order.note}</p>}
                {order.cancelReason && <p className="text-sm text-destructive">Lý do hủy: {order.cancelReason}</p>}
              </>
            )}
          </div>
          {order && (nextStep || canCancel) && (
            <SheetFooter className="flex-row justify-end gap-2">
              {canCancel && (
                <Button
                  variant="outline"
                  className="border-destructive text-destructive hover:bg-destructive/10"
                  disabled={isActing}
                  onClick={() => setCancelOpen(true)}
                >
                  Hủy đơn
                </Button>
              )}
              {nextStep && (
                <Button disabled={isActing} onClick={handleAdvance}>
                  {nextStep.label}
                </Button>
              )}
            </SheetFooter>
          )}
        </SheetContent>
      </Sheet>

      <AlertDialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hủy đơn {order?.code}?</AlertDialogTitle>
            <AlertDialogDescription>Thao tác này không thể hoàn tác. Lý do hủy là tùy chọn.</AlertDialogDescription>
          </AlertDialogHeader>
          <Textarea
            placeholder="Lý do hủy (tối đa 500 ký tự)"
            maxLength={CANCEL_REASON_MAX}
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
          />
          <p className="text-right text-xs text-muted-foreground">
            {cancelReason.length}/{CANCEL_REASON_MAX}
          </p>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isActing}>Đóng</AlertDialogCancel>
            <Button variant="destructive" disabled={isActing} onClick={handleCancel}>
              Xác nhận hủy
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <CreateOrderDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreated={(created) => {
          setPage(0)
          setStatusTab("all")
          loadOrders()
          loadStatusCounts()
          setSelectedId(created.id)
        }}
      />
    </div>
  )
}
