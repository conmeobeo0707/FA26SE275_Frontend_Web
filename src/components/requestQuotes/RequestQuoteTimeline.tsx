import type { ReactNode } from "react"
import { Link } from "react-router-dom"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { formatDateTime, initialsOf } from "@/lib/format"
import { handlerName } from "@/lib/requestQuoteStatus"
import { cn } from "@/lib/utils"
import type { ApiActorSummary, ApiRequestQuote } from "@/types"

function ActorAvatar({ actor }: { actor: ApiActorSummary }) {
  return (
    <Avatar size="sm">
      {actor.avatarUrl && <AvatarImage src={actor.avatarUrl} alt={actor.fullName ?? ""} />}
      <AvatarFallback className="text-[10px]">{actor.fullName ? initialsOf(actor.fullName) : "?"}</AvatarFallback>
    </Avatar>
  )
}

/**
 * What happened to the quote, oldest first. BE only stores `createdAt` and `handledAt` (claim time, or
 * reject time when rejected straight from PENDING), so the final step carries no timestamp.
 */
export function RequestQuoteTimeline({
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
          {isMe ? "Bạn" : handlerName(quote.handledBy)} phụ trách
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
        title: "Đang liên hệ khách để xác nhận đơn",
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
