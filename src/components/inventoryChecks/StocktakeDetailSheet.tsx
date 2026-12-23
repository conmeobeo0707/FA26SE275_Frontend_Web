import { formatVnDateTime } from "@/lib/vnTime";
import { useMemo } from "react";

import { StocktakeCountTable } from "@/components/inventoryChecks/StocktakeCountTable";
import {
  CancelStocktakeButton,
  ManagerStocktakeActions,
  StaffStocktakeActions,
} from "@/components/inventoryChecks/StocktakeFooterActions";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useLotCodes } from "@/hooks/useLotCodes";
import type { StocktakeDetailState } from "@/hooks/useStocktakeDetail";
import { STOCKTAKE_STATUS_LABEL } from "@/lib/stockNoteStatus";
import type { StocktakeAssignee } from "@/services/stocktakeService";
import type { ApiProduct } from "@/types";

interface StocktakeDetailSheetProps {
  stocktake: StocktakeDetailState;
  isManager: boolean;
  productsById: Map<string, ApiProduct>;
  assignees: StocktakeAssignee[];
  error: string | null;
}

/** Staff count lots here while ASSIGNED; the manager assigns, reviews and cancels. */
export function StocktakeDetailSheet({ stocktake, isManager, productsById, assignees, error }: StocktakeDetailSheetProps) {
  const { detail } = stocktake;
  const detailProductIds = useMemo(() => detail?.products.map((product) => product.productId) ?? [], [detail?.products]);
  const lotCodes = useLotCodes(detailProductIds);

  return (
    <Sheet open={!!detail} onOpenChange={(open) => !open && stocktake.close()}>
      <SheetContent className="sm:max-w-4xl overflow-y-auto">
        {detail && (
          <>
            <SheetHeader>
              <SheetTitle>{detail.note.code}</SheetTitle>
              <SheetDescription>
                {formatVnDateTime(detail.note.stocktakeDate)} ·{" "}
                {STOCKTAKE_STATUS_LABEL[detail.note.status]}
              </SheetDescription>
            </SheetHeader>
            <div className="px-4">
              {detail.products.map(({ productId, lots }) => (
                <StocktakeCountTable
                  key={productId}
                  product={productsById.get(productId)}
                  lots={lots}
                  lotCodes={lotCodes}
                  canCount={!isManager && detail.note.status === "ASSIGNED"}
                  counts={stocktake.counts}
                  disabled={stocktake.isSaving}
                  onCountChange={stocktake.updateCount}
                />
              ))}
            </div>
            {error && <p role="alert" className="px-4 text-sm text-destructive">{error}</p>}
            {detail.note.reviewReturnReason && (
              <p role="status" className="px-4 text-sm">Lý do trả kết quả: {detail.note.reviewReturnReason}</p>
            )}
            {detail.note.status === "PENDING_DISPOSAL" && !detail.pendingDisposalCode && (
              <p role="status" className="px-4 text-sm">
                {isManager
                  ? "Đang chờ nhân viên phụ trách lập phiếu xuất hủy."
                  : detail.note.reviewedAt
                    ? "Kết quả kiểm kê đã duyệt. Lập phiếu xuất hủy cho hàng hỏng."
                    : "Lập phiếu xuất hủy phần thiếu theo quy trình của phiếu này."}
              </p>
            )}
            {detail.pendingDisposalCode && (
              <p className="px-4 text-sm">Phiếu xuất hủy {detail.pendingDisposalCode} đang được xử lý.</p>
            )}
            <SheetFooter className="flex-row flex-wrap items-center justify-between gap-2 border-t">
              <div>{isManager && <CancelStocktakeButton detail={detail} stocktake={stocktake} />}</div>
              <div className="flex flex-wrap items-center justify-end gap-2">
                {isManager ? (
                  <ManagerStocktakeActions detail={detail} stocktake={stocktake} assignees={assignees} />
                ) : (
                  <StaffStocktakeActions detail={detail} stocktake={stocktake} />
                )}
              </div>
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
