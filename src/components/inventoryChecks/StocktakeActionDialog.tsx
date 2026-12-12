import { ConfirmationDialog } from "@/components/common/ConfirmationDialog";
import { Textarea } from "@/components/ui/textarea";
import type { StocktakeAction, StocktakeDetailState } from "@/hooks/useStocktakeDetail";

const STOCKTAKE_ACTION: Record<StocktakeAction, { label: string; description: string }> = {
  complete: { label: "Gửi kết quả", description: "Kết quả có chênh lệch hoặc hàng hỏng sẽ được gửi cho quản lý duyệt." },
  approve: { label: "Duyệt kiểm kê", description: "Áp dụng chênh lệch tồn kho và giữ riêng hàng hỏng, nếu có." },
  return: { label: "Trả kết quả", description: "Nhân viên có thể sửa số đếm và nộp lại." },
  cancel: { label: "Hủy phiếu", description: "Phiếu đã hủy sẽ không thể hoàn tất." },
};

/** Confirms the pending action; returning the counts also asks for a reason. */
export function StocktakeActionDialog({ stocktake }: { stocktake: StocktakeDetailState }) {
  const { detail, pendingAction, isSaving, returnReason } = stocktake;

  return (
    <ConfirmationDialog
      open={pendingAction !== null}
      title={pendingAction ? `${STOCKTAKE_ACTION[pendingAction].label}?` : ""}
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
      {pendingAction === "return" && (
        <Textarea aria-label="Lý do trả kết quả" maxLength={1000} value={returnReason}
          disabled={isSaving} onChange={(event) => stocktake.setReturnReason(event.target.value)} />
      )}
    </ConfirmationDialog>
  );
}
