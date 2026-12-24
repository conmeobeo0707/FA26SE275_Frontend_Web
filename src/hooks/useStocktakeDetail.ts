import { useRef, useState } from "react";
import { toast } from "sonner";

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

/** Actions that go through the confirmation dialog. Staff: complete. Manager: assign, approve, return, cancel. */
export type StocktakeAction = "complete" | "cancel" | "approve" | "return" | "assign";

interface UseStocktakeDetailOptions {
  reloadNotes: () => Promise<void>;
  /** Opening failed (the sheet is not open yet, so the page shows it). */
  onLoadError: (message: string | null) => void;
}

export type StocktakeDetailState = ReturnType<typeof useStocktakeDetail>;

/** The stocktake open in the detail sheet: staff's typed counts and every action on it. */
export function useStocktakeDetail({ reloadNotes, onLoadError }: UseStocktakeDetailOptions) {
  const [detail, setDetail] = useState<ApiStocktakeDetail | null>(null);
  // The list row being opened: the sheet opens on it at once and shows a skeleton until `detail` arrives.
  const [loadingNote, setLoadingNote] = useState<ApiStocktakeNote | null>(null);
  // Bumped on every open/close, so a slow response for a sheet already closed or replaced is dropped.
  const openRequest = useRef(0);
  // Errors of actions inside the open sheet; shown in the sheet only, never on the page.
  const [error, setError] = useState<string | null>(null);
  const [counts, setCounts] = useState<LotCounts>({});
  const [selectedStaffId, setSelectedStaffId] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [pendingAction, setPendingAction] = useState<StocktakeAction | null>(null);
  const [confirmationError, setConfirmationError] = useState<string | null>(null);
  const [returnReason, setReturnReason] = useState("");

  function show(next: ApiStocktakeDetail) {
    openRequest.current += 1;
    setLoadingNote(null);
    setSelectedStaffId("");
    setError(null);
    setDetail(next);
    setCounts(countsFromDetail(next));
  }

  function open(stocktakeNote: ApiStocktakeNote) {
    if (loadingNote?.noteId === stocktakeNote.noteId) return;
    const requestId = ++openRequest.current;
    onLoadError(null);
    setDetail(null);
    setError(null);
    setLoadingNote(stocktakeNote);
    stocktakeService
      .get(stocktakeNote.noteId)
      .then((loaded) => {
        if (requestId === openRequest.current) show(loaded);
      })
      .catch((loadError) => {
        if (requestId !== openRequest.current) return;
        setLoadingNote(null);
        onLoadError(getApiErrorMessage(loadError, "Không thể tải chi tiết phiếu kiểm kê."));
      });
  }

  function updateCount(itemId: string, changes: Partial<LotCount>) {
    setCounts((current) => ({ ...current, [itemId]: { ...lotCount(current, itemId), ...changes } }));
  }

  async function createDisposal() {
    if (!detail || detail.note.status !== "PENDING_DISPOSAL" || detail.pendingDisposalCode || isSaving) return;
    setIsSaving(true);
    setError(null);
    try {
      const disposal = await stockOutService.createStocktakeDisposal(detail.note.noteId);
      setDetail({ ...detail, pendingDisposalCode: disposal.code });
      toast.success(`Đã lập phiếu xuất hủy ${disposal.code}.`);
    } catch (disposalError) {
      setError(getApiErrorMessage(disposalError, "Không thể tạo phiếu xuất hủy. Vui lòng thử lại."));
    } finally {
      setIsSaving(false);
    }
  }

  async function saveCounts() {
    if (!detail || isSaving) return;
    const invalid = findSaveError(detail, counts);
    setError(invalid);
    if (invalid) return;
    const request = buildCountRequest(detail, counts);
    setIsSaving(true);
    try {
      const updated = await stocktakeService.submitCounts(detail.note.noteId, request);
      if (!damageWasSaved(request, updated)) {
        setError("Số lượng hỏng trả về không khớp với số đã nhập. Dữ liệu bạn nhập vẫn còn trên form.");
        return;
      }
      setDetail(updated);
      toast.success("Đã lưu số đếm.");
    } catch (saveError) {
      setError(getApiErrorMessage(
        saveError,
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
        setError(invalid);
        return;
      }
    }
    if (action === "assign" && !selectedStaffId) return;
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
    setError(null);
    try {
      const { noteId } = detail.note;
      if (action === "assign") {
        const updated = await stocktakeService.assign(noteId, selectedStaffId);
        setDetail(updated);
        toast.success(`Đã phân công ${detail.note.code} cho ${updated.note.handleByName ?? "nhân viên đã chọn"}.`);
      } else if (action === "complete") {
        setDetail(await stocktakeService.complete(noteId, buildCountRequest(detail, counts)));
        toast.success(`Đã gửi kết quả kiểm kê ${detail.note.code}.`);
      } else if (action === "approve") {
        setDetail(await stocktakeService.approve(noteId));
        toast.success(`Đã duyệt kiểm kê ${detail.note.code}.`);
      } else if (action === "return") {
        setDetail(await stocktakeService.returnForCorrection(noteId, returnReason.trim()));
        toast.success(`Đã trả kết quả ${detail.note.code} cho nhân viên.`);
      } else {
        await stocktakeService.cancel(noteId);
        setDetail(null);
        toast.success(`Đã hủy phiếu ${detail.note.code}.`);
      }
      setPendingAction(null);
      await reloadNotes();
    } catch (error) {
      setConfirmationError(getApiErrorMessage(
        error,
        action === "complete"
          ? "Không thể hoàn tất kiểm kê. Kiểm tra số đếm, lý do chênh lệch và trạng thái tồn kho."
          : action === "assign"
            ? "Không thể phân công phiếu. Kiểm tra trạng thái phiếu và nhân viên."
            : "Không thể cập nhật phiếu kiểm kê.",
      ));
    } finally {
      setIsSaving(false);
    }
  }

  return {
    detail,
    loadingNote,
    error,
    counts,
    isSaving,
    open,
    show,
    close: () => {
      openRequest.current += 1;
      setLoadingNote(null);
      setDetail(null);
      setError(null);
    },
    updateCount,
    saveCounts,
    createDisposal,
    selectedStaffId,
    setSelectedStaffId,
    pendingAction,
    confirmationError,
    returnReason,
    setReturnReason,
    requestAction,
    confirmAction,
    dismissAction: () => setPendingAction(null),
  };
}
