import { useCallback, useEffect, useMemo, useState } from "react"
import { Link } from "react-router-dom"

import { SortableTableHead, type SortDir } from "@/components/common/SortableTableHead"
import { PageHeader } from "@/components/common/PageHeader"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { DataPagination } from "@/components/common/DataPagination"
import { Card, CardContent } from "@/components/ui/card"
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
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { useAuth } from "@/hooks/useAuth"
import { ROUTES } from "@/config/routes"
import { useUrlOptionalState, useUrlPage, useUrlState } from "@/hooks/useUrlState"
import { getApiErrorMessage, getApiErrorStatus } from "@/lib/apiError"
import { formatDateTime } from "@/lib/format"
import { CreateOrderDialog } from "@/components/orders/CreateOrderDialog"
import { requestQuoteService } from "@/services/requestQuoteService"
import type { ApiOrder, ApiRequestQuote, ApiRequestQuoteStatus, ApiRequestQuoteSummary } from "@/types"
import { STATUS_TONE_CLASS } from "@/lib/statusStyles"

import { RequestQuoteSummaryCards } from "./RequestQuoteSummaryCards"

const PAGE_SIZE = 20
const TEXT_MAX = 500

const STATUS_LABEL: Record<ApiRequestQuoteStatus, string> = {
  PENDING: "Chờ nhận",
  IN_PROGRESS: "Đang xử lý",
  ORDERED: "Đã tạo đơn",
  REJECTED: "Đã từ chối",
  CANCELLED: "Khách đã hủy",
}
const STATUS_BADGE_CLASS: Record<ApiRequestQuoteStatus, string> = {
  PENDING: STATUS_TONE_CLASS.warning,
  IN_PROGRESS: STATUS_TONE_CLASS.info,
  ORDERED: STATUS_TONE_CLASS.success,
  REJECTED: STATUS_TONE_CLASS.danger,
  CANCELLED: STATUS_TONE_CLASS.neutral,
}
const TABS: { value: ApiRequestQuoteStatus | "all"; label: string }[] = [
  { value: "all", label: "Tất cả" },
  { value: "PENDING", label: STATUS_LABEL.PENDING },
  { value: "IN_PROGRESS", label: STATUS_LABEL.IN_PROGRESS },
  { value: "ORDERED", label: STATUS_LABEL.ORDERED },
  { value: "REJECTED", label: STATUS_LABEL.REJECTED },
  { value: "CANCELLED", label: STATUS_LABEL.CANCELLED },
]

type TextDialog = "reject" | null

type SortField = "itemCount" | "createdAt"

const TAB_VALUES = TABS.map((tab) => tab.value)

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

  // Status tab, page and the open quote live in the URL (survive reload/Back, shareable).
  const [statusTab, setStatusTab] = useUrlState<ApiRequestQuoteStatus | "all">("status", "all", TAB_VALUES)
  const [page, setPage] = useUrlPage()
  const [rows, setRows] = useState<ApiRequestQuoteSummary[]>([])
  const [totalPages, setTotalPages] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [selectedId, setSelectedId] = useUrlOptionalState("quote")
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
  const ordersPath = user?.role === "MANAGER" ? ROUTES.MANAGER.orders : ROUTES.STAFF.orders
  /** Mirrors the backend rule so the button is disabled instead of producing a 403. */
  const canActOnInProgress = isManager || isHandler

  async function handleClaim() {
    if (!quote) return
    setIsActing(true)
    setDetailError(null)
    try {
      setQuote(await requestQuoteService.claim(quote.id))
      await loadList()
    } catch (e) {
      if (getApiErrorStatus(e) === 409) {
        setDetailError("Yêu cầu này đã có người nhận xử lý. Danh sách đã được làm mới.")
        await Promise.all([loadDetail(quote.id), loadList()])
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
      await loadList()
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

  /**
   * Called after `CreateOrderDialog` created the order with `requestQuoteId`: BE links it and moves the
   * quote to ORDERED itself. Fallback for a BE without that support (it silently ignores the field):
   * if the quote is still not ORDERED, mark it by hand as before. Remove once BE 2026-12-04 is live.
   */
  async function handleOrderCreated(order: ApiOrder) {
    if (!quote) return
    setIsCreateOrderOpen(false)
    try {
      let updated = await requestQuoteService.get(quote.id)
      if (updated.status !== "ORDERED") {
        updated = await requestQuoteService.markOrdered(quote.id, { resultNote: `Đơn ${order.code}` })
      }
      setQuote(updated)
      await loadList()
    } catch (e) {
      setDetailError(getApiErrorMessage(e, "Đã tạo đơn nhưng không đánh dấu được yêu cầu là đã đặt hàng."))
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Yêu cầu đặt sỉ" />

      <RequestQuoteSummaryCards />

      {error && <p className="text-sm text-destructive">{error}</p>}

      <Tabs
        value={statusTab}
        onValueChange={(value) => {
          setStatusTab(value as ApiRequestQuoteStatus | "all")
          setPage(0)
        }}
      >
        <TabsList className="h-auto flex-wrap">
          {TABS.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value}>
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>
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
                  <SortableTableHead label="Số dòng hàng" field="itemCount" sortField={sortField} sortDir={sortDir} onSort={handleSort} className="text-right" />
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
                    <TableCell className="text-right">{r.itemCount}</TableCell>
                    <TableCell>
                      <Badge className={STATUS_BADGE_CLASS[r.status]}>{STATUS_LABEL[r.status]}</Badge>
                      {r.rejectReason && (
                        <p className="mt-1 max-w-56 truncate text-xs text-destructive" title={r.rejectReason}>
                          {r.rejectReason}
                        </p>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {r.handledBy ? (r.handledBy.id === user?.id ? "Bạn" : r.handledBy.fullName ?? "Nhân viên khác") : "—"}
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

      <DataPagination
        page={page + 1}
        totalPages={totalPages}
        onPageChange={(p) => setPage(p - 1)}
      />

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
                <Badge className={`w-fit ${STATUS_BADGE_CLASS[quote.status]}`}>{STATUS_LABEL[quote.status]}</Badge>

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
                {quote.orderId && quote.orderCode && (
                  <p className="text-sm">
                    Đơn hàng:{" "}
                    <Link
                      className="font-medium text-primary underline-offset-4 hover:underline"
                      to={`${ordersPath}?order=${encodeURIComponent(quote.orderId)}`}
                    >
                      {quote.orderCode}
                    </Link>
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
          <div className="grid gap-2">
            <Label htmlFor="quote-reject-reason">Lý do từ chối *</Label>
            <Textarea
              id="quote-reject-reason"
              maxLength={TEXT_MAX}
              placeholder="Tối đa 500 ký tự"
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </div>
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
            requestQuoteId: quote.id,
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
