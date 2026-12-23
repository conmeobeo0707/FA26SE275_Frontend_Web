import { Link } from "react-router-dom"

import { Timeline, type TimelineStep } from "@/components/common/Timeline"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { initialsOf } from "@/lib/format"
import { handlerName } from "@/lib/requestQuoteStatus"
import type { ApiActorSummary, ApiRequestQuote } from "@/types"

function ActorAvatar({ actor }: { actor: ApiActorSummary }) {
  return (
    <Avatar size="sm">
      {actor.avatarUrl && <AvatarImage src={actor.avatarUrl} alt={actor.fullName ?? ""} />}
      <AvatarFallback>{actor.fullName ? initialsOf(actor.fullName) : "?"}</AvatarFallback>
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
  const steps: TimelineStep[] = [
    { key: "sent", tone: "neutral", title: "Khách gửi yêu cầu", time: quote.createdAt },
  ]

  if (quote.handledBy) {
    const isMe = quote.handledBy.id === currentUserId
    steps.push({
      key: "handled",
      tone: "primary",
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
      steps.push({ key: "end", tone: "warning", title: "Đang chờ nhân viên tiếp nhận" })
      break
    case "IN_PROGRESS":
      steps.push({
        key: "end",
        tone: "primarySoft",
        title: "Đang liên hệ khách để xác nhận đơn",
        body: quote.resultNote ? (
          <p className="text-muted-foreground italic">Ghi chú kết quả trước đó: {quote.resultNote}</p>
        ) : undefined,
      })
      break
    case "ORDERED":
      steps.push({
        key: "end",
        tone: "success",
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
        tone: "danger",
        title: "Đã từ chối",
        body: quote.rejectReason ? <p className="text-destructive">Lý do: {quote.rejectReason}</p> : undefined,
      })
      break
    case "CANCELLED":
      steps.push({ key: "end", tone: "muted", title: "Khách đã hủy yêu cầu" })
      break
  }

  return <Timeline steps={steps} />
}
