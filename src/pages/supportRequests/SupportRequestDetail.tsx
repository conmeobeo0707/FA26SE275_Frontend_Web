import type { ReactNode } from "react"
import { Link } from "react-router-dom"
import { AlertTriangle, Copy, Info } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { LinesSkeleton } from "@/components/ui/skeleton-patterns"
import { ROUTES } from "@/config/routes"
import { copyToClipboard } from "@/lib/clipboard"
import { formatDateTime, formatVND } from "@/lib/format"
import { ORDER_STATUS_LABEL, ORDER_STATUS_TONE } from "@/lib/orderStatus"
import { STATUS_TONE_CLASS } from "@/lib/statusStyles"
import { REPLACEMENT_CAUSE_LABEL } from "@/lib/supportRequestStatus"
import { cn } from "@/lib/utils"
import { ApiSupportRequestStatus } from "@/types"
import type { ApiOrder, ApiSupportRequest } from "@/types"

const UNKNOWN_MANAGER = "Manager không xác định"

const orderLink = (orderId: string) => `${ROUTES.MANAGER.orders}?order=${encodeURIComponent(orderId)}`

interface SupportRequestDetailProps {
  request: ApiSupportRequest
  /** `undefined` while loading, `null` when it couldn't be loaded. */
  order: ApiOrder | null | undefined
  currentUserId?: string
  /** `false` only when it is known that no REFUND expense category exists. */
  hasRefundCategory: boolean
}

/** Body of the request sheet: who and which order, what was asked, how it was handled. */
export function SupportRequestDetail({ request, order, currentUserId, hasRefundCategory }: SupportRequestDetailProps) {
  const isInProgress = request.status === ApiSupportRequestStatus.InProgress
  const isMine = !!request.claimedBy && request.claimedBy.id === currentUserId
  const items = request.items ?? []
  const evidenceUrls = request.evidenceUrls ?? []

  return (
    <>
      {isInProgress && !isMine && (
        <Banner tone="info">
          Yêu cầu do {request.claimedBy?.fullName ?? UNKNOWN_MANAGER} phụ trách. Bạn chỉ có thể xem.
        </Banner>
      )}
      {isInProgress && isMine && request.type === "REFUND" && !hasRefundCategory && (
        <Banner tone="warning">
          Chưa có danh mục phiếu chi loại “Hoàn tiền” nên chưa xác nhận được.{" "}
          <Link className="font-medium underline underline-offset-4" to={`${ROUTES.MANAGER.expenseVouchers}?tab=categories`}>
            Tạo danh mục
          </Link>{" "}
          trước rồi hãy chuyển khoản.
        </Banner>
      )}
      {/* The BE puts the request back here when its replacement order is cancelled, keeping the cause. */}
      {isInProgress && request.cause && !request.replacementOrderId && (
        <Banner tone="warning">Đơn giao bù trước đó đã bị hủy. Hãy tạo lại đơn giao bù hoặc từ chối yêu cầu.</Banner>
      )}

      <Section title="Đơn hàng">
        {order === undefined ? (
          <LinesSkeleton lines={3} />
        ) : (
          <div className="flex flex-col gap-1 rounded-lg border p-3 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Link className="font-medium text-primary underline-offset-4 hover:underline" to={orderLink(request.orderId)}>
                {order ? `Đơn ${order.code}` : "Mở đơn hàng"}
              </Link>
              {order && <Badge className={STATUS_TONE_CLASS[ORDER_STATUS_TONE[order.status]]}>{ORDER_STATUS_LABEL[order.status]}</Badge>}
            </div>
            {order ? (
              <>
                <p>
                  {order.receiverName} · {order.receiverPhone}
                </p>
                <p className="text-muted-foreground">{order.fullAddress}</p>
                <p className="text-muted-foreground">
                  Tổng đơn {formatVND(order.total)} · Đặt lúc {formatDateTime(order.createdAt)}
                </p>
              </>
            ) : (
              <p className="text-muted-foreground">Không tải được thông tin đơn hàng.</p>
            )}
          </div>
        )}
      </Section>

      {request.type === "REFUND" ? (
        <Section title="Thông tin chuyển khoản">
          <dl className="flex flex-col divide-y rounded-lg border px-3 text-sm">
            <CopyRow label="Ngân hàng" value={request.bankName} copyLabel="tên ngân hàng" />
            <CopyRow label="Số tài khoản" value={request.accountNumber} copyLabel="số tài khoản" />
            <CopyRow label="Chủ tài khoản" value={request.accountHolder} copyLabel="tên chủ tài khoản" />
            <CopyRow
              label="Số tiền"
              value={request.refundAmount === null ? null : formatVND(request.refundAmount)}
              // Banking apps want plain digits.
              copyValue={request.refundAmount === null ? undefined : String(Math.round(request.refundAmount))}
              copyLabel="số tiền"
            />
            {order && <CopyRow label="Nội dung" value={`Hoan tien ${order.code}`} copyLabel="nội dung chuyển khoản" />}
          </dl>
        </Section>
      ) : (
        <>
          {items.length > 0 && (
            <Section title="Sản phẩm khách báo thiếu">
              <ul className="flex flex-col divide-y rounded-lg border px-3 text-sm">
                {items.map((missing) => {
                  const item = order?.items.find((i) => i.id === missing.orderItemId)
                  return (
                    <li key={missing.orderItemId} className="flex items-center justify-between gap-3 py-2">
                      <span className="min-w-0">
                        <span className="font-medium">{item?.productName ?? "Sản phẩm trong đơn"}</span>
                        {item && <span className="text-muted-foreground"> · {item.unitName}</span>}
                      </span>
                      <span className="shrink-0 tabular-nums">
                        Thiếu {missing.quantity}
                        {item && <span className="text-muted-foreground"> / {item.quantity}</span>}
                      </span>
                    </li>
                  )
                })}
              </ul>
            </Section>
          )}
          {request.description && (
            <Section title="Mô tả của khách">
              <Quote>{request.description}</Quote>
            </Section>
          )}
          {evidenceUrls.length > 0 && (
            <Section title={`Ảnh khách gửi (${evidenceUrls.length})`}>
              <div className="flex flex-wrap gap-2">
                {evidenceUrls.map((url, i) => (
                  <ImageThumb key={url} url={url} alt={`Ảnh khách gửi ${i + 1}`} />
                ))}
              </div>
            </Section>
          )}
        </>
      )}

      <Separator />
      <Section title="Xử lý">
        <ProcessTimeline request={request} currentUserId={currentUserId} />
      </Section>
    </>
  )
}

function ProcessTimeline({ request, currentUserId }: { request: ApiSupportRequest; currentUserId?: string }) {
  const steps: { key: string; dot: string; title: string; time?: string | null; body?: ReactNode }[] = [
    { key: "sent", dot: "bg-muted-foreground/40", title: "Khách gửi yêu cầu", time: request.createdAt },
  ]
  if (request.claimedBy) {
    const name = request.claimedBy.id === currentUserId ? "Bạn" : (request.claimedBy.fullName ?? UNKNOWN_MANAGER)
    steps.push({ key: "claimed", dot: "bg-primary", title: `${name} nhận xử lý`, time: request.claimedAt })
  }
  if (request.status === ApiSupportRequestStatus.Pending) {
    steps.push({ key: "end", dot: "bg-warning", title: "Đang chờ tiếp nhận" })
  } else if (request.status === ApiSupportRequestStatus.Rejected) {
    steps.push({
      key: "end",
      dot: "bg-destructive",
      title: "Đã từ chối",
      time: request.resolvedAt,
      body: request.rejectReason && <p className="text-destructive">Lý do: {request.rejectReason}</p>,
    })
  } else if (request.status === ApiSupportRequestStatus.Completed) {
    steps.push({
      key: "end",
      dot: "bg-success",
      title: request.type === "REFUND" ? "Đã hoàn tiền" : request.replacementOrderId ? "Đã tạo đơn giao bù" : "Đã phản hồi khách",
      time: request.resolvedAt,
      body: (
        <>
          {request.proofImageUrl && <ImageThumb url={request.proofImageUrl} alt="Ảnh chuyển khoản" />}
          {request.responseText && <Quote>{request.responseText}</Quote>}
          {request.replacementOrderId && (
            <p>
              {request.cause && <span className="text-muted-foreground">Nguyên nhân: {REPLACEMENT_CAUSE_LABEL[request.cause]} · </span>}
              <Link
                className="font-medium text-primary underline-offset-4 hover:underline"
                to={orderLink(request.replacementOrderId)}
              >
                Xem đơn giao bù
              </Link>
            </p>
          )}
        </>
      ),
    })
  }

  return (
    <ol className="flex flex-col">
      {steps.map((step, i) => (
        <li key={step.key} className="relative flex gap-3 pb-4 last:pb-0">
          {i < steps.length - 1 && <span className="absolute top-3 left-[5px] h-full w-px bg-border" aria-hidden />}
          <span className={cn("relative mt-1.5 size-[11px] shrink-0 rounded-full ring-2 ring-background", step.dot)} />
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

function CopyRow({
  label,
  value,
  copyValue,
  copyLabel,
}: {
  label: string
  value: string | null
  /** Copied instead of `value` when the displayed text is formatted. */
  copyValue?: string
  copyLabel: string
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-1.5">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className="flex min-w-0 items-center gap-1 font-medium">
        <span className="min-w-0 break-words text-right">{value ?? "—"}</span>
        {value && (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Sao chép ${copyLabel}`}
            title={`Sao chép ${copyLabel}`}
            onClick={() => void copyToClipboard(copyValue ?? value, copyLabel)}
          >
            <Copy className="size-3.5" />
          </Button>
        )}
      </dd>
    </div>
  )
}

function ImageThumb({ url, alt }: { url: string; alt: string }) {
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" title="Xem ảnh gốc" className="block size-24 overflow-hidden rounded-md border bg-muted">
      <img src={url} alt={alt} loading="lazy" className="size-full object-cover" />
    </a>
  )
}

function Quote({ children }: { children: ReactNode }) {
  return (
    <blockquote className="border-l-2 border-primary/40 pl-3 text-sm break-words whitespace-pre-wrap text-muted-foreground">
      {children}
    </blockquote>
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
      <Icon className="mt-0.5 size-4 shrink-0" />
      <p>{children}</p>
    </div>
  )
}
