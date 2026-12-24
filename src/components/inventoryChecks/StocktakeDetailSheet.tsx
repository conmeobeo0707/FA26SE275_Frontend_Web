import type { ReactNode } from "react";

import { Banner } from "@/components/common/Banner";
import { StocktakeCountTable } from "@/components/inventoryChecks/StocktakeCountTable";
import {
  CancelStocktakeButton,
  ManagerStocktakeActions,
  StaffStocktakeActions,
} from "@/components/inventoryChecks/StocktakeFooterActions";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { TableRowsSkeleton } from "@/components/ui/skeleton-patterns";
import { useAuth } from "@/hooks/useAuth";
import type { StocktakeDetailState } from "@/hooks/useStocktakeDetail";
import { formatVnDateTime } from "@/lib/vnTime";
import { STATUS_TONE_CLASS } from "@/lib/statusStyles";
import { assigneeContact } from "@/lib/stocktakeAssignee";
import { STOCKTAKE_STATUS_LABEL, STOCKTAKE_STATUS_TONE } from "@/lib/stockNoteStatus";
import type { StocktakeAssignee } from "@/services/stocktakeService";
import type { ApiProduct } from "@/types";

interface StocktakeDetailSheetProps {
  stocktake: StocktakeDetailState;
  isManager: boolean;
  productsById: Map<string, ApiProduct>;
  assignees: StocktakeAssignee[];
  assigneesLoading: boolean;
}

/** Staff count lots here while ASSIGNED; the manager assigns, reviews and cancels. */
export function StocktakeDetailSheet({ stocktake, isManager, productsById, assignees, assigneesLoading }: StocktakeDetailSheetProps) {
  const { user } = useAuth();
  const { detail, loadingNote } = stocktake;

  /** BE name when sent; the signed-in user can always be named; otherwise a placeholder. */
  function personName(userId: string | null, name: string | null, missing: string) {
    if (!userId) return missing;
    if (name) return name;
    return user?.id === userId ? user.name : "Không rõ";
  }

  if (!detail) {
    // Opened from the list: show the row's code and status at once, the rest as a skeleton.
    return (
      <Sheet open={!!loadingNote} onOpenChange={(open) => !open && stocktake.close()}>
        <SheetContent className="overflow-y-auto sm:max-w-4xl" aria-busy="true">
          {loadingNote && (
            <>
              <SheetHeader className="pr-12">
                <div className="flex flex-wrap items-center gap-2">
                  <SheetTitle className="text-xl">{loadingNote.code}</SheetTitle>
                  <Badge className={STATUS_TONE_CLASS[STOCKTAKE_STATUS_TONE[loadingNote.status]]}>
                    {STOCKTAKE_STATUS_LABEL[loadingNote.status]}
                  </Badge>
                </div>
                <SheetDescription>Tạo lúc {formatVnDateTime(loadingNote.stocktakeDate)}</SheetDescription>
              </SheetHeader>
              <div className="flex flex-col gap-6 px-4" role="status" aria-label="Đang tải chi tiết phiếu kiểm kê">
                <Skeleton className="h-20 w-full rounded-lg" />
                <div className="flex flex-col gap-2">
                  <Skeleton className="h-5 w-48" />
                  <TableRowsSkeleton columns={["text", "text"]} rows={3} />
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    );
  }

  const { note } = detail;
  const canCount = !isManager && note.status === "ASSIGNED";
  // Before anything is counted the count columns would all be empty: show lot + system quantity only.
  const hasCounts = detail.products.some(({ lots }) => lots.some((lot) => lot.actualQuantity !== null));
  const compact = !canCount && !hasCounts && (note.status === "DRAFT" || note.status === "ASSIGNED");
  const handler = assignees.find((staff) => staff.userId === note.handleBy);
  // Rows with a difference or damaged goods are tinted (see StocktakeCountTable): say so once.
  const hasFlaggedLots = !compact && (canCount || detail.products.some(({ lots }) =>
    lots.some((lot) => (lot.diffQuantity ?? 0) !== 0 || (lot.damagedQuantity ?? 0) > 0)));

  return (
    <Sheet open onOpenChange={(open) => !open && stocktake.close()}>
      <SheetContent className="overflow-y-auto sm:max-w-4xl">
        <SheetHeader className="pr-12">
          <div className="flex flex-wrap items-center gap-2">
            <SheetTitle className="text-xl">{note.code}</SheetTitle>
            <Badge className={STATUS_TONE_CLASS[STOCKTAKE_STATUS_TONE[note.status]]}>{STOCKTAKE_STATUS_LABEL[note.status]}</Badge>
          </div>
          <SheetDescription>Tạo lúc {formatVnDateTime(note.stocktakeDate)}</SheetDescription>
        </SheetHeader>

        <div className="flex flex-col gap-6 px-4">
          <dl className="grid gap-x-6 gap-y-3 rounded-lg border bg-muted/30 p-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Nhân viên phụ trách">
              {personName(note.handleBy, note.handleByName, "Chưa phân công")}
              {handler && assigneeContact(handler) && (
                <span className="block text-xs font-normal text-muted-foreground">{assigneeContact(handler)}</span>
              )}
            </Field>
            <Field label="Người tạo">{personName(note.createdBy, note.createdByName, "—")}</Field>
            <Field label="Gửi kết quả">{note.countsSubmittedAt ? formatVnDateTime(note.countsSubmittedAt) : "Chưa gửi"}</Field>
            <Field label="Người duyệt">
              {note.reviewedAt ? (
                <>
                  {personName(note.reviewedBy, note.reviewedByName, "—")}
                  <span className="block text-xs font-normal text-muted-foreground">{formatVnDateTime(note.reviewedAt)}</span>
                </>
              ) : "Chưa duyệt"}
            </Field>
          </dl>

          {note.reviewReturnReason && note.status === "ASSIGNED" && (
            <Banner tone="warning">
              <span className="font-medium">Quản lý đã trả kết quả:</span> {note.reviewReturnReason}
            </Banner>
          )}
          {hasFlaggedLots && (
            <p className="text-xs text-muted-foreground">
              <span className="mr-1.5 inline-block size-2.5 rounded-sm bg-warning/20 align-middle" aria-hidden="true" />
              Dòng tô màu là lô có chênh lệch hoặc hàng hỏng.
            </p>
          )}
          <div>
            {detail.products.map(({ productId, lots }) => (
              <StocktakeCountTable
                key={productId}
                product={productsById.get(productId)}
                lots={lots}
                canCount={canCount}
                compact={compact}
                counts={stocktake.counts}
                disabled={stocktake.isSaving}
                onCountChange={stocktake.updateCount}
              />
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-3 px-4 empty:hidden">
          {stocktake.error && <Banner tone="danger">{stocktake.error}</Banner>}
          {note.reviewReturnReason && note.status !== "ASSIGNED" && (
            <Banner tone="info">Lần trả kết quả trước: {note.reviewReturnReason}</Banner>
          )}
          {note.status === "PENDING_DISPOSAL" && !detail.pendingDisposalCode && (
            <Banner tone="warning">
              {isManager
                ? "Đang chờ nhân viên phụ trách lập phiếu xuất hủy."
                : note.reviewedAt
                  ? "Kết quả kiểm kê đã duyệt. Lập phiếu xuất hủy cho hàng hỏng."
                  : "Lập phiếu xuất hủy phần thiếu theo quy trình của phiếu này."}
            </Banner>
          )}
          {detail.pendingDisposalCode && (
            <Banner tone="info">Phiếu xuất hủy {detail.pendingDisposalCode} đang được xử lý.</Banner>
          )}
        </div>
        <SheetFooter className="flex-row flex-wrap items-center justify-between gap-2 border-t">
          <div>{isManager && <CancelStocktakeButton detail={detail} stocktake={stocktake} />}</div>
          <div className="flex flex-wrap items-center justify-end gap-2">
            {isManager ? (
              <ManagerStocktakeActions detail={detail} stocktake={stocktake} assignees={assignees} assigneesLoading={assigneesLoading} />
            ) : (
              <StaffStocktakeActions detail={detail} stocktake={stocktake} />
            )}
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-4 sm:flex-col sm:justify-start sm:gap-0.5">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium sm:text-left">{children}</dd>
    </div>
  );
}
