import { useState } from "react";

import { getApiErrorMessage } from "@/lib/apiError";
import {
  buildCountRequest,
  countsFromDetail,
  damageWasSaved,
  findSaveError,
  findSubmitError,
  lotCount,
  type LotCount,
  type LotCounts,
} from "@/lib/stocktakeCounts";
import { stockOutService } from "@/services/stockOutService";
import { stocktakeService } from "@/services/stocktakeService";
import type { ApiStocktakeDetail, ApiStocktakeNote } from "@/types";

/** Actions that go through the confirmation dialog. Staff: complete. Manager: approve, return, cancel. */
export type StocktakeAction = "complete" | "cancel" | "approve" | "return";

interface UseStocktakeDetailOptions {
  reloadNotes: () => Promise<void>;
  onError: (message: string | null) => void;
}

export type StocktakeDetailState = ReturnType<typeof useStocktakeDetail>;

/** The stocktake open in the detail sheet: staff's typed counts and every action on it. */
export function useStocktakeDetail({ reloadNotes, onError }: UseStocktakeDetailOptions) {
  const [detail, setDetail] = useState<ApiStocktakeDetail | null>(null);
  const [counts, setCounts] = useState<LotCounts>({});
  const [selectedStaffId, setSelectedStaffId] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [pendingAction, setPendingAction] = useState<StocktakeAction | null>(null);
  const [confirmationError, setConfirmationError] = useState<string | null>(null);
  const [returnReason, setReturnReason] = useState("");

  function show(next: ApiStocktakeDetail) {
    setSelectedStaffId("");
    setDetail(next);
    setCounts(countsFromDetail(next));
  }

  function open(stocktakeNote: ApiStocktakeNote) {
    onError(null);
    stocktakeService
      .get(stocktakeNote.noteId)
      .then(show)
      .catch(() => onError("Không thể tải chi tiết phiếu kiểm kê."));
  }

  function updateCount(itemId: string, changes: Partial<LotCount>) {
    setCounts((current) => ({ ...current, [itemId]: { ...lotCount(current, itemId), ...changes } }));
  }

  async function assignStaff() {
    if (!detail || !selectedStaffId) return;
    setIsSaving(true);
    onError(null);
    try {
      setDetail(await stocktakeService.assign(detail.note.noteId, selectedStaffId));
      await reloadNotes();
    } catch {
      onError("Không thể phân công phiếu. Kiểm tra trạng thái phiếu và nhân viên.");
    } finally {
      setIsSaving(false);
    }
  }

  async function createDisposal() {
    if (!detail || detail.note.status !== "PENDING_DISPOSAL" || detail.pendingDisposalCode || isSaving) return;
    setIsSaving(true);
    onError(null);
    try {
      const disposal = await stockOutService.createStocktakeDisposal(detail.note.noteId);
      setDetail({ ...detail, pendingDisposalCode: disposal.code });
    } catch (error) {
      onError(getApiErrorMessage(error, "Không thể tạo phiếu xuất hủy. Vui lòng thử lại."));
    } finally {
      setIsSaving(false);
    }
  }

  async function saveCounts() {
    if (!detail || isSaving) return;
    const invalid = findSaveError(detail, counts);
    onError(invalid);
    if (invalid) return;
    const request = buildCountRequest(detail, counts);
    setIsSaving(true);
    try {
      const updated = await stocktakeService.submitCounts(detail.note.noteId, request);
      if (!damageWasSaved(request, updated)) {
        onError("Số lượng hỏng trả về không khớp với số đã nhập. Dữ liệu bạn nhập vẫn còn trên form.");
        return;
      }
      setDetail(updated);
    } catch (error) {
      onError(getApiErrorMessage(
        error,
        "Không thể lưu số đếm. Phiếu có thể đã đổi trạng thái hoặc dữ liệu lô không hợp lệ.",
      ));
    } finally {
      setIsSaving(false);
    }
  }

  function requestAction(action: StocktakeAction) {
    if (!detail) return;
    if (action === "complete") {
      const invalid = findSubmitError(detail, counts);
      if (invalid) {
        onError(invalid);
        return;
      }
    }
    if (action === "return") setReturnReason("");
    setConfirmationError(null);
    setPendingAction(action);
  }

  async function confirmAction() {
    if (!detail || !pendingAction || isSaving) return;
    const action = pendingAction;
    if (action === "return" && !returnReason.trim()) {
      setConfirmationError("Nhập lý do trả kết quả.");
      return;
    }
    setIsSaving(true);
    setConfirmationError(null);
    onError(null);
    try {
      const { noteId } = detail.note;
      if (action === "complete") {
        setDetail(await stocktakeService.complete(noteId, buildCountRequest(detail, counts)));
      } else if (action === "approve") {
        setDetail(await stocktakeService.approve(noteId));
      } else if (action === "return") {
        setDetail(await stocktakeService.returnForCorrection(noteId, returnReason.trim()));
      } else {
        await stocktakeService.cancel(noteId);
        setDetail(null);
      }
      setPendingAction(null);
      await reloadNotes();
    } catch (error) {
      setConfirmationError(getApiErrorMessage(
        error,
        action === "complete"
          ? "Không thể hoàn tất kiểm kê. Kiểm tra số đếm, lý do chênh lệch và trạng thái tồn kho."
          : "Không thể cập nhật phiếu kiểm kê.",
      ));
    } finally {
      setIsSaving(false);
    }
  }

  return {
    detail,
    counts,
    isSaving,
    open,
    show,
    close: () => setDetail(null),
    updateCount,
    saveCounts,
    createDisposal,
    selectedStaffId,
    setSelectedStaffId,
    assignStaff,
    pendingAction,
    confirmationError,
    returnReason,
    setReturnReason,
    requestAction,
    confirmAction,
    dismissAction: () => setPendingAction(null),
  };
}
