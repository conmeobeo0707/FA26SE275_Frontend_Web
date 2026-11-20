import { useCallback, useEffect, useMemo, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { CircleX, ClipboardCheck, ClipboardList, PackageCheck } from "lucide-react"

import { SortableTableHead, type SortDir } from "@/components/common/SortableTableHead"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Separator } from "@/components/ui/separator"
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { DetailPaneSkeleton, TableRowsSkeleton } from "@/components/ui/skeleton-patterns"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { useAuth } from "@/hooks/useAuth"
import { getApiErrorMessage, getApiErrorStatus } from "@/lib/apiError"
import { formatDateTime } from "@/lib/format"
import { CreateOrderDialog } from "@/components/orders/CreateOrderDialog"
import { requestQuoteService } from "@/services/requestQuoteService"
import { ApiRequestQuoteStatus } from "@/types"
import type { ApiOrder, ApiRequestQuote, ApiRequestQuoteStatus as RequestQuoteStatus, ApiRequestQuoteSummary } from "@/types"
import { STATUS_TONE_CLASS } from "@/lib/statusStyles"

const PAGE_SIZE = 20
const TEXT_MAX = 500
const REQUEST_QUOTE_STATUSES: RequestQuoteStatus[] = [
  ApiRequestQuoteStatus.Pending,
  ApiRequestQuoteStatus.InProgress,
  ApiRequestQuoteStatus.Ordered,
  ApiRequestQuoteStatus.Rejected,
  ApiRequestQuoteStatus.Cancelled,
]

const STATUS_LABEL: Record<RequestQuoteStatus, string> = {
  PENDING: "Chờ nhận",
  IN_PROGRESS: "Đang xử lý",
  ORDERED: "Đã tạo đơn",
  REJECTED: "Đã từ chối",
  CANCELLED: "Khách đã hủy",
}
const STATUS_BADGE_CLASS: Record<RequestQuoteStatus, string> = {
  PENDING: STATUS_TONE_CLASS.warning,
  IN_PROGRESS: STATUS_TONE_CLASS.info,
  ORDERED: STATUS_TONE_CLASS.success,
  REJECTED: STATUS_TONE_CLASS.danger,
  CANCELLED: STATUS_TONE_CLASS.neutral,
}
const STATUS_BADGE_SHAPE_CLASS = "h-7 rounded-sm px-2.5 text-sm font-semibold"
type StatusTabValue = RequestQuoteStatus | "all"

const TABS: { value: StatusTabValue; label: string }[] = [
  { value: "all", label: "Tất cả" },
  { value: "PENDING", label: STATUS_LABEL.PENDING },
  { value: "IN_PROGRESS", label: STATUS_LABEL.IN_PROGRESS },
  { value: "ORDERED", label: STATUS_LABEL.ORDERED },
  { value: "REJECTED", label: STATUS_LABEL.REJECTED },
  { value: "CANCELLED", label: STATUS_LABEL.CANCELLED },
]

const STATUS_TAB_COUNT_CLASS: Record<StatusTabValue, string> = {
  all: "bg-muted text-muted-foreground",
  PENDING: "bg-warning/10 text-warning",
  IN_PROGRESS: "bg-primary/10 text-primary",
  ORDERED: "bg-success/10 text-success",
  REJECTED: "bg-destructive/10 text-destructive",
  CANCELLED: "bg-muted text-muted-foreground",
}

const STATUS_TAB_DOT_CLASS: Record<StatusTabValue, string> = {
  all: "bg-muted-foreground",
  PENDING: "bg-warning",
  IN_PROGRESS: "bg-primary",
  ORDERED: "bg-success",
  REJECTED: "bg-destructive",
  CANCELLED: "bg-muted-foreground",
}

type TextDialog = "reject" | null

type SortField = "itemCount" | "createdAt"

const SORT_ACCESSOR: Record<SortField, (r: ApiRequestQuoteSummary) => number> = {
  itemCount: (r) => r.itemCount,
  createdAt: (r) => new Date(r.createdAt).getTime(),
}

/**
 * Wholesale quote requests (`/api/v1/staff/request-quotes`). Shared by Manager and Staff.
 *
 * Permission model, as implemented by the backend (`RequestQuoteServiceImpl.assertHandler`):
 * - claim: anyone, but only while PENDING (409 if another staff member got there first).
 * - reject while PENDING: anyone (the rejecter becomes `handledBy`).
 * - ordered / reject while IN_PROGRESS: only the staff member who claimed it, or any MANAGER (403 otherwise).
 */
export default function RequestQuotesPage() {
  const { user } = useAuth()
  const isManager = user?.role === "MANAGER"
  const {
    data: statusCounts,
    isFetching: isStatusCountsFetching,
    error: statusCountsError,
    refetch: refetchStatusCounts,
  } = useQuery({
    queryKey: ["request-quote-status-counts", user?.id],
    queryFn: async () => {
      const counts: Record<RequestQuoteStatus, number> = {
        PENDING: 0,
        IN_PROGRESS: 0,
        ORDERED: 0,
        REJECTED: 0,
        CANCELLED: 0,
      }
      await Promise.all(
        REQUEST_QUOTE_STATUSES.map(async (status) => {
          const result = await requestQuoteService.list({ status, page: 0, size: 1 })
          counts[status] = result.totalElements
        }),
      )
      return counts
    },
  })

  const [statusTab, setStatusTab] = useState<StatusTabValue>("all")
  const [page, setPage] = useState(0)
  const [rows, setRows] = useState<ApiRequestQuoteSummary[]>([])
  const [totalPages, setTotalPages] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [quote, setQuote] = useState<ApiRequestQuote | null>(null)
  const [isDetailLoading, setIsDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState<string | null>(null)
  const [isActing, setIsActing] = useState(false)

  const [textDialog, setTextDialog] = useState<TextDialog>(null)
  const [text, setText] = useState("")
  const [textError, setTextError] = useState<string | null>(null)

  const [isCreateOrderOpen, setIsCreateOrderOpen] = useState(false)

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

  const loadList = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const result = await requestQuoteService.list({
        status: statusTab === "all" ? undefined : statusTab,
        page,
        size: PAGE_SIZE,
      })
      setRows(result.content)
      setTotalPages(result.totalPages)
    } catch (e) {
      setError(getApiErrorMessage(e, "Không tải được danh sách yêu cầu đặt sỉ."))
    } finally {
      setIsLoading(false)
    }
  }, [statusTab, page])

  useEffect(() => {
    loadList()
  }, [loadList])

  const loadDetail = useCallback(async (id: string) => {
    setIsDetailLoading(true)
    setDetailError(null)
    try {
      setQuote(await requestQuoteService.get(id))
    } catch (e) {
      setDetailError(getApiErrorMessage(e, "Không tải được chi tiết yêu cầu.", { 404: "Không tìm thấy yêu cầu này." }))
    } finally {
      setIsDetailLoading(false)
    }
  }, [])

  useEffect(() => {
    if (selectedId) loadDetail(selectedId)
    else setQuote(null)
  }, [selectedId, loadDetail])

  const sortedRows = useMemo(() => {
    if (!sortField) return rows
    const accessor = SORT_ACCESSOR[sortField]
    const sorted = [...rows].sort((a, b) => accessor(a) - accessor(b))
    return sortDir === "asc" ? sorted : sorted.reverse()
  }, [rows, sortField, sortDir])

  const isHandler = !!quote && !!user && quote.handledBy?.id === user.id
  /** Mirrors the backend rule so the button is disabled instead of producing a 403. */
  const canActOnInProgress = isManager || isHandler
  const totalQuoteCount = REQUEST_QUOTE_STATUSES.reduce(
    (total, status) => total + (statusCounts?.[status] ?? 0),
    0,
  )
  const quotesNeedingProcessing =
    (statusCounts?.PENDING ?? 0) + (statusCounts?.IN_PROGRESS ?? 0)
  const displayCount = (count: number) =>
    isStatusCountsFetching ? "..." : statusCountsError ? "—" : count.toLocaleString("vi-VN")

  async function handleClaim() {
    if (!quote) return
    setIsActing(true)
    setDetailError(null)
    try {
      setQuote(await requestQuoteService.claim(quote.id))
      await Promise.all([loadList(), refetchStatusCounts()])
    } catch (e) {
      if (getApiErrorStatus(e) === 409) {
        setDetailError("Yêu cầu này đã có người nhận xử lý. Danh sách đã được làm mới.")
        await Promise.all([loadDetail(quote.id), loadList(), refetchStatusCounts()])
      } else {
        setDetailError(getApiErrorMessage(e, "Không nhận được yêu cầu.", { 404: "Không tìm thấy yêu cầu này." }))
      }
    } finally {
      setIsActing(false)
    }
  }

  function openTextDialog(kind: Exclude<TextDialog, null>) {
    setText("")
    setTextError(null)
    setTextDialog(kind)
  }

  async function handleSubmitText() {
    if (!quote || !textDialog) return
    const value = text.trim()
    if (!value) {
      setTextError("Vui lòng nhập lý do từ chối.")
      return
    }
    if (value.length > TEXT_MAX) {
      setTextError(`Tối đa ${TEXT_MAX} ký tự.`)
      return
    }
    setIsActing(true)
    setTextError(null)
    try {
      const updated = await requestQuoteService.reject(quote.id, { reason: value })
      setQuote(updated)
      setTextDialog(null)
      await Promise.all([loadList(), refetchStatusCounts()])
    } catch (e) {
      setTextError(
        getApiErrorMessage(e, "Thao tác thất bại. Vui lòng thử lại.", {
          400: "Trạng thái hiện tại của yêu cầu không cho phép thao tác này.",
          403: "Chỉ người đã nhận xử lý hoặc Manager mới được thao tác trên yêu cầu đang xử lý.",
        }),
      )
    } finally {
      setIsActing(false)
    }
  }

  /** Called after `CreateOrderDialog` creates the real order; links it back to the quote. */
  async function handleOrderCreated(order: ApiOrder) {
    if (!quote) return
    setIsCreateOrderOpen(false)
    try {
      const updated = await requestQuoteService.markOrdered(quote.id, { resultNote: `Đơn ${order.code}` })
      setQuote(updated)
      await Promise.all([loadList(), refetchStatusCounts()])
    } catch (e) {
      setDetailError(getApiErrorMessage(e, "Đã tạo đơn nhưng không đánh dấu được yêu cầu là đã đặt hàng."))
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Yêu cầu đặt sỉ</h1>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="border-primary/20 bg-primary/5">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Tổng yêu cầu đặt</CardTitle>
            <span className="flex size-10 items-center justify-center rounded-lg bg-primary/10">
              <ClipboardList aria-hidden="true" className="size-5 text-primary" />
            </span>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold tabular-nums text-primary">
              {displayCount(totalQuoteCount)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">Tất cả yêu cầu đặt sỉ</p>
          </CardContent>
        </Card>

        <Card className="border-warning/20 bg-warning/5">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Yêu cầu cần xử lý</CardTitle>
            <span className="flex size-10 items-center justify-center rounded-lg bg-warning/10">
              <ClipboardCheck aria-hidden="true" className="size-5 text-warning" />
            </span>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold tabular-nums text-warning">
              {displayCount(quotesNeedingProcessing)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">Chờ nhận hoặc đang xử lý</p>
          </CardContent>
        </Card>

        <Card className="border-success/20 bg-success/5">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Yêu cầu đã tạo đơn</CardTitle>
            <span className="flex size-10 items-center justify-center rounded-lg bg-success/10">
              <PackageCheck aria-hidden="true" className="size-5 text-success" />
            </span>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold tabular-nums text-success">
              {displayCount(statusCounts?.ORDERED ?? 0)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">Đã chuyển thành đơn hàng</p>
          </CardContent>
        </Card>

        <Card className="border-border bg-muted/40">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Yêu cầu đã hủy</CardTitle>
            <span className="flex size-10 items-center justify-center rounded-lg bg-muted">
              <CircleX aria-hidden="true" className="size-5 text-muted-foreground" />
            </span>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold tabular-nums text-muted-foreground">
              {displayCount(statusCounts?.CANCELLED ?? 0)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">Khách hàng đã hủy yêu cầu</p>
          </CardContent>
        </Card>
      </div>

      {statusCountsError && (
        <div role="alert" className="flex flex-wrap items-center gap-3 text-sm text-destructive">
          <p>{getApiErrorMessage(statusCountsError, "Không tải được số lượng yêu cầu theo trạng thái.")}</p>
          <Button variant="outline" size="sm" onClick={() => void refetchStatusCounts()}>
            Tải lại số liệu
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
            {TABS.map((tab) => (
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
                  {isStatusCountsFetching
                    ? "..."
                    : statusCountsError
                      ? "—"
                      : tab.value === "all"
                        ? totalQuoteCount.toLocaleString("vi-VN")
                        : statusCounts?.[tab.value]?.toLocaleString("vi-VN") ?? "—"}
                </span>
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
      </Tabs>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <TableRowsSkeleton columns={["text", "text", "badge", "text", "text", "actions"]} />
          ) : sortedRows.length === 0 ? (
            <div className="py-16 text-center text-sm text-muted-foreground">Chưa có yêu cầu nào</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Liên hệ</TableHead>
                  <SortableTableHead label="Số sản phẩm" field="itemCount" sortField={sortField} sortDir={sortDir} onSort={handleSort} />
                  <TableHead>Trạng thái</TableHead>
                  <TableHead>Người xử lý</TableHead>
                  <SortableTableHead label="Ngày gửi" field="createdAt" sortField={sortField} sortDir={sortDir} onSort={handleSort} />
                  <TableHead className="text-right"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedRows.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell>
                      <p className="font-medium">{r.contactName ?? "—"}</p>
                      <p className="text-xs text-muted-foreground">{r.contactPhone}</p>
                    </TableCell>
                    <TableCell>{r.itemCount}</TableCell>
                    <TableCell>
                      <Badge className={`${STATUS_BADGE_CLASS[r.status]} ${STATUS_BADGE_SHAPE_CLASS}`}>
                        {STATUS_LABEL[r.status]}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {r.handledBy
                        ? r.handledBy === user?.id
                          ? "Bạn"
                          : r.handledByName ?? "Nhân viên khác"
                        : "—"}
                    </TableCell>
                    <TableCell className="text-muted-foreground">{formatDateTime(r.createdAt)}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" onClick={() => setSelectedId(r.id)}>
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
            <SheetTitle>Yêu cầu đặt sỉ</SheetTitle>
            <SheetDescription>{quote ? formatDateTime(quote.createdAt) : ""}</SheetDescription>
          </SheetHeader>
          <div className="flex flex-col gap-4 overflow-y-auto px-4 pb-4">
            {detailError && <p className="text-sm text-destructive">{detailError}</p>}
            {isDetailLoading && !quote && <DetailPaneSkeleton />}
            {quote && (
              <>
                <Badge className={`w-fit ${STATUS_BADGE_CLASS[quote.status]} ${STATUS_BADGE_SHAPE_CLASS}`}>
                  {STATUS_LABEL[quote.status]}
                </Badge>

                <div className="rounded-lg border p-3 text-sm">
                  <p className="font-medium">{quote.contactName ?? "Chưa có tên liên hệ"}</p>
                  <p className="text-muted-foreground">{quote.contactPhone}</p>
                  <p className="text-xs text-muted-foreground">Mã khách hàng: {quote.customerId}</p>
                </div>

                {quote.content && (
                  <div className="text-sm">
                    <p className="font-medium">Nội dung</p>
                    <p className="whitespace-pre-wrap text-muted-foreground">{quote.content}</p>
                  </div>
                )}

                <Separator />
                <div className="flex flex-col gap-3">
                  {quote.items.map((item) => (
                    <div key={item.productUnitId} className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{item.productName}</p>
                        <p className="text-xs text-muted-foreground">
                          {item.sku} · {item.unitName}
                        </p>
                      </div>
                      <p className="text-sm font-medium">× {item.quantity}</p>
                    </div>
                  ))}
                </div>

                {quote.handledAt && (
                  <p className="text-sm text-muted-foreground">
                    {quote.handledBy?.id === user?.id ? "Bạn" : quote.handledBy?.fullName ?? "Nhân viên khác"} nhận lúc {formatDateTime(quote.handledAt)}
                  </p>
                )}
                {quote.resultNote && <p className="text-sm text-muted-foreground italic">Ghi chú: {quote.resultNote}</p>}
                {quote.rejectReason && <p className="text-sm text-destructive">Lý do từ chối: {quote.rejectReason}</p>}
                {quote.status === "IN_PROGRESS" && !canActOnInProgress && (
                  <p className="text-sm text-warning">
                    Yêu cầu đang do nhân viên khác xử lý. Chỉ người đã nhận hoặc Manager mới được hoàn tất / từ chối.
                  </p>
                )}
              </>
            )}
          </div>
          {quote && (quote.status === "PENDING" || quote.status === "IN_PROGRESS") && (
            <SheetFooter className="flex-row justify-end gap-2">
              <Button
                variant="outline"
                className="border-destructive text-destructive hover:bg-destructive/10"
                disabled={isActing || (quote.status === "IN_PROGRESS" && !canActOnInProgress)}
                onClick={() => openTextDialog("reject")}
              >
                Từ chối
              </Button>
              {quote.status === "PENDING" && (
                <Button disabled={isActing} onClick={handleClaim}>
                  Nhận xử lý
                </Button>
              )}
              {quote.status === "IN_PROGRESS" && (
                <Button disabled={isActing || !canActOnInProgress} onClick={() => setIsCreateOrderOpen(true)}>
                  Đã tạo đơn
                </Button>
              )}
            </SheetFooter>
          )}
        </SheetContent>
      </Sheet>

      <Dialog open={textDialog !== null} onOpenChange={(open) => !open && setTextDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Từ chối yêu cầu</DialogTitle>
            <DialogDescription>Lý do từ chối là bắt buộc và sẽ được gửi tới khách hàng.</DialogDescription>
          </DialogHeader>
          {textError && <p className="text-sm text-destructive">{textError}</p>}
          <Textarea
            maxLength={TEXT_MAX}
            placeholder="Lý do từ chối (bắt buộc, tối đa 500 ký tự)"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <p className="text-right text-xs text-muted-foreground">
            {text.length}/{TEXT_MAX}
          </p>
          <DialogFooter>
            <Button variant="outline" disabled={isActing} onClick={() => setTextDialog(null)}>
              Đóng
            </Button>
            <Button variant="destructive" disabled={isActing} onClick={handleSubmitText}>
              Xác nhận
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {quote && (
        <CreateOrderDialog
          open={isCreateOrderOpen}
          onOpenChange={setIsCreateOrderOpen}
          onCreated={handleOrderCreated}
          initialQuote={{
            customerId: quote.customerId,
            contactName: quote.contactName,
            contactPhone: quote.contactPhone,
            items: quote.items,
          }}
        />
      )}
    </div>
  )
}
