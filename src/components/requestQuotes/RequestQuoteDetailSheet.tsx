import { Copy, Phone } from "lucide-react"

import { Banner } from "@/components/common/Banner"
import { Section } from "@/components/common/Section"
import { RequestQuoteItems } from "@/components/requestQuotes/RequestQuoteItems"
import { RequestQuoteTimeline } from "@/components/requestQuotes/RequestQuoteTimeline"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { DetailPaneSkeleton } from "@/components/ui/skeleton-patterns"
import { ROUTES } from "@/config/routes"
import { useAuth } from "@/hooks/useAuth"
import type { RequestQuoteDetailState } from "@/hooks/useRequestQuoteDetail"
import { copyToClipboard } from "@/lib/clipboard"
import { formatDateTime, formatRelativeTime } from "@/lib/format"
import { handlerName, REQUEST_QUOTE_STATUS_LABEL, REQUEST_QUOTE_STATUS_TONE } from "@/lib/requestQuoteStatus"
import { STATUS_TONE_CLASS } from "@/lib/statusStyles"

interface RequestQuoteDetailSheetProps {
  detail: RequestQuoteDetailState
  onReject: () => void
  onCreateOrder: () => void
}

/** What the customer asked for, who is handling it, and the actions the current user may take. */
export function RequestQuoteDetailSheet({ detail, onReject, onCreateOrder }: RequestQuoteDetailSheetProps) {
  const { user } = useAuth()
  const isManager = user?.role === "MANAGER"
  const { quote, isActing, canClaim, canAct } = detail

  return (
    <Sheet open={!!detail.selectedId} onOpenChange={(open) => !open && detail.close()}>
      <SheetContent className="w-full gap-0 sm:max-w-[600px]">
        <SheetHeader>
          <div className="flex flex-wrap items-center gap-2 pr-8">
            <SheetTitle>Yêu cầu đặt sỉ</SheetTitle>
            {quote && <Badge className={STATUS_TONE_CLASS[REQUEST_QUOTE_STATUS_TONE[quote.status]]}>{REQUEST_QUOTE_STATUS_LABEL[quote.status]}</Badge>}
          </div>
          <SheetDescription>
            {quote ? `Gửi lúc ${formatDateTime(quote.createdAt)} · ${formatRelativeTime(quote.createdAt)}` : ""}
          </SheetDescription>
        </SheetHeader>

        <div className="flex flex-col gap-5 overflow-y-auto px-4 pb-4">
          {detail.error && (
            <p role="alert" className="text-sm text-destructive">
              {detail.error}
            </p>
          )}
          {detail.isLoading && !quote && <DetailPaneSkeleton />}
          {quote && (
            <>
              {quote.status === "IN_PROGRESS" && !detail.isHandler && (
                <Banner tone={isManager ? "warning" : "info"}>
                  {isManager
                    ? `Yêu cầu đang do ${handlerName(quote.handledBy)} xử lý. Bạn vẫn có thể thao tác với quyền Manager.`
                    : `Đang được xử lý bởi ${handlerName(quote.handledBy)}. Bạn chỉ có thể xem.`}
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

              <RequestQuoteItems quote={quote} />

              <Separator />

              <Section title="Xử lý">
                <RequestQuoteTimeline
                  quote={quote}
                  currentUserId={user?.id}
                  ordersPath={isManager ? ROUTES.MANAGER.orders : ROUTES.STAFF.orders}
                />
              </Section>
            </>
          )}
        </div>

        {quote && detail.canReject && (
          <SheetFooter className="flex-row flex-wrap justify-end gap-2 border-t">
            <Button
              variant="outline"
              className="border-destructive text-destructive hover:bg-destructive/10"
              disabled={isActing}
              onClick={onReject}
            >
              Từ chối
            </Button>
            {canClaim && (
              <Button disabled={isActing} onClick={() => detail.claim(quote.id)}>
                {isActing ? "Đang nhận…" : "Nhận xử lý"}
              </Button>
            )}
            {canAct && (
              <Button disabled={isActing} onClick={onCreateOrder}>
                Tạo đơn
              </Button>
            )}
          </SheetFooter>
        )}
      </SheetContent>
    </Sheet>
  )
}
