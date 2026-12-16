import { ConfirmationDialog } from "@/components/common/ConfirmationDialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { DisposalAction, DisposalDetailState } from "@/hooks/useDisposalDetail";

const DISPOSAL_ACTION: Record<DisposalAction, { label: string; description: string }> = {
  approve: { label: "Duyệt phiếu", description: "Giữ số lượng đã duyệt cho phiếu hủy. Tồn kho được trừ khi nhân viên xác nhận đã hủy." },
  start: { label: "Bắt đầu hủy", description: "Ghi nhận bạn là nhân viên thực hiện hủy hàng." },
  complete: { label: "Xác nhận đã hủy", description: "Chỉ xác nhận sau khi đã hủy hàng. Hệ thống sẽ trừ số lượng đã hủy khỏi tồn kho." },
  cancel: { label: "Từ chối phiếu", description: "Lưu lý do từ chối và giữ nguyên tồn kho." },
};

/** Confirms the pending action; rejecting a note also asks for a reason. */
export function DisposalActionDialog({ disposal }: { disposal: DisposalDetailState }) {
  const { pendingAction, isSaving } = disposal;

  return (
    <ConfirmationDialog
      open={!!pendingAction}
      title={pendingAction ? `${DISPOSAL_ACTION[pendingAction.action].label}?` : ""}
      description={pendingAction ? `${pendingAction.note.code}. ${DISPOSAL_ACTION[pendingAction.action].description}` : ""}
      confirmLabel={pendingAction ? DISPOSAL_ACTION[pendingAction.action].label : "Xác nhận"}
      destructive={pendingAction?.action === "cancel"}
      isLoading={isSaving}
      error={disposal.actionError}
      onOpenChange={(open) => {
        if (!open) disposal.dismissAction();
      }}
      onConfirm={() => void disposal.confirmAction()}
    >
      {pendingAction?.action === "cancel" && (
        <div className="grid gap-2">
          <Label htmlFor="disposal-rejection-reason">Lý do từ chối</Label>
          <Input id="disposal-rejection-reason" maxLength={1000} value={disposal.rejectionReason}
            onChange={(event) => disposal.setRejectionReason(event.target.value)} disabled={isSaving} />
        </div>
      )}
    </ConfirmationDialog>
  );
}
