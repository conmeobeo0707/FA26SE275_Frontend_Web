import { History, TicketPercent } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { TableRowsSkeleton } from "@/components/ui/skeleton-patterns";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getApiErrorMessage } from "@/lib/apiError";
import { formatDateTime, formatVND } from "@/lib/format";
import { STATUS_TONE_CLASS } from "@/lib/statusStyles";
import { formatDiscount, VOUCHER_STATUS_LABEL, VOUCHER_STATUS_TONE } from "@/lib/voucher";
import type { ApiVoucher } from "@/types";

interface VoucherTableProps {
  vouchers: ApiVoucher[];
  isLoading: boolean;
  /** Load error, if any; shown with a retry button. */
  error: unknown;
  onRetry: () => void;
  onViewUsages: (voucher: ApiVoucher) => void;
  onEdit: (voucher: ApiVoucher) => void;
  onToggleStatus: (voucher: ApiVoucher) => void;
}

export function VoucherTable({ vouchers, isLoading, error, onRetry, onViewUsages, onEdit, onToggleStatus }: VoucherTableProps) {
  return (
    <Card>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mã voucher</TableHead>
                <TableHead>Tên</TableHead>
                <TableHead>Ưu đãi</TableHead>
                <TableHead>Lượt sử dụng</TableHead>
                <TableHead>Thời gian áp dụng</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={7} className="p-0">
                    <TableRowsSkeleton columns={["text", "text", "text", "text", "badge", "text", "actions"]} />
                  </TableCell>
                </TableRow>
              ) : error ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-12 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <p role="alert" className="text-sm text-destructive">
                        {getApiErrorMessage(error, "Không tải được danh sách voucher.")}
                      </p>
                      <Button variant="outline" size="sm" onClick={onRetry}>
                        Thử lại
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ) : vouchers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-12 text-center">
                    <div className="flex flex-col items-center gap-2 text-muted-foreground">
                      <TicketPercent aria-hidden="true" className="size-8" />
                      <p>Chưa có voucher phù hợp.</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                vouchers.map((voucher) => (
                  <TableRow key={voucher.id}>
                    <TableCell className="whitespace-nowrap font-mono font-semibold">
                      {voucher.code}
                    </TableCell>
                    <TableCell className="min-w-40">
                      <p className="font-medium">{voucher.name}</p>
                      {voucher.description && (
                        <p className="line-clamp-2 text-xs text-muted-foreground">
                          {voucher.description}
                        </p>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <p className="font-medium">{formatDiscount(voucher)}</p>
                      {voucher.maxDiscountAmount != null && (
                        <p className="text-xs text-muted-foreground">
                          Tối đa {formatVND(voucher.maxDiscountAmount)}
                        </p>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap tabular-nums">
                      {voucher.usedQuantity.toLocaleString("vi-VN")} /{" "}
                      {voucher.totalQuantity.toLocaleString("vi-VN")}
                      <p className="text-xs text-muted-foreground">
                        Còn {voucher.remainingQuantity.toLocaleString("vi-VN")}
                      </p>
                    </TableCell>
                    <TableCell className="min-w-44 whitespace-nowrap text-sm">
                      <p>{formatDateTime(voucher.startDate)}</p>
                      <p className="text-muted-foreground">{formatDateTime(voucher.endDate)}</p>
                    </TableCell>
                    <TableCell>
                      <Badge className={STATUS_TONE_CLASS[VOUCHER_STATUS_TONE[voucher.displayStatus]]}>
                        {VOUCHER_STATUS_LABEL[voucher.displayStatus]}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          aria-label={`Xem lịch sử sử dụng ${voucher.code}`}
                          onClick={() => onViewUsages(voucher)}
                        >
                          <History aria-hidden="true" className="size-4 sm:mr-1" />
                          <span className="sr-only sm:not-sr-only">Lịch sử</span>
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => onEdit(voucher)}>
                          Sửa
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={voucher.displayStatus === "EXPIRED"}
                          title={voucher.displayStatus === "EXPIRED" ? "Voucher đã hết hạn" : undefined}
                          onClick={() => onToggleStatus(voucher)}
                        >
                          {voucher.status === "ACTIVE" ? "Tắt" : "Bật"}
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
