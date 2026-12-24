import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { DataPagination } from "@/components/common/DataPagination";
import { TableEmptyRow } from "@/components/common/EmptyState";
import { TableErrorRow } from "@/components/common/ErrorState";
import { Badge } from "@/components/ui/badge";
import { TableRowsSkeleton } from "@/components/ui/skeleton-patterns";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getApiErrorMessage } from "@/lib/apiError";
import { formatDateTime, formatVND } from "@/lib/format";
import { LIST_PAGE_SIZE } from "@/lib/pagination";
import { STATUS_TONE_CLASS } from "@/lib/statusStyles";
import { managerVoucherService } from "@/services/managerVoucherService";

/** Who used a voucher, on which order, and whether the use was refunded. Remount (`key`) to go back to page 1. */
export function VoucherUsageList({ voucherId }: { voucherId: string }) {
  const [page, setPage] = useState(0);

  const usageQuery = useQuery({
    queryKey: ["manager-voucher-usages", voucherId, page],
    queryFn: () => managerVoucherService.getUsages(voucherId, page, LIST_PAGE_SIZE),
  });

  const totalPages = usageQuery.data?.totalPages ?? 0;

  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-x-auto rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Khách hàng</TableHead>
              <TableHead>Đơn hàng</TableHead>
              <TableHead className="text-right">Số tiền giảm</TableHead>
              <TableHead>Trạng thái</TableHead>
              <TableHead>Đã sử dụng</TableHead>
              <TableHead>Hoàn lượt</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {usageQuery.isPending ? (
              <TableRow>
                <TableCell colSpan={6} className="p-0">
                  <TableRowsSkeleton columns={["text", "text", "text", "badge", "text", "text"]} rows={3} />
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
                  <TableCell className="whitespace-nowrap text-right font-medium tabular-nums">
                    {formatVND(usage.discountAmount)}
                  </TableCell>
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
      {!usageQuery.isPending && !usageQuery.error && totalPages > 1 && (
        <DataPagination page={page + 1} totalPages={totalPages} onPageChange={(p) => setPage(p - 1)} />
      )}
    </div>
  );
}
