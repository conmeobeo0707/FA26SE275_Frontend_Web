import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Search } from "lucide-react"

import { Banner } from "@/components/common/Banner"
import { SortableTableHead, type SortDir } from "@/components/common/SortableTableHead"
import { ConfirmationDialog } from "@/components/common/ConfirmationDialog"
import { DatePicker } from "@/components/common/DatePicker"
import { PageHeader } from "@/components/common/PageHeader"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { DataPagination } from "@/components/common/DataPagination"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { DetailPaneSkeleton, LinesSkeleton, TableRowsSkeleton } from "@/components/ui/skeleton-patterns"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { getApiErrorCode, getApiErrorMessage } from "@/lib/apiError"
import { formatDateTime, formatVND } from "@/lib/format"
import { STATUS_TONE_CLASS } from "@/lib/statusStyles"
import { ORDER_STATUS_LABEL, ORDER_STATUS_TONE } from "@/lib/orderStatus"
import { staffOrderService } from "@/services/staffOrderService"
import { staffShipmentService } from "@/services/staffShipmentService"
import { ApiOrderStatus, ApiOrderType } from "@/types"
import type { ApiOrder, ApiOrderHistory, ApiOrderPaymentMethod, ApiOrderSummary, ApiShipment, ApiShipmentStatus } from "@/types"
import { useUrlOptionalState, useUrlPage, useUrlState } from "@/hooks/useUrlState"
import { OrderHistoryTimeline } from "@/components/orders/OrderHistoryTimeline"
import { LIST_PAGE_SIZE } from "@/lib/pagination"
import { useResetPage } from "@/hooks/useResetPage"
import { fetchAllPages } from "@/services/pageParams"
import { OrderSummaryCards } from "./OrderSummaryCards"

const CANCEL_REASON_MAX = 500

const PAYMENT_METHOD_LABEL: Record<ApiOrderPaymentMethod, string> = {
  COD: "COD",
  PAYOS: "Chuyển khoản",
}

const PAYMENT_METHOD_BADGE_CLASS: Record<ApiOrderPaymentMethod, string> = {
  COD: STATUS_TONE_CLASS.neutral,
  PAYOS: STATUS_TONE_CLASS.info,
}

/**
 * Forward transitions staff/manager can trigger via `PATCH /status` (CANCELLED goes through `/cancel`).
 * The flow ends at handing the order to the carrier: SHIPPING → DELIVERED / RETURNED is the carrier's job, so
 * there is deliberately no SHIPPING entry and no "delivered" or "returned" button.
 */
const NEXT_ORDER_STATUS: Partial<Record<ApiOrderStatus, { next: ApiOrderStatus; label: string }>> = {
  PENDING: { next: ApiOrderStatus.Confirmed, label: "Xác nhận đơn" },
  CONFIRMED: { next: ApiOrderStatus.ReadyToShip, label: "Sẵn sàng giao" },
  READY_TO_SHIP: { next: ApiOrderStatus.Shipping, label: "Giao vận chuyển" },
}

/** Statuses the order can still be cancelled from (mirrors `OrderStatus.STAFF_CANCELLABLE` on the backend). */
const CANCELLABLE_STATUSES: ApiOrderStatus[] = [
  ApiOrderStatus.AwaitingPayment,
  ApiOrderStatus.Pending,
  ApiOrderStatus.Confirmed,
  ApiOrderStatus.ReadyToShip,
]

const STATUS_TABS: { value: ApiOrderStatus | "all"; label: string }[] = [
  { value: "all", label: "Tất cả" },
  { value: "PENDING", label: ORDER_STATUS_LABEL.PENDING },
  { value: "CONFIRMED", label: ORDER_STATUS_LABEL.CONFIRMED },
  { value: "READY_TO_SHIP", label: ORDER_STATUS_LABEL.READY_TO_SHIP },
  { value: "SHIPPING", label: ORDER_STATUS_LABEL.SHIPPING },
  { value: "DELIVERED", label: ORDER_STATUS_LABEL.DELIVERED },
  { value: "RETURNED", label: ORDER_STATUS_LABEL.RETURNED },
  { value: "CANCELLED", label: ORDER_STATUS_LABEL.CANCELLED },
]

type SortField = "total" | "createdAt"

const STATUS_TAB_VALUES = STATUS_TABS.map((tab) => tab.value)
const PAYMENT_FILTER_VALUES: (ApiOrderPaymentMethod | "all")[] = ["all", ...(Object.keys(PAYMENT_METHOD_LABEL) as ApiOrderPaymentMethod[])]

const SORT_ACCESSOR: Record<SortField, (o: ApiOrderSummary) => number> = {
  total: (o) => o.total,
  createdAt: (o) => new Date(o.createdAt).getTime(),
}

const SHIPMENT_STATUS_LABEL: Record<ApiShipmentStatus, string> = {
  PENDING: "Chờ lấy hàng",
  PICKING: "Đang lấy hàng",
  IN_TRANSIT: "Đang vận chuyển",
  DELIVERED: "Đã giao",
  FAILED: "Giao thất bại",
  RETURNING: "Đang hoàn hàng",
  RETURNED: "Đã hoàn hàng",
  LOST: "Thất lạc",
  CANCELLED: "Đã hủy",
}

/**
 * A free order sent for items missing from an earlier one. The detail has a `type`, but list rows don't, so those go by
 * their 0đ COD total (any other order has at least a shipping fee).
 */
const isReplacementRow = (o: ApiOrderSummary) => o.total === 0 && o.paymentMethod === "COD"
const isReplacementOrder = (o: ApiOrder) => o.type === ApiOrderType.Replacement
/** Only the PayOS webhook moves an order out of AWAITING_PAYMENT, so any later status means the money was taken. */
const isPaidOnline = (o: ApiOrder) => o.paymentMethod === "PAYOS" && o.status !== "AWAITING_PAYMENT"

/** Order list + detail/cancel/advance-status flows, backed by `/api/v1/staff/orders`. Shared by the Manager and Staff order pages. */
export default function OrdersPage() {
  // Tab, payment filter, page, date range and the open order live in the URL so they survive
  // reload/Back and can be shared as a link.
  const [statusTab, setStatusTab] = useUrlState<ApiOrderStatus | "all">("status", "all", STATUS_TAB_VALUES)
  const [paymentFilter, setPaymentFilter] = useUrlState<ApiOrderPaymentMethod | "all">("payment", "all", PAYMENT_FILTER_VALUES)
  const [page, setPage] = useUrlPage()
  const [orders, setOrders] = useState<ApiOrderSummary[]>([])
  const [totalPages, setTotalPages] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  /** Bumped after a successful action so the KPI cards reload. */
  const [summaryKey, setSummaryKey] = useState(0)
  const [error, setError] = useState<string | null>(null)

  // BE-FALLBACK(#1): the list endpoint only filters by status + payment method. See `needsAll`.
  const [search, setSearch] = useState("")
  const [fromDate, setFromDateRaw] = useUrlState("from", "")
  const [toDate, setToDateRaw] = useUrlState("to", "")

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

  const [selectedId, setSelectedId] = useUrlOptionalState("order")
  const [order, setOrder] = useState<ApiOrder | null>(null)
  const [shipment, setShipment] = useState<ApiShipment | null>(null)
  const [shipmentMissing, setShipmentMissing] = useState(false)
  const [history, setHistory] = useState<ApiOrderHistory[] | null>(null)
  const [historyError, setHistoryError] = useState<string | null>(null)
  const [isDetailLoading, setIsDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState<string | null>(null)
  const [isActing, setIsActing] = useState(false)

  const [cancelOpen, setCancelOpen] = useState(false)
  const [cancelReason, setCancelReason] = useState("")

  const [sortField, setSortField] = useState<SortField | null>(null)
  const [sortDir, setSortDir] = useState<SortDir>("asc")

  // BE-FALLBACK(#1): search, date range and sort can't be done by the BE, so while any of them is
  // active every order is fetched and filtered/paged here. Otherwise the server pages as usual.
  const term = search.trim().toLowerCase()
  const needsAll = Boolean(term || fromDate || toDate || sortField)
  const serverPage = needsAll ? 0 : page
  /** Drops responses of superseded requests (a full fetch can outlive a later one). */
  const requestId = useRef(0)
  useResetPage([term, fromDate, toDate, sortField, sortDir].join("|"), setPage)

  function handleSort(field: SortField) {
    if (sortField !== field) {
      setSortField(field)
      setSortDir("asc")
    } else {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"))
    }
  }

  const loadOrders = useCallback(async () => {
    const id = ++requestId.current
    setIsLoading(true)
    setError(null)
    const filters = {
      status: statusTab === "all" ? undefined : statusTab,
      paymentMethod: paymentFilter === "all" ? undefined : paymentFilter,
    }
    try {
      if (needsAll) {
        const all = await fetchAllPages((params) => staffOrderService.list({ ...filters, ...params }))
        if (id !== requestId.current) return
        setOrders(all)
      } else {
        const result = await staffOrderService.list({ ...filters, page: serverPage, size: LIST_PAGE_SIZE })
        if (id !== requestId.current) return
        setOrders(result.content)
        setTotalPages(result.totalPages)
      }
    } catch (e) {
      if (id === requestId.current) setError(getApiErrorMessage(e, "Không tải được danh sách đơn hàng. Vui lòng thử lại."))
    } finally {
      if (id === requestId.current) setIsLoading(false)
    }
  }, [statusTab, paymentFilter, serverPage, needsAll])

  useEffect(() => {
    loadOrders()
  }, [loadOrders])

  const loadDetail = useCallback(async (id: string) => {
    setIsDetailLoading(true)
    setDetailError(null)
    setShipment(null)
    setShipmentMissing(false)
    setHistory(null)
    setHistoryError(null)
    try {
      setOrder(await staffOrderService.get(id))
    } catch (e) {
      setDetailError(getApiErrorMessage(e, "Không tải được chi tiết đơn hàng."))
      setIsDetailLoading(false)
      return
    }
    await Promise.all([
      staffShipmentService.get(id).then(setShipment, () => {
        // An order that hasn't been handed to a carrier yet simply has no shipment record.
        setShipmentMissing(true)
      }),
      // A failed history load only blanks the timeline block, never the whole detail pane.
      staffOrderService.history(id).then(setHistory, (e) => {
        setHistoryError(getApiErrorMessage(e, "Không tải được lịch sử đơn hàng."))
      }),
    ])
    setIsDetailLoading(false)
  }, [])

  useEffect(() => {
    if (selectedId) {
      loadDetail(selectedId)
    } else {
      setOrder(null)
    }
  }, [selectedId, loadDetail])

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

  const shownTotalPages = needsAll ? Math.ceil(sortedOrders.length / LIST_PAGE_SIZE) : totalPages
  const shownPage = needsAll ? Math.max(0, Math.min(page, shownTotalPages - 1)) : page
  const pageOrders = needsAll
    ? sortedOrders.slice(shownPage * LIST_PAGE_SIZE, (shownPage + 1) * LIST_PAGE_SIZE)
    : sortedOrders

  async function handleAdvance() {
    if (!order) return
    const step = NEXT_ORDER_STATUS[order.status]
    if (!step) return
    setIsActing(true)
    setDetailError(null)
    try {
      await staffOrderService.updateStatus(order.id, { status: step.next })
      setSummaryKey((k) => k + 1)
      await Promise.all([loadDetail(order.id), loadOrders()])
    } catch (e) {
      setDetailError(
        // Handing a replacement order to the carrier also records its shipping cost as an expense.
        getApiErrorCode(e) === "EXPENSE_CATEGORY_NOT_FOUND"
          ? "Chưa có danh mục phiếu chi loại “Vận chuyển” để ghi phí ship của đơn giao bù. Manager cần tạo danh mục này ở trang Phiếu chi trước."
          : getApiErrorMessage(e, "Không cập nhật được trạng thái đơn hàng.", {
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
      setSummaryKey((k) => k + 1)
      await Promise.all([loadDetail(order.id), loadOrders()])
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

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Quản lý đơn hàng" />

      <OrderSummaryCards refreshKey={summaryKey} />

      {error && <p className="text-sm text-destructive">{error}</p>}

      <Tabs
        value={statusTab}
        onValueChange={(value) => {
          setStatusTab(value as ApiOrderStatus | "all")
          setPage(0)
        }}
      >
        <TabsList className="h-auto flex-wrap">
          {STATUS_TABS.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value}>
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1 min-w-48">
            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              aria-label="Tìm đơn hàng"
              placeholder="Tìm theo mã đơn hoặc tên người nhận..."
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
            <SelectTrigger aria-label="Lọc theo phương thức thanh toán" className="w-full sm:w-44">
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
      </div>

      <Card>
        <CardContent className="p-0">
          {!isLoading && sortedOrders.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-16 text-center">
              <p className="text-sm text-muted-foreground">Không tìm thấy đơn hàng nào phù hợp</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mã đơn</TableHead>
                  <TableHead>Người nhận</TableHead>
                  <SortableTableHead label="Tổng tiền" field="total" sortField={sortField} sortDir={sortDir} onSort={handleSort} className="text-right" />
                  <TableHead>PTTT</TableHead>
                  <TableHead>Trạng thái</TableHead>
                  <SortableTableHead label="Ngày đặt" field="createdAt" sortField={sortField} sortDir={sortDir} onSort={handleSort} />
                  <TableHead className="text-right"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={7} className="p-0">
                      <TableRowsSkeleton columns={["text", "text", "text", "badge", "badge", "text", "actions"]} />
                    </TableCell>
                  </TableRow>
                ) : pageOrders.map((o) => (
                  <TableRow key={o.id}>
                    <TableCell className="font-medium">
                      <span className="flex items-center gap-2">
                        {o.code}
                        {isReplacementRow(o) && <Badge variant="outline">Đơn giao bù</Badge>}
                      </span>
                    </TableCell>
                    <TableCell>{o.receiverName}</TableCell>
                    <TableCell className="text-right">{formatVND(o.total)}</TableCell>
                    <TableCell>
                      <Badge className={PAYMENT_METHOD_BADGE_CLASS[o.paymentMethod]}>{PAYMENT_METHOD_LABEL[o.paymentMethod]}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge className={STATUS_TONE_CLASS[ORDER_STATUS_TONE[o.status]]}>{ORDER_STATUS_LABEL[o.status]}</Badge>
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

      <DataPagination
        page={shownPage + 1}
        totalPages={shownTotalPages}
        onPageChange={(p) => setPage(p - 1)}
      />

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
                  <Badge className={STATUS_TONE_CLASS[ORDER_STATUS_TONE[order.status]]}>{ORDER_STATUS_LABEL[order.status]}</Badge>
                  {isReplacementOrder(order) ? (
                    <Badge variant="outline">Đơn giao bù</Badge>
                  ) : (
                    <Badge className={PAYMENT_METHOD_BADGE_CLASS[order.paymentMethod]}>{PAYMENT_METHOD_LABEL[order.paymentMethod]}</Badge>
                  )}
                  {order.originalOrderId && (
                    <Button variant="link" size="sm" className="h-auto p-0" onClick={() => setSelectedId(order.originalOrderId)}>
                      Xem đơn gốc
                    </Button>
                  )}
                </div>

                <div className="rounded-lg border p-3 text-sm">
                  <p className="font-medium">{order.receiverName}</p>
                  <p className="text-muted-foreground">{order.receiverPhone}</p>
                  <p className="text-muted-foreground">{order.fullAddress}</p>
                </div>

                <Separator />
                <div className="flex flex-col gap-3">
                  {order.items.map((item) => {
                    const discounted = item.expiryDiscountQuantity ?? 0
                    const regular = item.quantity - discounted
                    return (
                      <div key={item.id} className="flex items-center gap-3">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">{item.productName}</p>
                          <p className="text-xs text-muted-foreground">
                            {item.sku}{regular > 0 && ` · ${regular} ${item.unitName} × ${formatVND(item.unitPrice)}`}
                          </p>
                          {item.wholesaleDiscountPercent != null && (
                            <p className="text-xs text-muted-foreground">
                              Bậc sỉ {item.wholesaleDiscountPercent}%
                              {regular > 0 && item.appliedDiscountPercent != null && ` · Áp dụng giảm ${item.appliedDiscountPercent}%`}
                            </p>
                          )}
                          {discounted > 0 && item.expiryDiscountUnitPrice != null && (
                            <p className="text-xs text-warning">
                              {discounted} {item.unitName} × {formatVND(item.expiryDiscountUnitPrice)} · Giảm giá cận hạn
                            </p>
                          )}
                        </div>
                        <p className="text-sm font-medium">{formatVND(item.lineTotal)}</p>
                      </div>
                    )
                  })}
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
                  {(order.voucherDiscountAmount ?? 0) > 0 && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">
                        Voucher{order.voucherCode && <span className="ml-1 font-mono text-foreground">{order.voucherCode}</span>}
                      </span>
                      <span>-{formatVND(order.voucherDiscountAmount ?? 0)}</span>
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
                  ) : shipmentMissing ? (
                    <p className="text-muted-foreground">
                      {order.carrierName
                        ? `${order.carrierName}${order.shippingService ? ` · ${order.shippingService}` : ""} — chưa có vận đơn`
                        : "Chưa có thông tin vận chuyển"}
                    </p>
                  ) : (
                    <LinesSkeleton lines={2} />
                  )}
                </div>

                {order.note && <p className="text-sm text-muted-foreground italic">Ghi chú: {order.note}</p>}
                {order.cancelReason && <p className="text-sm text-destructive">Lý do hủy: {order.cancelReason}</p>}

                <Separator />

                <OrderHistoryTimeline order={order} history={history} error={historyError} />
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

      <ConfirmationDialog
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        title={`Hủy đơn ${order?.code ?? ""}?`}
        description={
          order && isReplacementOrder(order)
            ? "Yêu cầu báo thiếu hàng của khách sẽ quay lại “Đang xử lý” để Manager tạo đơn khác. Lý do hủy là tùy chọn."
            : "Thao tác này không thể hoàn tác. Lý do hủy là tùy chọn."
        }
        confirmLabel="Xác nhận hủy"
        cancelLabel="Đóng"
        destructive
        isLoading={isActing}
        onConfirm={() => void handleCancel()}
      >
        {order && isPaidOnline(order) && (
          <Banner tone="warning">
            Khách đã chuyển khoản {formatVND(order.total)} và tiền không tự hoàn. Sau khi hủy, hãy báo khách mở đơn này trong ứng dụng và
            gửi yêu cầu hoàn tiền để Manager xử lý.
          </Banner>
        )}
        <div className="grid gap-2">
          <Label htmlFor="order-cancel-reason">Lý do hủy (không bắt buộc)</Label>
          <Textarea
            id="order-cancel-reason"
            placeholder="Tối đa 500 ký tự"
            maxLength={CANCEL_REASON_MAX}
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
          />
        </div>
        <p className="text-right text-xs text-muted-foreground">
          {cancelReason.length}/{CANCEL_REASON_MAX}
        </p>
      </ConfirmationDialog>
    </div>
  )
}
