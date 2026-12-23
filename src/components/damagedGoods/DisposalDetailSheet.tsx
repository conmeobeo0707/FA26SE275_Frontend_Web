import { formatVnDateTime } from "@/lib/vnTime";
import { useMemo } from "react";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useAuth } from "@/hooks/useAuth";
import type { DisposalDetailState } from "@/hooks/useDisposalDetail";
import { useLotCodes } from "@/hooks/useLotCodes";
import { disposalDescription, disposalStatus } from "@/lib/disposal";
import { formatVND } from "@/lib/format";
import type { ApiProduct } from "@/types";

interface DisposalDetailSheetProps {
  disposal: DisposalDetailState;
  productById: Map<string, ApiProduct>;
}

/** Manager approves or rejects a pending note here; then one staff member starts and completes the disposal. */
export function DisposalDetailSheet({ disposal, productById }: DisposalDetailSheetProps) {
  const { user } = useAuth();
  const { detail, isSaving, requestAction } = disposal;
  const detailProductIds = useMemo(() => [...new Set(detail?.items.map((item) => item.productId))], [detail?.items]);
  const lotCodes = useLotCodes(detailProductIds);
  const disposalInfo = detail ? disposalDescription(detail.note) : null;

  return (
    <Sheet open={!!detail} onOpenChange={(open) => !open && disposal.close()}>
      <SheetContent className="sm:max-w-3xl overflow-y-auto">
        {detail && (
          <>
            <SheetHeader>
              <SheetTitle>{detail.note.code}</SheetTitle>
              <SheetDescription>
                {disposalStatus(detail.note)}
              </SheetDescription>
            </SheetHeader>
            <div className="px-4">
              <dl className="mb-4 grid gap-3 text-sm sm:grid-cols-2">
                <div><dt className="font-medium">Lý do xuất hủy</dt><dd>{disposalInfo?.reason || "—"}</dd></div>
                <div><dt className="font-medium">Ngày lập</dt><dd>{formatVnDateTime(detail.note.createdAt)}</dd></div>
                <div className="sm:col-span-2"><dt className="font-medium">Ghi chú</dt><dd className="whitespace-pre-wrap break-words">{disposalInfo?.memo || "—"}</dd></div>
                {detail.note.stocktakeNoteId && <div><dt>Phiếu kiểm kho</dt><dd>{detail.note.note}</dd></div>}
                <div><dt>Người lập</dt><dd>{detail.createdByName ?? (detail.note.createdBy ? "Không rõ người lập" : "—")}</dd></div>
                <div><dt>Người duyệt</dt><dd>{detail.approvedByName ?? (detail.note.approvedBy ? "Không rõ người duyệt" : "—")}</dd></div>
                {detail.note.approvedAt && <div><dt>Thời điểm duyệt</dt><dd>{formatVnDateTime(detail.note.approvedAt)}</dd></div>}
                {detail.note.startedAt && <div><dt>Bắt đầu hủy</dt><dd>{formatVnDateTime(detail.note.startedAt)}</dd></div>}
                {detail.note.completedAt && <div><dt>Hoàn tất hủy</dt><dd>{formatVnDateTime(detail.note.completedAt)}</dd></div>}
                {detail.note.rejectionReason && <div><dt>Lý do từ chối</dt><dd>{detail.note.rejectionReason}</dd></div>}
              </dl>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Sản phẩm</TableHead>
                    <TableHead>Mã lô</TableHead>
                    <TableHead className="text-right">Số lượng</TableHead>
                    <TableHead className="text-right">Giá vốn/đv</TableHead>
                    <TableHead className="text-right">Thành tiền</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {detail.items.map((item) => (
                    <TableRow key={item.itemId}>
                      <TableCell>
                        {productById.get(item.productId)?.name ?? "Không rõ sản phẩm"}
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {item.lotId ? lotCodes.get(item.lotId) ?? "—" : "—"}
                      </TableCell>
                      <TableCell>
                        {item.quantity} {productById.get(item.productId)?.units.find((unit) => unit.unitId === item.unitId)?.unitName}
                      </TableCell>
                      <TableCell className="text-right">{formatVND(item.unitPrice)}</TableCell>
                      <TableCell className="text-right">{formatVND(item.totalPrice)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <p className="mt-4">
                {detail.note.status === "PENDING" ? "Tổng giá vốn dự kiến" : "Tổng giá vốn"}: <strong>{formatVND(detail.note.totalCost)}</strong>
              </p>
            </div>
            {user?.role === "MANAGER" && detail.note.status === "PENDING" && !detail.note.approvedAt && (
              <SheetFooter className="flex-row items-center justify-between border-t">
                <Button
                  variant="outline"
                  className="border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
                  disabled={isSaving}
                  onClick={() => requestAction(detail.note, "cancel")}
                >
                  Từ chối phiếu
                </Button>
                <Button disabled={isSaving} onClick={() => requestAction(detail.note, "approve")}>
                  Duyệt phiếu
                </Button>
              </SheetFooter>
            )}
            {user?.role === "STAFF" && detail.note.status === "PENDING" && detail.note.approvedAt &&
              (!detail.note.startedAt || detail.note.startedBy === user.id) && (
              <SheetFooter className="flex-row justify-end border-t">
                <Button disabled={isSaving} onClick={() => requestAction(detail.note, detail.note.startedAt ? "complete" : "start")}>
                  {detail.note.startedAt ? "Xác nhận đã hủy" : "Bắt đầu hủy"}
                </Button>
              </SheetFooter>
            )}
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
