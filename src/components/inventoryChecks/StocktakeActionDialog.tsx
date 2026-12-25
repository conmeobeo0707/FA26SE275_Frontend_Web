import { ConfirmationDialog } from "@/components/common/ConfirmationDialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { StocktakeAction, StocktakeDetailState } from "@/hooks/useStocktakeDetail";
import { assigneeContact } from "@/lib/stocktakeAssignee";
import type { StocktakeAssignee } from "@/services/stocktakeService";

const STOCKTAKE_ACTION: Record<StocktakeAction, { label: string; description: string }> = {
  assign: { label: "Phân công", description: "Sau khi phân công không đổi được người phụ trách, chỉ có thể hủy phiếu." },
  complete: { label: "Gửi kết quả", description: "Kết quả có chênh lệch hoặc hàng hỏng sẽ được gửi cho quản lý duyệt." },
  approve: { label: "Duyệt kiểm kê", description: "Áp dụng chênh lệch tồn kho và giữ riêng hàng hỏng, nếu có." },
  return: { label: "Trả kết quả", description: "Nhân viên có thể sửa số đếm và nộp lại." },
  cancel: { label: "Hủy phiếu", description: "Phiếu đã hủy sẽ không thể hoàn tất." },
};

/** Confirms the pending action. Assigning shows who exactly is picked; returning asks for a reason. */
export function StocktakeActionDialog({ stocktake, assignees }: { stocktake: StocktakeDetailState; assignees: StocktakeAssignee[] }) {
  const { detail, pendingAction, isSaving, returnReason } = stocktake;
  const assignee = pendingAction === "assign"
    ? assignees.find((staff) => staff.userId === stocktake.selectedStaffId)
    : undefined;

  return (
    <ConfirmationDialog
      open={pendingAction !== null}
      title={pendingAction === "assign" ? `Phân công ${detail?.note.code ?? ""}?` : pendingAction ? `${STOCKTAKE_ACTION[pendingAction].label}?` : ""}
      description={pendingAction ? `${detail?.note.code ?? ""}. ${STOCKTAKE_ACTION[pendingAction].description}` : ""}
      confirmLabel={pendingAction ? STOCKTAKE_ACTION[pendingAction].label : "Xác nhận"}
      destructive={pendingAction === "cancel"}
      isLoading={isSaving}
      error={stocktake.confirmationError}
      onOpenChange={(open) => {
        if (!open) stocktake.dismissAction();
      }}
      onConfirm={() => void stocktake.confirmAction()}
    >
      {assignee && (
        <div className="rounded-lg border bg-muted/30 p-3 text-sm">
          <p className="text-xs text-muted-foreground">Nhân viên phụ trách</p>
          <p className="font-medium">{assignee.fullName}</p>
          {assigneeContact(assignee) && <p className="text-muted-foreground">{assigneeContact(assignee)}</p>}
          <p className="text-xs text-muted-foreground">
            {assignee.openStocktakeCount > 0 ? `Đang phụ trách ${assignee.openStocktakeCount} phiếu khác` : "Chưa phụ trách phiếu nào"}
          </p>
        </div>
      )}
      {pendingAction === "return" && (
        <div className="flex flex-col gap-2">
          <Label htmlFor="stocktake-return-reason">
            Lý do trả kết quả <span className="text-destructive">*</span>
          </Label>
          <Textarea id="stocktake-return-reason" maxLength={1000} value={returnReason} required
            disabled={isSaving} onChange={(event) => stocktake.setReturnReason(event.target.value)} />
        </div>
      )}
    </ConfirmationDialog>
  );
}
