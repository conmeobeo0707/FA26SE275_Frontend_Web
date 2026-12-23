import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { DataPagination } from "@/components/common/DataPagination";
import { TableEmptyRow } from "@/components/common/EmptyState";
import { TableErrorRow } from "@/components/common/ErrorState";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { TableRowsSkeleton } from "@/components/ui/skeleton-patterns";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getApiErrorMessage } from "@/lib/apiError";
import { formatDateTime, formatVND } from "@/lib/format";
import { LIST_PAGE_SIZE } from "@/lib/pagination";
import { STATUS_TONE_CLASS } from "@/lib/statusStyles";
import { managerVoucherService } from "@/services/managerVoucherService";
import type { ApiVoucher } from "@/types";

interface VoucherUsageDialogProps {
  /** `null` closes the dialog. */
  voucher: ApiVoucher | null;
  onClose: () => void;
}

/** Who used a voucher, on which order, and whether the use was refunded. */
export function VoucherUsageDialog({ voucher, onClose }: VoucherUsageDialogProps) {
  const [page, setPage] = useState(0);

  const usageQuery = useQuery({
    queryKey: ["manager-voucher-usages", voucher?.id, page],
    queryFn: () => managerVoucherService.getUsages(voucher!.id, page, LIST_PAGE_SIZE),
    enabled: Boolean(voucher),
  });

  function close() {
    setPage(0);
    onClose();
  }

  return (
    <Dialog open={Boolean(voucher)} onOpenChange={(open) => !open && close()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>Lịch sử sử dụng voucher</DialogTitle>
          <DialogDescription>
            {voucher ? `${voucher.code} · ${voucher.name}` : ""}
          </DialogDescription>
        </DialogHeader>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Khách hàng</TableHead>
                <TableHead>Đơn hàng</TableHead>
                <TableHead>Số tiền giảm</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead>Đã sử dụng</TableHead>
                <TableHead>Hoàn lượt</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {usageQuery.isPending ? (
                <TableRow>
                  <TableCell colSpan={6} className="p-0">
                    <TableRowsSkeleton columns={["text", "text", "text", "text", "text", "text"]} rows={3} />
                  </TableCell>
                </TableRow>
              ) : usageQuery.error ? (
                <TableErrorRow
                  colSpan={6}
                  compact
                  message={getApiErrorMessage(usageQuery.error, "Không tải được lịch sử sử dụng.")}
                  onRetry={() => void usageQuery.refetch()}
                />
              ) : usageQuery.data?.content.length ? (
                usageQuery.data.content.map((usage) => (
                  <TableRow key={usage.id}>
                    <TableCell>{usage.customerName}</TableCell>
                    <TableCell className="font-mono text-xs">{usage.orderCode}</TableCell>
                    <TableCell className="whitespace-nowrap font-medium">{formatVND(usage.discountAmount)}</TableCell>
                    <TableCell>
                      <Badge className={STATUS_TONE_CLASS[usage.status === "USED" ? "success" : "neutral"]}>
                        {usage.status === "USED" ? "Đã dùng" : "Đã hoàn"}
                      </Badge>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{formatDateTime(usage.usedAt)}</TableCell>
                    <TableCell className="whitespace-nowrap">
                      {usage.refundedAt ? formatDateTime(usage.refundedAt) : "—"}
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableEmptyRow colSpan={6} compact title="Voucher chưa có lượt sử dụng." />
              )}
            </TableBody>
          </Table>
        </div>
        {!usageQuery.isPending && !usageQuery.error && (usageQuery.data?.totalPages ?? 0) > 1 && (
          <DataPagination page={page + 1} totalPages={usageQuery.data?.totalPages ?? 0} onPageChange={(p) => setPage(p - 1)} />
        )}
      </DialogContent>
    </Dialog>
  );
}
