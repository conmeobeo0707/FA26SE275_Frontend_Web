import { formatDateTime } from "@/lib/format"
import { ORDER_STATUS_LABEL } from "@/lib/orderStatus"
import { ApiOrderActorType, ApiOrderHistoryAction } from "@/types"
import type { ApiOrder, ApiOrderHistory, ApiOrderStatus } from "@/types"
import { LinesSkeleton } from "@/components/ui/skeleton-patterns"

interface OrderHistoryTimelineProps {
  order: ApiOrder
  /** `null` while loading. */
  history: ApiOrderHistory[] | null
  error: string | null
}

function statusLabel(status: ApiOrderStatus | null): string {
  return status ? (ORDER_STATUS_LABEL[status] ?? status) : "—"
}

function describe(entry: ApiOrderHistory): string {
  switch (entry.action) {
    case ApiOrderHistoryAction.Created:
      return "Tạo đơn"
    case ApiOrderHistoryAction.StatusChanged:
      return `${statusLabel(entry.fromStatus)} → ${statusLabel(entry.toStatus)}`
    case ApiOrderHistoryAction.Cancelled:
      return "Hủy đơn"
    case ApiOrderHistoryAction.ReceivedConfirmed:
      return "Khách xác nhận đã nhận hàng"
    default:
      return entry.action
  }
}

/** BE sends only `actorId`; the order's creator is the one staff member whose name we already have. */
function actorName(entry: ApiOrderHistory, order: ApiOrder): string {
  switch (entry.actorType) {
    case ApiOrderActorType.Customer:
      return "Khách hàng"
    case ApiOrderActorType.System:
      return "Hệ thống"
    case ApiOrderActorType.Staff:
      return entry.actorId && entry.actorId === order.createdBy?.id && order.createdBy.fullName
        ? order.createdBy.fullName
        : "Nhân viên"
    default:
      return entry.actorType
  }
}

/** "Lịch sử đơn hàng" block of the order detail sheet (`GET /api/v1/staff/orders/{id}/history`). */
export function OrderHistoryTimeline({ order, history, error }: OrderHistoryTimelineProps) {
  return (
    <div className="flex flex-col gap-2 text-sm">
      <p className="font-medium">Lịch sử đơn hàng</p>
      {error ? (
        <p className="text-muted-foreground">{error}</p>
      ) : history === null ? (
        <LinesSkeleton lines={3} />
      ) : history.length === 0 ? (
        <p className="text-muted-foreground">Chưa có lịch sử.</p>
      ) : (
        <ol className="relative flex flex-col gap-3 border-l pl-4">
          {[...history]
            .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
            .map((entry) => (
              <li key={entry.id} className="relative">
                <span
                  aria-hidden
                  className={`absolute top-1.5 -left-[21px] size-2.5 rounded-full border-2 border-background ${
                    entry.action === ApiOrderHistoryAction.Cancelled ? "bg-destructive" : "bg-primary"
                  }`}
                />
                <p className="font-medium">{describe(entry)}</p>
                <p className="text-xs text-muted-foreground">
                  {formatDateTime(entry.createdAt)} · {actorName(entry, order)}
                </p>
                {entry.note && <p className="text-xs text-muted-foreground italic">{entry.note}</p>}
              </li>
            ))}
        </ol>
      )}
    </div>
  )
}
