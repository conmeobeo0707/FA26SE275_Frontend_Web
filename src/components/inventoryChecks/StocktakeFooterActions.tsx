import { StaffAssigneePicker } from "@/components/inventoryChecks/StaffAssigneePicker";
import { Button } from "@/components/ui/button";
import type { StocktakeDetailState } from "@/hooks/useStocktakeDetail";
import type { StocktakeAssignee } from "@/services/stocktakeService";
import type { ApiStocktakeDetail } from "@/types";

interface FooterActionsProps {
  detail: ApiStocktakeDetail;
  stocktake: StocktakeDetailState;
}

/** Until the counts are approved, the manager can drop the whole stocktake. */
export function CancelStocktakeButton({ detail, stocktake }: FooterActionsProps) {
  const { reviewedAt, status } = detail.note;
  if (reviewedAt || status === "COMPLETED" || status === "CANCELLED") return null;
  return (
    <Button
      variant="outline"
      className="border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
      onClick={() => stocktake.requestAction("cancel")}
      disabled={stocktake.isSaving}
    >Hủy phiếu</Button>
  );
}

/**
 * DRAFT: pick a staff member, then confirm (assigning cannot be undone, only the whole stocktake
 * cancelled). PENDING_REVIEW: return the counts or approve them.
 */
export function ManagerStocktakeActions({
  detail,
  stocktake,
  assignees,
  assigneesLoading,
}: FooterActionsProps & { assignees: StocktakeAssignee[]; assigneesLoading: boolean }) {
  const { isSaving, selectedStaffId, setSelectedStaffId, requestAction } = stocktake;
  if (detail.note.status === "DRAFT") {
    return (
      <>
        <StaffAssigneePicker
          assignees={assignees}
          isLoading={assigneesLoading}
          value={selectedStaffId}
          onChange={setSelectedStaffId}
          disabled={isSaving}
          className="w-72"
        />
        <Button onClick={() => requestAction("assign")} disabled={isSaving || !selectedStaffId}>Phân công</Button>
      </>
    );
  }
  if (detail.note.status === "PENDING_REVIEW") {
    return (
      <>
        <Button variant="outline" disabled={isSaving} onClick={() => requestAction("return")}>Trả kết quả</Button>
        <Button disabled={isSaving} onClick={() => requestAction("approve")}>Duyệt kiểm kê</Button>
      </>
    );
  }
  return null;
}

/** ASSIGNED: save or submit the counts. PENDING_DISPOSAL: create the disposal note. */
export function StaffStocktakeActions({ detail, stocktake }: FooterActionsProps) {
  const { isSaving, saveCounts, createDisposal, requestAction } = stocktake;
  if (detail.note.status === "ASSIGNED") {
    return (
      <>
        <Button variant="outline" onClick={() => void saveCounts()} disabled={isSaving}>Lưu số đếm</Button>
        <Button onClick={() => requestAction("complete")} disabled={isSaving}>Gửi kết quả kiểm kê</Button>
      </>
    );
  }
  if (detail.note.status === "PENDING_DISPOSAL" && !detail.pendingDisposalCode) {
    return <Button onClick={() => void createDisposal()} disabled={isSaving}>Lập phiếu xuất hủy</Button>;
  }
  return null;
}
