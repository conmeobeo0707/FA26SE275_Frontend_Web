import { useCallback, useEffect, useRef, useState } from "react"
import { LifeBuoy } from "lucide-react"
import { toast } from "sonner"

import { ConfirmationDialog } from "@/components/common/ConfirmationDialog"
import { EmptyState } from "@/components/common/EmptyState"
import { DataPagination } from "@/components/common/DataPagination"
import { PageHeader } from "@/components/common/PageHeader"
import { SortableTableHead, type SortDir } from "@/components/common/SortableTableHead"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { LinesSkeleton, TableRowsSkeleton } from "@/components/ui/skeleton-patterns"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { useAuth } from "@/hooks/useAuth"
import { useUrlOptionalState, useUrlPage, useUrlState } from "@/hooks/useUrlState"
import { getApiErrorCode, getApiErrorMessage, getApiErrorStatus, isSystemExpenseCategoryMissing } from "@/lib/apiError"
import { formatDateTime, formatRelativeTime, formatVND } from "@/lib/format"
import { LIST_PAGE_SIZE } from "@/lib/pagination"
import { STATUS_TONE_CLASS } from "@/lib/statusStyles"
import { SUPPORT_REASON_LABEL, SUPPORT_STATUS_LABEL, SUPPORT_STATUS_TONE } from "@/lib/supportRequestStatus"
import { expenseCategoryService } from "@/services/expenseCategoryService"
import { supportRequestService } from "@/services/supportRequestService"
import { useNotificationStore } from "@/stores/notificationStore"
import { ApiSupportRequestReason, ApiSupportRequestStatus, ExpenseCategoryType } from "@/types"
import type { ApiSupportRequest } from "@/types"
import { CompleteRefundDialog } from "@/components/supportRequests/CompleteRefundDialog"
import { ReplacementDialog } from "@/components/supportRequests/ReplacementDialog"
import { SupportRequestDetail } from "@/components/supportRequests/SupportRequestDetail"
import { useRequestOrder } from "@/hooks/useRequestOrder"

type TabValue = ApiSupportRequestStatus | "all"

const TAB_VALUES: TabValue[] = ["all", ...Object.values(ApiSupportRequestStatus)]
const EMPTY_MESSAGE: Record<TabValue, string> = {
  all: "Chưa có yêu cầu nào.",
  PENDING: "Không có yêu cầu nào đang chờ tiếp nhận.",
  IN_PROGRESS: "Không có yêu cầu nào đang xử lý.",
  COMPLETED: "Chưa có yêu cầu nào được xử lý xong.",
  REJECTED: "Chưa có yêu cầu nào bị từ chối.",
}

/** The two actions that only take a text; limits are the BE's. */
const TEXT_ACTION = {
  reject: {
    title: "Từ chối yêu cầu",
    description: "Khách sẽ thấy lý do này trong đơn hàng, nên viết ngắn gọn và lịch sự. Không hoàn tác được.",
    label: "Lý do từ chối *",
    confirmLabel: "Từ chối",
    max: 500,
    success: "Đã từ chối yêu cầu.",
    fallback: "Không từ chối được yêu cầu.",
  },
  reply: {
    title: "Phản hồi khách",
    description: "Khách sẽ thấy câu trả lời này trong đơn hàng. Gửi xong thì yêu cầu được đóng lại.",
    label: "Nội dung phản hồi *",
    confirmLabel: "Gửi phản hồi",
    max: 1000,
    success: "Đã gửi phản hồi cho khách.",
    fallback: "Không gửi được phản hồi.",
  },
} as const

/** Codes meaning the request changed under us: toast, then reload to show the real state. */
const STALE_CODES = new Set(["SUPPORT_REQUEST_NOT_PENDING", "SUPPORT_REQUEST_NOT_IN_PROGRESS", "NOT_CLAIMED_BY_YOU", "SUPPORT_REQUEST_NOT_FOUND"])

/**
 * Refund requests and complaints customers send about an order (`/api/v1/support-requests`, MANAGER only).
 * Once claimed, a request can only be finished by that manager, with no override and no way to release it.
 * `?request=<id>` is the open one, which a SUPPORT_REQUEST notification links to; it need not be in the current list.
 */
export default function SupportRequestsPage() {
  const { user } = useAuth()
  const [statusTab, setStatusTab] = useUrlState<TabValue>("status", "all", TAB_VALUES)
  const [page, setPage] = useUrlPage()
  const [sortDir, setSortDir] = useState<SortDir>("desc")

  const [rows, setRows] = useState<ApiSupportRequest[]>([])
  const [totalPages, setTotalPages] = useState(0)
  const [pendingCount, setPendingCount] = useState<number | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [openId, setOpenId] = useUrlOptionalState("request")
  const [detail, setDetail] = useState<ApiSupportRequest | null>(null)
  const [detailError, setDetailError] = useState<string | null>(null)
  /** `null` while nothing is open, or the open one hasn't loaded yet. */
  const selected = detail?.id === openId ? detail : null
  const [claimTarget, setClaimTarget] = useState<ApiSupportRequest | null>(null)
  const [textAction, setTextAction] = useState<keyof typeof TEXT_ACTION | null>(null)
  const [text, setText] = useState("")
  const [actionError, setActionError] = useState<string | null>(null)
  const [isActing, setIsActing] = useState(false)
  const [isRefundOpen, setIsRefundOpen] = useState(false)
  const [isReplacementOpen, setIsReplacementOpen] = useState(false)

  /** `null` until known; a failed load must not block anything, the BE checks again anyway. */
  const [categoryTypes, setCategoryTypes] = useState<Set<ExpenseCategoryType> | null>(null)
  const hasCategory = (type: ExpenseCategoryType) => categoryTypes === null || categoryTypes.has(type)

  const { order, reload: reloadOrder } = useRequestOrder(selected?.orderId)

  /** Drops the response of a superseded request. */
  const requestId = useRef(0)

  /** `quiet` keeps the rows up instead of swapping in the skeleton. */
  const load = useCallback(
    async (quiet = false) => {
      const id = ++requestId.current
      if (!quiet) setIsLoading(true)
      setError(null)
      // Only its BE-computed total is used. The badge is a hint, so a failure just hides it.
      supportRequestService
        .list({ status: ApiSupportRequestStatus.Pending, page: 0, size: 1, sort: "createdAt,desc" })
        .then((result) => setPendingCount(result.totalElements))
        .catch(() => setPendingCount(null))
      try {
        const result = await supportRequestService.list({
          status: statusTab === "all" ? undefined : statusTab,
          page,
          size: LIST_PAGE_SIZE,
          sort: `createdAt,${sortDir}`,
        })
        if (id !== requestId.current) return
        // The last row of the last page was handled: step back instead of showing an empty page.
        if (result.content.length === 0 && page > 0 && result.totalPages > 0) {
          setPage(result.totalPages - 1)
          return
        }
        setRows(result.content)
        setTotalPages(result.totalPages)
        setDetail((current) => result.content.find((r) => r.id === current?.id) ?? current)
        setIsLoading(false)
      } catch (e) {
        if (id !== requestId.current) return
        setError(getApiErrorMessage(e, "Không tải được danh sách yêu cầu."))
        setIsLoading(false)
      }
    },
    [statusTab, page, sortDir, setPage],
  )

  useEffect(() => {
    void load()
  }, [load])

  /** Drops a read that was superseded by another one, or by the result of an action. */
  const detailRequestId = useRef(0)

  const loadDetail = useCallback(
    async (id: string) => {
      const requestNo = ++detailRequestId.current
      setDetailError(null)
      try {
        const result = await supportRequestService.get(id)
        if (requestNo === detailRequestId.current) setDetail(result)
      } catch (e) {
        if (requestNo !== detailRequestId.current) return
        // 400: the id in the link isn't even a valid one.
        if (getApiErrorCode(e) === "SUPPORT_REQUEST_NOT_FOUND" || getApiErrorStatus(e) === 400) {
          toast.error("Không tìm thấy yêu cầu này.")
          setOpenId(null)
          return
        }
        // Only shown when there is nothing else to show, see the sheet.
        setDetailError(getApiErrorMessage(e, "Không tải được yêu cầu."))
      }
    },
    [setOpenId],
  )

  useEffect(() => {
    if (openId) void loadDetail(openId)
    else detailRequestId.current++
  }, [openId, loadDetail])

  // A new request was pushed, or the socket came back after possibly missing one.
  const pushKey = useNotificationStore(
    (state) => `${state.syncVersion}:${state.recent.find((n) => n.refType === "SUPPORT_REQUEST")?.id ?? ""}`,
  )
  const handledPushKey = useRef(pushKey)
  useEffect(() => {
    if (handledPushKey.current === pushKey) return
    handledPushKey.current = pushKey
    void load(true)
  }, [pushKey, load])

  const loadCategories = useCallback(() => {
    expenseCategoryService
      .list()
      .then((categories) => setCategoryTypes(new Set(categories.map((c) => c.type))))
      .catch(() => {})
  }, [])

  // Another manager's actions aren't pushed, and the missing expense category is created on another page: catch up
  // whenever the manager comes back to this tab.
  useEffect(() => {
    loadCategories()
    const onVisible = () => {
      if (document.visibilityState !== "visible") return
      void load(true)
      if (openId) void loadDetail(openId)
      reloadOrder()
      loadCategories()
    }
    document.addEventListener("visibilitychange", onVisible)
    return () => document.removeEventListener("visibilitychange", onVisible)
  }, [load, loadDetail, loadCategories, reloadOrder, openId])

  function openRequest(request: ApiSupportRequest) {
    // Shown at once from the row, then refreshed by the effect on `openId`.
    setDetail(request)
    setOpenId(request.id)
  }

  function finish(updated: ApiSupportRequest, message?: string) {
    detailRequestId.current++
    setDetail(updated)
    if (message) toast.success(message)
    void load(true)
  }

  /** Message to show next to the action, or `null` when the dialog was closed and the request reloaded instead. */
  function handleActionError(e: unknown, fallback: string): string | null {
    const code = getApiErrorCode(e)
    const message = getApiErrorMessage(e, fallback)
    if (isSystemExpenseCategoryMissing(e)) {
      loadCategories()
      return "Chưa có danh mục phiếu chi loại “Hoàn tiền”. Hãy tạo danh mục ở trang Phiếu chi rồi bấm xác nhận lại."
    }
    if (!code || !STALE_CODES.has(code)) return message
    toast.error(message)
    setClaimTarget(null)
    setTextAction(null)
    setIsRefundOpen(false)
    setIsReplacementOpen(false)
    if (code === "SUPPORT_REQUEST_NOT_FOUND") setOpenId(null)
    // The sheet stays open and shows where the request went.
    else if (openId) void loadDetail(openId)
    void load(true)
    return null
  }

  async function handleClaim() {
    if (!claimTarget) return
    setIsActing(true)
    setActionError(null)
    try {
      const updated = await supportRequestService.claim(claimTarget.id)
      setClaimTarget(null)
      // No toast: the sheet shows it, and a toast would cover the buttons that have just appeared.
      finish(updated)
    } catch (e) {
      setActionError(handleActionError(e, "Không nhận được yêu cầu."))
    } finally {
      setIsActing(false)
    }
  }

  async function handleTextAction() {
    const value = text.trim()
    if (!selected || !textAction || !value) return
    setIsActing(true)
    setActionError(null)
    try {
      const updated = await supportRequestService[textAction](selected.id, value)
      setTextAction(null)
      finish(updated, TEXT_ACTION[textAction].success)
    } catch (e) {
      setActionError(handleActionError(e, TEXT_ACTION[textAction].fallback))
    } finally {
      setIsActing(false)
    }
  }

  function openTextAction(action: keyof typeof TEXT_ACTION) {
    setText("")
    setActionError(null)
    setTextAction(action)
  }

  function openClaim(request: ApiSupportRequest) {
    setActionError(null)
    setClaimTarget(request)
  }

  const canClaim = selected?.status === ApiSupportRequestStatus.Pending
  const canAct = selected?.status === ApiSupportRequestStatus.InProgress && !!user && selected.claimedBy?.id === user.id
  const showHandler = statusTab !== ApiSupportRequestStatus.Pending
  const textCopy = textAction && TEXT_ACTION[textAction]

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Hoàn tiền & khiếu nại" />

      {error && <p className="text-sm text-destructive">{error}</p>}

      <Tabs
        value={statusTab}
        onValueChange={(value) => {
          setStatusTab(value as TabValue)
          setPage(0)
        }}
      >
        <TabsList className="h-auto flex-wrap">
          {TAB_VALUES.map((value) => (
            <TabsTrigger key={value} value={value}>
              {value === "all" ? "Tất cả" : SUPPORT_STATUS_LABEL[value]}
              {value === ApiSupportRequestStatus.Pending && !!pendingCount && (
                <Badge className={STATUS_TONE_CLASS.warning}>{pendingCount}</Badge>
              )}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <Card>
        <CardContent className="p-0">
          {!isLoading && rows.length === 0 ? (
            <EmptyState icon={LifeBuoy} title={EMPTY_MESSAGE[statusTab]} />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Đơn hàng</TableHead>
                  <TableHead>Yêu cầu</TableHead>
                  <TableHead className="text-right">Số tiền hoàn</TableHead>
                  <TableHead>Trạng thái</TableHead>
                  {showHandler && <TableHead>Người xử lý</TableHead>}
                  <SortableTableHead
                    label="Ngày gửi"
                    field="createdAt"
                    sortField="createdAt"
                    sortDir={sortDir}
                    onSort={() => {
                      setSortDir((dir) => (dir === "asc" ? "desc" : "asc"))
                      setPage(0)
                    }}
                  />
                  <TableHead className="text-right"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={showHandler ? 7 : 6} className="p-0">
                      <TableRowsSkeleton
                        columns={["text", "text", "text", "badge", ...(showHandler ? (["text"] as const) : []), "text", "actions"]}
                      />
                    </TableCell>
                  </TableRow>
                ) : (
                  rows.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell>
                        <p className="font-medium">{r.orderCode ?? "—"}</p>
                        {r.customerName && <p className="text-xs text-muted-foreground">{r.customerName}</p>}
                      </TableCell>
                      <TableCell>{SUPPORT_REASON_LABEL[r.reason] ?? r.reason}</TableCell>
                      <TableCell className="text-right">{r.refundAmount === null ? "—" : formatVND(r.refundAmount)}</TableCell>
                      <TableCell>
                        <Badge className={STATUS_TONE_CLASS[SUPPORT_STATUS_TONE[r.status]]}>{SUPPORT_STATUS_LABEL[r.status]}</Badge>
                      </TableCell>
                      {showHandler && (
                        <TableCell>
                          {!r.claimedBy ? (
                            <span className="text-muted-foreground">—</span>
                          ) : r.claimedBy.id === user?.id ? (
                            <span className="font-medium">Bạn</span>
                          ) : (
                            <span className="text-muted-foreground">{r.claimedBy.fullName ?? "Manager không xác định"}</span>
                          )}
                        </TableCell>
                      )}
                      <TableCell className="text-muted-foreground">{formatDateTime(r.createdAt)}</TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm" onClick={() => openRequest(r)}>
                          Xem
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <DataPagination page={page + 1} totalPages={totalPages} onPageChange={(p) => setPage(p - 1)} />

      <Sheet open={!!openId} onOpenChange={(open) => !open && setOpenId(null)}>
        <SheetContent className="w-full gap-0 sm:max-w-[560px]">
          <SheetHeader>
            <div className="flex flex-wrap items-center gap-2 pr-8">
              <SheetTitle>{selected ? SUPPORT_REASON_LABEL[selected.reason] : "Yêu cầu"}</SheetTitle>
              {selected && (
                <Badge className={STATUS_TONE_CLASS[SUPPORT_STATUS_TONE[selected.status]]}>{SUPPORT_STATUS_LABEL[selected.status]}</Badge>
              )}
            </div>
            <SheetDescription>
              {selected ? `Gửi lúc ${formatDateTime(selected.createdAt)} · ${formatRelativeTime(selected.createdAt)}` : ""}
            </SheetDescription>
          </SheetHeader>

          <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-4 pb-4">
            {!selected &&
              (detailError ? (
                <div className="flex flex-col items-start gap-3">
                  <p role="alert" className="text-sm text-destructive">
                    {detailError}
                  </p>
                  <Button variant="outline" size="sm" onClick={() => openId && void loadDetail(openId)}>
                    Thử lại
                  </Button>
                </div>
              ) : (
                openId && <LinesSkeleton lines={6} />
              ))}
            {selected && (
              <SupportRequestDetail
                request={selected}
                order={order}
                currentUserId={user?.id}
                hasRefundCategory={hasCategory(ExpenseCategoryType.Refund)}
              />
            )}
          </div>

          {selected && (canClaim || canAct) && (
            <SheetFooter className="flex-row flex-wrap justify-end gap-2 border-t">
              {canClaim && <Button onClick={() => openClaim(selected)}>Nhận xử lý</Button>}
              {canAct && (
                <>
                  <Button
                    variant="outline"
                    className="border-destructive text-destructive hover:bg-destructive/10"
                    onClick={() => openTextAction("reject")}
                  >
                    Từ chối
                  </Button>
                  {selected.type === "REFUND" && (
                    <Button disabled={!hasCategory(ExpenseCategoryType.Refund)} onClick={() => setIsRefundOpen(true)}>
                      Xác nhận đã hoàn tiền
                    </Button>
                  )}
                  {selected.reason === ApiSupportRequestReason.LateDelivery && (
                    <Button onClick={() => openTextAction("reply")}>Phản hồi</Button>
                  )}
                  {selected.reason === ApiSupportRequestReason.MissingItem && (
                    <Button onClick={() => setIsReplacementOpen(true)}>Tạo đơn giao bù</Button>
                  )}
                </>
              )}
            </SheetFooter>
          )}
        </SheetContent>
      </Sheet>

      <ConfirmationDialog
        open={!!claimTarget}
        title="Nhận xử lý yêu cầu này?"
        description="Sau khi nhận, chỉ bạn xử lý được yêu cầu này và không trả lại được cho người khác."
        confirmLabel="Nhận xử lý"
        isLoading={isActing}
        error={actionError}
        onOpenChange={(open) => !open && setClaimTarget(null)}
        onConfirm={() => void handleClaim()}
      />

      <ConfirmationDialog
        open={!!textAction}
        title={textCopy?.title ?? ""}
        description={textCopy?.description ?? ""}
        confirmLabel={textCopy?.confirmLabel ?? ""}
        destructive={textAction === "reject"}
        isLoading={isActing}
        confirmDisabled={!text.trim()}
        error={actionError}
        onOpenChange={(open) => !open && setTextAction(null)}
        onConfirm={() => void handleTextAction()}
      >
        <div className="grid gap-2">
          <Label htmlFor="support-action-text">{textCopy?.label}</Label>
          <Textarea
            id="support-action-text"
            rows={4}
            maxLength={textCopy?.max}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <p className="text-right text-xs text-muted-foreground">
            {text.length}/{textCopy?.max}
          </p>
        </div>
      </ConfirmationDialog>

      {selected && (
        <>
          <CompleteRefundDialog
            request={selected}
            open={isRefundOpen}
            onOpenChange={setIsRefundOpen}
            onError={handleActionError}
            onCompleted={(updated) => {
              setIsRefundOpen(false)
              finish(updated, "Đã ghi nhận hoàn tiền và tạo phiếu chi.")
            }}
          />
          <ReplacementDialog
            request={selected}
            open={isReplacementOpen}
            hasShippingCategory={hasCategory(ExpenseCategoryType.Shipping)}
            onOpenChange={setIsReplacementOpen}
            onError={handleActionError}
            onCreated={(updated) => {
              setIsReplacementOpen(false)
              finish(updated, "Đã tạo đơn giao bù. Đơn đang chờ xác nhận ở trang Đơn hàng.")
            }}
          />
        </>
      )}
    </div>
  )
}
