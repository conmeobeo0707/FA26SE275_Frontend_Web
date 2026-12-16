import { useState } from "react";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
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
    <AlertDialog
      open={Boolean(voucher)}
      onOpenChange={(open) => {
        if (!open && !isUpdating) {
          setError(null);
          onClose();
        }
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {voucher?.status === "ACTIVE" ? "Tắt voucher?" : "Bật voucher?"}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {voucher?.status === "ACTIVE"
              ? `Voucher ${voucher?.code} sẽ không thể áp dụng cho đơn hàng mới.`
              : `Voucher ${voucher?.code} sẽ được bật lại; thời gian áp dụng và số lượt còn lại vẫn được giữ nguyên.`}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isUpdating}>Hủy</AlertDialogCancel>
          <Button disabled={isUpdating} onClick={() => void confirm()}>
            {isUpdating ? "Đang cập nhật…" : voucher?.status === "ACTIVE" ? "Tắt voucher" : "Bật voucher"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
