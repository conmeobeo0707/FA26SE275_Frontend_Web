import { useCallback, useEffect, useState } from "react"

import { ConfirmationDialog } from "@/components/common/ConfirmationDialog"
import { DataPagination } from "@/components/common/DataPagination"
import { PageHeader } from "@/components/common/PageHeader"
import { CreateOrderDialog } from "@/components/orders/CreateOrderDialog"
import { RejectQuoteDialog } from "@/components/requestQuotes/RejectQuoteDialog"
import { RequestQuoteDetailSheet } from "@/components/requestQuotes/RequestQuoteDetailSheet"
import { RequestQuoteTable } from "@/components/requestQuotes/RequestQuoteTable"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useAuth } from "@/hooks/useAuth"
<<<<<<< HEAD
import { useUrlOptionalState, useUrlPage, useUrlState } from "@/hooks/useUrlState"
import { getApiErrorCode, getApiErrorMessage } from "@/lib/apiError"
import { copyToClipboard } from "@/lib/clipboard"
import { formatDateTime, formatNumber, formatRelativeTime, formatVND, initialsOf } from "@/lib/format"
import { STATUS_TONE_CLASS } from "@/lib/statusStyles"
import { cn } from "@/lib/utils"
import { requestQuoteService } from "@/services/requestQuoteService"
import type {
  ApiActorSummary,
  ApiOrder,
  ApiRequestQuote,
  ApiRequestQuoteItem,
  ApiRequestQuoteStatus,
  ApiRequestQuoteSummary,
} from "@/types"

=======
import { useRequestQuoteDetail } from "@/hooks/useRequestQuoteDetail"
import { useUrlPage, useUrlState } from "@/hooks/useUrlState"
import { getApiErrorMessage } from "@/lib/apiError"
import { LIST_PAGE_SIZE } from "@/lib/pagination"
import { handlerName, REQUEST_QUOTE_STATUS_LABEL } from "@/lib/requestQuoteStatus"
import { requestQuoteService } from "@/services/requestQuoteService"
import type { ApiOrder, ApiRequestQuoteStatus, ApiRequestQuoteSummary } from "@/types"
>>>>>>> 95e3bf30d530abb8e6b8db115141d656132f54c2
import { RequestQuoteSummaryCards } from "./RequestQuoteSummaryCards"

type TabValue = ApiRequestQuoteStatus | "all"

const TABS: { value: TabValue; label: string }[] = [
  { value: "all", label: "Tất cả" },
  { value: "PENDING", label: REQUEST_QUOTE_STATUS_LABEL.PENDING },
  { value: "IN_PROGRESS", label: REQUEST_QUOTE_STATUS_LABEL.IN_PROGRESS },
  { value: "ORDERED", label: REQUEST_QUOTE_STATUS_LABEL.ORDERED },
  { value: "REJECTED", label: REQUEST_QUOTE_STATUS_LABEL.REJECTED },
  { value: "CANCELLED", label: REQUEST_QUOTE_STATUS_LABEL.CANCELLED },
]
const TAB_VALUES = TABS.map((tab) => tab.value)

/** An action that may need the manager-override confirmation before its own dialog opens. */
type GuardedAction = "reject" | "createOrder"

/** Wholesale quote requests (`/api/v1/staff/request-quotes`). Shared by Manager and Staff. */
export default function RequestQuotesPage() {
  const { user } = useAuth()

  // Status tab and page live in the URL (survive reload/Back).
  const [statusTab, setStatusTab] = useUrlState<TabValue>("status", "all", TAB_VALUES)
  const [page, setPage] = useUrlPage()
  const [rows, setRows] = useState<ApiRequestQuoteSummary[]>([])
  const [totalPages, setTotalPages] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  /** Bumped to make `RequestQuoteSummaryCards` reload its snapshot. */
  const [summaryKey, setSummaryKey] = useState(0)

  const [overrideAction, setOverrideAction] = useState<GuardedAction | null>(null)
  /** The action whose dialog is open; `key` changes on every open so the reject form starts empty. */
  const [dialog, setDialog] = useState<{ action: GuardedAction | null; key: number }>({ action: null, key: 0 })

  const loadList = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const result = await requestQuoteService.list({
        status: statusTab === "all" ? undefined : statusTab,
        page,
        size: LIST_PAGE_SIZE,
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

  const refresh = useCallback(async () => {
    setSummaryKey((k) => k + 1)
    await loadList()
  }, [loadList])

  const detail = useRequestQuoteDetail({ refresh })
  const { quote } = detail

  function openAction(action: GuardedAction) {
    if (detail.isOverride) setOverrideAction(action)
    else startAction(action)
  }
  function startAction(action: GuardedAction) {
    setDialog((current) => ({ action, key: current.key + 1 }))
  }
  function closeDialog() {
    setDialog((current) => ({ ...current, action: null }))
  }

<<<<<<< HEAD
  async function handleReject() {
    if (!quote) return
    const reason = rejectReason.trim()
    if (!reason) {
      setRejectError("Vui lòng nhập lý do từ chối.")
      return
    }
    setActingId(quote.id)
    setRejectError(null)
    try {
      const updated = await requestQuoteService.reject(quote.id, { reason })
      setIsRejectOpen(false)
      toast.success("Đã từ chối yêu cầu. Khách hàng sẽ nhận được thông báo kèm lý do.")
      await applyUpdated(updated)
    } catch (e) {
      const message = await handleActionError(e, quote.id, "Không từ chối được yêu cầu.")
      if (message) setRejectError(message)
      else setIsRejectOpen(false)
    } finally {
      setActingId(null)
    }
  }

  async function handleOrderCreated(order: ApiOrder) {
    if (!quote) return
    setIsCreateOrderOpen(false)
    try {
      const updated = await requestQuoteService.get(quote.id)
      toast.success(`Đã tạo đơn ${order.code} từ yêu cầu đặt sỉ.`)
      await applyUpdated(updated)
    } catch (e) {
      setDetailError(getApiErrorMessage(e, "Đã tạo đơn. Không tải lại được chi tiết yêu cầu đặt sỉ."))
    }
=======
  function handleOrderCreated(order: ApiOrder) {
    closeDialog()
    void detail.completeOrder(order)
>>>>>>> 95e3bf30d530abb8e6b8db115141d656132f54c2
  }

  function changeTab(value: TabValue) {
    setStatusTab(value)
    setPage(0)
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Yêu cầu đặt sỉ" />

      <RequestQuoteSummaryCards refreshKey={summaryKey} />

      {error && <p className="text-sm text-destructive">{error}</p>}

      <Tabs value={statusTab} onValueChange={(value) => changeTab(value as TabValue)}>
        <TabsList className="h-auto flex-wrap">
          {TABS.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value}>
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <RequestQuoteTable
        rows={rows}
        isLoading={isLoading}
        statusTab={statusTab}
        currentUserId={user?.id}
        onView={detail.select}
      />

      <DataPagination page={page + 1} totalPages={totalPages} onPageChange={(p) => setPage(p - 1)} />

<<<<<<< HEAD
      <Sheet open={!!selectedId} onOpenChange={(open) => !open && setSelectedId(null)}>
        <SheetContent className="w-full gap-0 sm:max-w-[600px]">
          <SheetHeader>
            <div className="flex flex-wrap items-center gap-2 pr-8">
              <SheetTitle>Yêu cầu đặt sỉ</SheetTitle>
              {quote && <Badge className={STATUS_BADGE_CLASS[quote.status]}>{STATUS_LABEL[quote.status]}</Badge>}
            </div>
            <SheetDescription>
              {quote ? `Gửi lúc ${formatDateTime(quote.createdAt)} · ${formatRelativeTime(quote.createdAt)}` : ""}
            </SheetDescription>
          </SheetHeader>

          <div className="flex flex-col gap-5 overflow-y-auto px-4 pb-4">
            {detailError && (
              <p role="alert" className="text-sm text-destructive">
                {detailError}
              </p>
            )}
            {isDetailLoading && !quote && <DetailPaneSkeleton />}
            {quote && (
              <>
                {quote.status === "IN_PROGRESS" && !isHandler && (
                  <Banner tone={isManager ? "warning" : "info"}>
                    {isManager
                      ? `Yêu cầu đang do ${handlerName ?? UNKNOWN_STAFF} xử lý. Bạn vẫn có thể thao tác với quyền Manager.`
                      : `Đang được xử lý bởi ${handlerName ?? UNKNOWN_STAFF}. Bạn chỉ có thể xem.`}
                  </Banner>
                )}
                {quote.status === "PENDING" && (
                  <Banner tone="info">Khách vẫn có thể sửa yêu cầu cho tới khi có người nhận xử lý.</Banner>
                )}

                <Section title="Liên hệ">
                  <div className="flex flex-col gap-2 rounded-lg border p-3 text-sm">
                    <p className="font-medium">{quote.contactName ?? "Khách không để lại tên"}</p>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-muted-foreground">{quote.contactPhone}</span>
                      <div className="flex gap-1">
                        <Button asChild variant="outline" size="sm">
                          <a href={`tel:${quote.contactPhone}`}>
                            <Phone className="h-3.5 w-3.5" />
                            Gọi
                          </a>
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => copyToClipboard(quote.contactPhone, "số điện thoại")}
                        >
                          <Copy className="h-3.5 w-3.5" />
                          Sao chép
                        </Button>
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs text-muted-foreground">Mã khách hàng: {quote.customerId}</span>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 shrink-0"
                        aria-label="Sao chép mã khách hàng"
                        onClick={() => copyToClipboard(quote.customerId, "mã khách hàng")}
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </Section>

                {quote.content && (
                  <Section title="Ghi chú của khách">
                    <blockquote className="border-l-2 border-primary/40 pl-3 text-sm whitespace-pre-wrap text-muted-foreground">
                      {quote.content}
                    </blockquote>
                  </Section>
                )}

                <QuoteItems quote={quote} />

                <Separator />

                <Section title="Xử lý">
                  <ProcessTimeline quote={quote} currentUserId={user?.id} ordersPath={ordersPath} />
                </Section>
              </>
            )}
          </div>

          {quote && (canClaim || canAct) && (
            <SheetFooter className="flex-row flex-wrap justify-end gap-2 border-t">
              {canReject && (
                <Button
                  variant="outline"
                  className="border-destructive text-destructive hover:bg-destructive/10"
                  disabled={isActing}
                  onClick={() => openAction("reject")}
                >
                  Từ chối
                </Button>
              )}
              {canClaim && (
                <Button disabled={isActing} onClick={() => handleClaim(quote.id)}>
                  {actingId === quote.id ? "Đang nhận…" : "Nhận xử lý"}
                </Button>
              )}
              {canAct && (
                <Button disabled={isActing} onClick={() => openAction("createOrder")}>
                  Tạo đơn
                </Button>
              )}
            </SheetFooter>
          )}
        </SheetContent>
      </Sheet>
=======
      <RequestQuoteDetailSheet
        detail={detail}
        onReject={() => openAction("reject")}
        onCreateOrder={() => openAction("createOrder")}
      />
>>>>>>> 95e3bf30d530abb8e6b8db115141d656132f54c2

      <ConfirmationDialog
        open={overrideAction !== null}
        title="Thao tác trên yêu cầu của người khác?"
        description={`Yêu cầu đang do ${handlerName(quote?.handledBy)} xử lý. Bạn vẫn muốn tiếp tục?`}
        confirmLabel="Tiếp tục"
        onOpenChange={(open) => !open && setOverrideAction(null)}
        onConfirm={() => {
          const action = overrideAction
          setOverrideAction(null)
          if (action) startAction(action)
        }}
      />

      <RejectQuoteDialog
        key={dialog.key}
        open={dialog.action === "reject"}
        isLoading={detail.isActing}
        onOpenChange={(open) => !open && closeDialog()}
        onReject={(reason) => detail.reject(reason, closeDialog)}
      />

      {quote && (
        <CreateOrderDialog
          open={dialog.action === "createOrder"}
          onOpenChange={(open) => !open && closeDialog()}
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
<<<<<<< HEAD

/** One line, cut with "…"; the full text is in the native tooltip. */
function TruncatedText({ text }: { text: string | null }) {
  if (!text) return <>—</>
  return (
    <p className="truncate" title={text}>
      {text}
    </p>
  )
}

function QuoteItems({ quote }: { quote: ApiRequestQuote }) {
  const preview = quote.pricingPreview
  const orderPricing = quote.orderPricing
  const prices = new Map(preview?.items.map((item) => [item.productUnitId, item]))
  const finalPrices = new Map(orderPricing?.items.map((item) => [item.productUnitId, item]))

  function itemName(item: Pick<ApiRequestQuoteItem, "productName" | "sku">) {
    if (!item.productName) return <p className="italic text-muted-foreground">Sản phẩm không còn tồn tại</p>
    return (
      <>
        <p className="font-medium">{item.productName}</p>
        {item.sku && <p className="text-xs text-muted-foreground">{item.sku}</p>}
      </>
    )
  }

  return (
    <Section title={`Sản phẩm (${quote.items.length} dòng)`}>
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Sản phẩm</TableHead>
              <TableHead className="text-right">Số lượng</TableHead>
              {(preview || orderPricing) && (
                <TableHead className="text-right">{orderPricing ? "Thành tiền đã chốt" : "Thành tiền dự kiến"}</TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {quote.items.map((item) => {
              const price = prices.get(item.productUnitId)
              const finalPrice = finalPrices.get(item.productUnitId)
              const amounts = finalPrice ?? price
              const baseUnit = price?.baseUnitName ?? "đơn vị cơ sở"
              const expiryQuantity = amounts?.expiryDiscountQuantity ?? 0
              const regularQuantity = (finalPrice?.quantity ?? item.quantity) - expiryQuantity
              return (
                <TableRow key={item.productUnitId}>
                  <TableCell className="min-w-36 whitespace-normal">
                    {itemName(finalPrice ?? item)}
                    {price?.wholesaleMinBaseQuantity != null && price.wholesaleDiscountPercent != null && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        Tổng {formatNumber(price.requestedBaseQuantity)} {baseUnit} · Bậc từ{" "}
                        {formatNumber(price.wholesaleMinBaseQuantity)} {baseUnit}, giảm {formatNumber(price.wholesaleDiscountPercent)}%
                      </p>
                    )}
                    {finalPrice?.wholesaleDiscountPercent != null && (
                      <p className="mt-1 text-xs text-muted-foreground">Bậc sỉ {formatNumber(finalPrice.wholesaleDiscountPercent)}%</p>
                    )}
                    {price?.insufficientStock && <p className="mt-1 text-xs text-warning">Tồn kho chưa đủ cho yêu cầu này</p>}
                    {preview && !price && <p className="mt-1 text-xs text-muted-foreground">Chưa thể tính giá</p>}
                  </TableCell>
                  <TableCell className="text-right font-medium tabular-nums">
                    {formatNumber(finalPrice?.quantity ?? item.quantity)} {finalPrice?.unitName ?? item.unitName}
                  </TableCell>
                  {(preview || orderPricing) && (
                    <TableCell className="text-right tabular-nums">
                      <p className="font-medium">{amounts ? formatVND(amounts.lineTotal) : "—"}</p>
                      {amounts && regularQuantity > 0 && (
                        <p className="text-xs text-muted-foreground">
                          {formatNumber(regularQuantity)} × {formatVND(amounts.unitPrice)}
                          {amounts.appliedDiscountPercent != null && amounts.appliedDiscountPercent > 0 &&
                            ` · Giảm ${formatNumber(amounts.appliedDiscountPercent)}%`}
                        </p>
                      )}
                      {expiryQuantity > 0 && amounts?.expiryDiscountUnitPrice != null && (
                        <p className="text-xs text-warning">
                          {formatNumber(expiryQuantity)} × {formatVND(amounts.expiryDiscountUnitPrice)} · Cận hạn
                        </p>
                      )}
                    </TableCell>
                  )}
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>
      {preview?.productsTotal != null && preview.subtotalBeforeDiscount != null && preview.discountAmount != null && (
        <dl className="grid gap-2 rounded-lg bg-muted/50 p-3 text-sm tabular-nums">
          <div className="flex justify-between gap-3">
            <dt>Tiền hàng trước giảm</dt>
            <dd>{formatVND(preview.subtotalBeforeDiscount)}</dd>
          </div>
          {preview.discountAmount > 0 && (
            <div className="flex justify-between gap-3">
              <dt>Tổng giảm giá</dt>
              <dd>−{formatVND(preview.discountAmount)}</dd>
            </div>
          )}
          <div className="flex justify-between gap-3 border-t pt-2 font-semibold">
            <dt>Tiền hàng dự kiến</dt>
            <dd>{formatVND(preview.productsTotal)}</dd>
          </div>
        </dl>
      )}
      {preview && (
        <p className="text-xs text-muted-foreground">
          {preview.productsTotal == null
            ? "Chưa có tổng tiền vì một số dòng chưa thể tính giá."
            : "Giá dự kiến chưa gồm phí giao hàng và voucher."}
        </p>
      )}
      {orderPricing && (
        <dl className="grid gap-2 rounded-lg bg-muted/50 p-3 text-sm tabular-nums">
          <div className="flex justify-between gap-3"><dt>Tiền hàng đã chốt</dt><dd>{formatVND(orderPricing.productsTotal)}</dd></div>
          {orderPricing.orderDiscountAmount > 0 && (
            <div className="flex justify-between gap-3"><dt>Giảm giá đơn</dt><dd>−{formatVND(orderPricing.orderDiscountAmount)}</dd></div>
          )}
          {orderPricing.voucherDiscountAmount > 0 && (
            <div className="flex justify-between gap-3"><dt>Voucher</dt><dd>−{formatVND(orderPricing.voucherDiscountAmount)}</dd></div>
          )}
          <div className="flex justify-between gap-3"><dt>Phí vận chuyển</dt><dd>{formatVND(orderPricing.shippingFee)}</dd></div>
          <div className="flex justify-between gap-3 border-t pt-2 font-semibold">
            <dt>Tổng thanh toán đã chốt</dt><dd>{formatVND(orderPricing.total)}</dd>
          </div>
        </dl>
      )}
    </Section>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{title}</h3>
      {children}
    </section>
  )
}

function Banner({ tone, children }: { tone: "info" | "warning"; children: ReactNode }) {
  const Icon = tone === "warning" ? AlertTriangle : Info
  return (
    <div className={cn("flex items-start gap-2 rounded-lg p-3 text-sm", STATUS_TONE_CLASS[tone])}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <p>{children}</p>
    </div>
  )
}

function ActorAvatar({ actor, size = "sm" }: { actor: ApiActorSummary; size?: "sm" | "default" }) {
  return (
    <Avatar size={size}>
      {actor.avatarUrl && <AvatarImage src={actor.avatarUrl} alt={actor.fullName ?? ""} />}
      <AvatarFallback className="text-[10px]">{actor.fullName ? initialsOf(actor.fullName) : "?"}</AvatarFallback>
    </Avatar>
  )
}

/**
 * What happened to the quote, oldest first. BE only stores `createdAt` and `handledAt` (claim time, or
 * reject time when rejected straight from PENDING), so the final step carries no timestamp.
 */
function ProcessTimeline({
  quote,
  currentUserId,
  ordersPath,
}: {
  quote: ApiRequestQuote
  currentUserId?: string
  ordersPath: string
}) {
  const steps: { key: string; dot: string; title: ReactNode; body?: ReactNode; time?: string }[] = [
    { key: "sent", dot: "bg-muted-foreground/40", title: "Khách gửi yêu cầu", time: quote.createdAt },
  ]

  if (quote.handledBy) {
    const isMe = quote.handledBy.id === currentUserId
    steps.push({
      key: "handled",
      dot: "bg-primary",
      title: (
        <span className="flex items-center gap-2">
          <ActorAvatar actor={quote.handledBy} />
          {isMe ? "Bạn" : (quote.handledBy.fullName ?? UNKNOWN_STAFF)} phụ trách
        </span>
      ),
      time: quote.handledAt ?? undefined,
    })
  }

  switch (quote.status) {
    case "PENDING":
      steps.push({ key: "end", dot: "bg-warning", title: "Đang chờ nhân viên tiếp nhận" })
      break
    case "IN_PROGRESS":
      steps.push({
        key: "end",
        dot: "bg-primary/40",
        title: "Đang liên hệ khách để chốt giá",
        body: quote.resultNote ? (
          <p className="text-muted-foreground italic">Ghi chú kết quả trước đó: {quote.resultNote}</p>
        ) : undefined,
      })
      break
    case "ORDERED":
      steps.push({
        key: "end",
        dot: "bg-success",
        title: "Đã tạo đơn",
        body: (
          <>
            {quote.orderId && quote.orderCode ? (
              <Link
                className="font-medium text-primary underline-offset-4 hover:underline"
                to={`${ordersPath}?order=${encodeURIComponent(quote.orderId)}`}
              >
                Xem đơn {quote.orderCode}
              </Link>
            ) : (
              <p className="text-muted-foreground">Đơn được tạo ngoài hệ thống (đánh dấu thủ công).</p>
            )}
            {quote.resultNote && <p className="text-muted-foreground italic">Ghi chú: {quote.resultNote}</p>}
          </>
        ),
      })
      break
    case "REJECTED":
      steps.push({
        key: "end",
        dot: "bg-destructive",
        title: "Đã từ chối",
        body: quote.rejectReason ? <p className="text-destructive">Lý do: {quote.rejectReason}</p> : undefined,
      })
      break
    case "CANCELLED":
      steps.push({ key: "end", dot: "bg-muted-foreground", title: "Khách đã hủy yêu cầu" })
      break
  }

  return (
    <ol className="flex flex-col">
      {steps.map((step, i) => (
        <li key={step.key} className="relative flex gap-3 pb-4 last:pb-0">
          {i < steps.length - 1 && <span className="absolute top-3 left-[5px] h-full w-px bg-border" aria-hidden />}
          <span className={cn("relative mt-1.5 h-[11px] w-[11px] shrink-0 rounded-full ring-2 ring-background", step.dot)} />
          <div className="flex min-w-0 flex-1 flex-col gap-1 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-x-3">
              <span className="font-medium">{step.title}</span>
              {step.time && <span className="text-xs text-muted-foreground">{formatDateTime(step.time)}</span>}
            </div>
            {step.body}
          </div>
        </li>
      ))}
    </ol>
  )
}
=======
>>>>>>> 95e3bf30d530abb8e6b8db115141d656132f54c2
