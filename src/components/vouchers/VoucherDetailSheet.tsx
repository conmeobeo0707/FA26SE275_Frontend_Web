import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";

import { ErrorState } from "@/components/common/ErrorState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { getApiErrorMessage } from "@/lib/apiError";
import { formatDateTime, formatNumber, formatVND } from "@/lib/format";
import { STATUS_TONE_CLASS } from "@/lib/statusStyles";
import { cn } from "@/lib/utils";
import {
  distinctText,
  formatDiscount,
  VOUCHER_DISCOUNT_TYPE_LABEL,
  VOUCHER_STATUS_LABEL,
  VOUCHER_STATUS_TONE,
  voucherTimeHint,
  voucherUsagePercent,
} from "@/lib/voucher";
import { managerVoucherService } from "@/services/managerVoucherService";
import type { ApiVoucher } from "@/types";
import { VoucherUsageList } from "./VoucherUsageList";

interface VoucherDetailSheetProps {
  /** `null` closes the sheet. */
  voucherId: string | null;
  /** The row from the list, if it is on the current page: shown while the detail loads. */
  placeholder?: ApiVoucher;
  onClose: () => void;
  onEdit: (voucher: ApiVoucher) => void;
  onToggleStatus: (voucher: ApiVoucher) => void;
}

/** Everything about one voucher: conditions, time window, usage and its usage history. */
export function VoucherDetailSheet({ voucherId, placeholder, onClose, onEdit, onToggleStatus }: VoucherDetailSheetProps) {
  const detailQuery = useQuery({
    // Under the list's key prefix, so saving or switching the voucher reloads it too.
    queryKey: ["manager-vouchers", "detail", voucherId],
    queryFn: () => managerVoucherService.getById(voucherId!),
    enabled: Boolean(voucherId),
    placeholderData: placeholder?.id === voucherId ? placeholder : undefined,
  });
  const voucher = detailQuery.data;

  return (
    <Sheet open={Boolean(voucherId)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="overflow-y-auto sm:max-w-3xl">
        {voucher ? (
          <VoucherDetail voucher={voucher} onEdit={onEdit} onToggleStatus={onToggleStatus} />
        ) : detailQuery.error ? (
          <>
            <SheetHeader>
              <SheetTitle>Chi tiết voucher</SheetTitle>
              <SheetDescription className="sr-only">Không tải được voucher</SheetDescription>
            </SheetHeader>
            <ErrorState
              message={getApiErrorMessage(detailQuery.error, "Không tải được chi tiết voucher.")}
              onRetry={() => void detailQuery.refetch()}
            />
          </>
        ) : (
          <>
            <SheetHeader>
              <SheetTitle>Chi tiết voucher</SheetTitle>
              <SheetDescription className="sr-only">Đang tải</SheetDescription>
            </SheetHeader>
            <div className="flex flex-col gap-4 px-4">
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-40 w-full" />
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

function VoucherDetail({
  voucher,
  onEdit,
  onToggleStatus,
}: {
  voucher: ApiVoucher;
  onEdit: (voucher: ApiVoucher) => void;
  onToggleStatus: (voucher: ApiVoucher) => void;
}) {
  const name = distinctText(voucher.name, voucher.code);
  const description = distinctText(voucher.description, voucher.name);
  const hint = voucherTimeHint(voucher);
  const isExpired = voucher.displayStatus === "EXPIRED";

  return (
    <>
      <SheetHeader className="pr-12">
        <div className="flex flex-wrap items-center gap-2">
          <SheetTitle className="font-mono text-xl">{voucher.code}</SheetTitle>
          <Badge className={STATUS_TONE_CLASS[VOUCHER_STATUS_TONE[voucher.displayStatus]]}>
            {VOUCHER_STATUS_LABEL[voucher.displayStatus]}
          </Badge>
        </div>
        <SheetDescription>{name ?? voucher.name}</SheetDescription>
      </SheetHeader>

      <div className="flex flex-col gap-6 px-4 pb-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <Highlight label="Ưu đãi">
            <p className="text-2xl font-semibold">{formatDiscount(voucher)}</p>
            <p className="text-xs text-muted-foreground">{VOUCHER_DISCOUNT_TYPE_LABEL[voucher.discountType]}</p>
          </Highlight>
          <Highlight label="Lượt sử dụng">
            <p className="text-2xl font-semibold tabular-nums">
              {formatNumber(voucher.usedQuantity)}
              <span className="text-base font-normal text-muted-foreground"> / {formatNumber(voucher.totalQuantity)}</span>
            </p>
            <Progress value={voucherUsagePercent(voucher)} className="mt-1 h-1.5" aria-label="Tỷ lệ lượt đã dùng" />
            <p className="mt-1 text-xs text-muted-foreground">Còn {formatNumber(voucher.remainingQuantity)} lượt</p>
          </Highlight>
          <Highlight label="Thời hạn">
            <p
              className={cn(
                "text-lg font-semibold",
                hint.phase === "after" && "text-muted-foreground",
                hint.phase === "before" && "text-warning",
              )}
            >
              {hint.text}
            </p>
            <p className="text-xs text-muted-foreground">Đến {formatDateTime(voucher.endDate)}</p>
          </Highlight>
        </div>

        <Section title="Điều kiện áp dụng">
          <Field label="Hình thức">{VOUCHER_DISCOUNT_TYPE_LABEL[voucher.discountType]}</Field>
          <Field label="Mức giảm">{formatDiscount(voucher)}</Field>
          {voucher.discountType === "PERCENT" && (
            <Field label="Giảm tối đa">
              {voucher.maxDiscountAmount != null ? formatVND(voucher.maxDiscountAmount) : "Không giới hạn"}
            </Field>
          )}
          <Field label="Đơn tối thiểu">
            {voucher.minOrderValue ? formatVND(voucher.minOrderValue) : "Không yêu cầu"}
          </Field>
          <Field label="Mỗi khách dùng tối đa">{formatNumber(voucher.maxUsagePerCustomer)} lượt</Field>
          <Field label="Tổng số lượt">{formatNumber(voucher.totalQuantity)} lượt</Field>
        </Section>

        <Section title="Thời gian áp dụng">
          <Field label="Bắt đầu">{formatDateTime(voucher.startDate)}</Field>
          <Field label="Kết thúc">{formatDateTime(voucher.endDate)}</Field>
        </Section>

        {description && (
          <Section title="Mô tả" columns={1}>
            <p className="whitespace-pre-wrap break-words text-sm">{description}</p>
          </Section>
        )}

        <Section title="Thông tin khác">
          <Field label="Người tạo">{voucher.createdBy?.fullName ?? "—"}</Field>
          <Field label="Ngày tạo">{formatDateTime(voucher.createdAt) || "—"}</Field>
          <Field label="Cập nhật lần cuối">{formatDateTime(voucher.updatedAt) || "—"}</Field>
          <Field label="Bật/tắt">{voucher.status === "ACTIVE" ? "Đang bật" : "Đã tắt"}</Field>
        </Section>

        <Separator />

        <section className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold">Lịch sử sử dụng</h3>
          <VoucherUsageList key={voucher.id} voucherId={voucher.id} />
        </section>
      </div>

      <SheetFooter className="sticky bottom-0 flex-row justify-end border-t bg-background">
        <Button variant="outline" onClick={() => onEdit(voucher)}>
          Sửa
        </Button>
        <Button
          variant={voucher.status === "ACTIVE" ? "destructive" : "default"}
          disabled={isExpired}
          title={isExpired ? "Voucher đã hết hạn" : undefined}
          onClick={() => onToggleStatus(voucher)}
        >
          {voucher.status === "ACTIVE" ? "Tắt voucher" : "Bật voucher"}
        </Button>
      </SheetFooter>
    </>
  );
}

function Highlight({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="rounded-lg border bg-muted/30 p-3">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <div className="mt-1">{children}</div>
    </div>
  );
}

function Section({ title, columns = 2, children }: { title: string; columns?: 1 | 2; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-sm font-semibold">{title}</h3>
      {columns === 1 ? children : <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">{children}</dl>}
    </section>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-4 border-b border-dashed pb-2 sm:flex-col sm:justify-start sm:gap-0.5 sm:border-0 sm:pb-0">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium sm:text-left">{children}</dd>
    </div>
  );
}
