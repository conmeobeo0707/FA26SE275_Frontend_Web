import { TicketPercent } from "lucide-react";
import { TableEmptyRow } from "@/components/common/EmptyState";
import { TableErrorRow } from "@/components/common/ErrorState";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { TableRowsSkeleton } from "@/components/ui/skeleton-patterns";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getApiErrorMessage } from "@/lib/apiError";
import { formatDateTime, formatNumber, formatVND } from "@/lib/format";
import { STATUS_TONE_CLASS } from "@/lib/statusStyles";
import {
  distinctText,
  formatDiscount,
  VOUCHER_STATUS_LABEL,
  VOUCHER_STATUS_TONE,
  voucherTimeHint,
  voucherUsagePercent,
} from "@/lib/voucher";
import type { ApiVoucher } from "@/types";

interface VoucherTableProps {
  vouchers: ApiVoucher[];
  isLoading: boolean;
  /** Load error, if any; shown with a retry button. */
  error: unknown;
  onRetry: () => void;
  onView: (voucher: ApiVoucher) => void;
  onEdit: (voucher: ApiVoucher) => void;
  onToggleStatus: (voucher: ApiVoucher) => void;
}

const COLUMN_COUNT = 7;

export function VoucherTable({ vouchers, isLoading, error, onRetry, onView, onEdit, onToggleStatus }: VoucherTableProps) {
  const now = new Date();

  return (
    <Card>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Voucher</TableHead>
                <TableHead>Ưu đãi</TableHead>
                <TableHead>Lượt dùng</TableHead>
                <TableHead>Bắt đầu</TableHead>
                <TableHead>Kết thúc</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={COLUMN_COUNT} className="p-0">
                    <TableRowsSkeleton columns={["text", "text", "text", "text", "text", "badge", "actions"]} />
                  </TableCell>
                </TableRow>
              ) : error ? (
                <TableErrorRow
                  colSpan={COLUMN_COUNT}
                  message={getApiErrorMessage(error, "Không tải được danh sách voucher.")}
                  onRetry={onRetry}
                />
              ) : vouchers.length === 0 ? (
                <TableEmptyRow colSpan={COLUMN_COUNT} icon={TicketPercent} title="Chưa có voucher phù hợp." />
              ) : (
                vouchers.map((voucher) => {
                  // At most two lines per cell, like the other list tables; the rest is in the detail sheet.
                  const subtitle =
                    distinctText(voucher.name, voucher.code) ?? distinctText(voucher.description, voucher.code);
                  const hint = voucherTimeHint(voucher, now);
                  const isExpired = voucher.displayStatus === "EXPIRED";

                  return (
                    <TableRow key={voucher.id}>
                      <TableCell className="min-w-40">
                        <button
                          type="button"
                          className="font-mono font-semibold hover:underline"
                          onClick={() => onView(voucher)}
                        >
                          {voucher.code}
                        </button>
                        {subtitle && (
                          // Width on the inner block: auto-layout tables ignore max-width on <td>.
                          <p className="max-w-56 truncate text-sm text-muted-foreground xl:max-w-72" title={subtitle}>
                            {subtitle}
                          </p>
                        )}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <p className="font-semibold">{formatDiscount(voucher)}</p>
                        {voucher.discountType === "PERCENT" && voucher.maxDiscountAmount != null ? (
                          <p className="text-xs text-muted-foreground">Tối đa {formatVND(voucher.maxDiscountAmount)}</p>
                        ) : voucher.minOrderValue ? (
                          <p className="text-xs text-muted-foreground">Đơn từ {formatVND(voucher.minOrderValue)}</p>
                        ) : null}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <p className="tabular-nums">
                          {formatNumber(voucher.usedQuantity)} / {formatNumber(voucher.totalQuantity)}
                          <span className="text-xs text-muted-foreground"> · còn {formatNumber(voucher.remainingQuantity)}</span>
                        </p>
                        <Progress
                          value={voucherUsagePercent(voucher)}
                          className="mt-1.5 h-1.5 w-24"
                          aria-label={`Đã dùng ${voucher.usedQuantity} trên ${voucher.totalQuantity} lượt`}
                        />
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm">
                        <p className="tabular-nums">{formatDateTime(voucher.startDate)}</p>
                        {hint.phase === "before" && <p className="text-xs text-warning">{hint.text}</p>}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm">
                        <p className="tabular-nums">{formatDateTime(voucher.endDate)}</p>
                        {/* Only while running: an ended voucher already says so in its status badge. */}
                        {hint.phase === "during" && <p className="text-xs text-success">{hint.text}</p>}
                      </TableCell>
                      <TableCell>
                        <Badge className={STATUS_TONE_CLASS[VOUCHER_STATUS_TONE[voucher.displayStatus]]}>
                          {VOUCHER_STATUS_LABEL[voucher.displayStatus]}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="sm" onClick={() => onView(voucher)}>
                            Xem
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => onEdit(voucher)}>
                            Sửa
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={isExpired}
                            title={isExpired ? "Voucher đã hết hạn" : undefined}
                            onClick={() => onToggleStatus(voucher)}
                          >
                            {voucher.status === "ACTIVE" ? "Tắt" : "Bật"}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
