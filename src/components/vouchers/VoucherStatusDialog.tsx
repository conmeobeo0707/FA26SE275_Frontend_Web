import { useState } from "react";

import { ConfirmationDialog } from "@/components/common/ConfirmationDialog";
import { getApiErrorMessage } from "@/lib/apiError";
import { managerVoucherService } from "@/services/managerVoucherService";
import type { ApiVoucher } from "@/types";

interface VoucherStatusDialogProps {
  /** The voucher to switch on or off; `null` closes the dialog. */
  voucher: ApiVoucher | null;
  onClose: () => void;
  onChanged: () => Promise<void>;
}

export function VoucherStatusDialog({ voucher, onClose, onChanged }: VoucherStatusDialogProps) {
  const [isUpdating, setIsUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirm() {
    if (!voucher || isUpdating) return;
    setIsUpdating(true);
    setError(null);
    try {
      await managerVoucherService.updateStatus(voucher.id, voucher.status === "ACTIVE" ? "INACTIVE" : "ACTIVE");
      onClose();
      await onChanged();
    } catch (updateError) {
      setError(getApiErrorMessage(updateError, "Không thể cập nhật trạng thái voucher."));
    } finally {
      setIsUpdating(false);
    }
  }

  return (
    <ConfirmationDialog
      open={Boolean(voucher)}
      title={voucher?.status === "ACTIVE" ? "Tắt voucher?" : "Bật voucher?"}
      description={
        voucher?.status === "ACTIVE"
          ? `Voucher ${voucher?.code} sẽ không thể áp dụng cho đơn hàng mới.`
          : `Voucher ${voucher?.code} sẽ được bật lại; thời gian áp dụng và số lượt còn lại vẫn được giữ nguyên.`
      }
      confirmLabel={voucher?.status === "ACTIVE" ? "Tắt voucher" : "Bật voucher"}
      cancelLabel="Hủy"
      isLoading={isUpdating}
      error={error}
      onOpenChange={(open) => {
        if (!open) {
          setError(null);
          onClose();
        }
      }}
      onConfirm={() => void confirm()}
    />
  );
}
