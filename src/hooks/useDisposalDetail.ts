import { useState } from "react";

import { getApiErrorMessage } from "@/lib/apiError";
import { stockOutService } from "@/services/stockOutService";
import type { ApiStockOutDetail, ApiStockOutNote } from "@/types";

/** Manager: approve, cancel (reject). Staff: start, then complete. */
export type DisposalAction = "approve" | "start" | "complete" | "cancel";

interface UseDisposalDetailOptions {
  /** Reloads what an action changes: the list and the waste summary. */
  onChanged: () => Promise<void>;
  onError: (message: string | null) => void;
}

export type DisposalDetailState = ReturnType<typeof useDisposalDetail>;

/** The disposal note open in the detail sheet and the action waiting for confirmation. */
export function useDisposalDetail({ onChanged, onError }: UseDisposalDetailOptions) {
  const [detail, setDetail] = useState<ApiStockOutDetail | null>(null);
  const [pendingAction, setPendingAction] = useState<{ note: ApiStockOutNote; action: DisposalAction } | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  function open(note: ApiStockOutNote) {
    stockOutService
      .get(note.noteId)
      .then(setDetail)
      .catch(() => onError("Không thể tải chi tiết phiếu."));
  }

  function requestAction(note: ApiStockOutNote, action: DisposalAction) {
    setActionError(null);
    setRejectionReason("");
    setPendingAction({ note, action });
  }

  async function confirmAction() {
    if (!pendingAction || isSaving) return;
    const { note: stockOutNote, action } = pendingAction;
    if (action === "cancel" && !rejectionReason.trim()) {
      setActionError("Nhập lý do từ chối.");
      return;
    }
    setActionError(null);
    setIsSaving(true);
    onError(null);
    try {
      const updatedNote = action === "cancel"
        ? await stockOutService.cancel(stockOutNote.noteId, rejectionReason.trim())
        : await stockOutService[action](stockOutNote.noteId);
      setPendingAction(null);
      setDetail((current) => current?.note.noteId === updatedNote.noteId ? { ...current, note: updatedNote } : current);
      if (detail?.note.noteId === updatedNote.noteId) {
        try {
          const updatedDetail = await stockOutService.get(updatedNote.noteId);
          setDetail((current) => current?.note.noteId === updatedNote.noteId ? updatedDetail : current);
        } catch {
          setDetail((current) => current?.note.noteId === updatedNote.noteId ? null : current);
          onError("Đã cập nhật phiếu. Mở lại chi tiết để tải thông tin mới nhất.");
        }
      }
      await onChanged();
    } catch (error) {
      setActionError(getApiErrorMessage(error, "Không thể cập nhật phiếu xuất hủy."));
    } finally {
      setIsSaving(false);
    }
  }

  return {
    detail,
    open,
    close: () => setDetail(null),
    isSaving,
    pendingAction,
    actionError,
    rejectionReason,
    setRejectionReason,
    requestAction,
    confirmAction,
    dismissAction: () => setPendingAction(null),
  };
}
