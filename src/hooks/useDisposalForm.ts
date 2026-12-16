import { useState } from "react";

import { getApiErrorMessage } from "@/lib/apiError";
import { buildDisposalRequest, emptyDisposalRow, findDisposalError, type DisposalRow } from "@/lib/disposal";
import { inventoryService } from "@/services/inventoryService";
import { stockOutService } from "@/services/stockOutService";
import type { ApiProduct, ApiStockLot } from "@/types";

interface UseDisposalFormOptions {
  productById: Map<string, ApiProduct>;
  onCreated: () => Promise<void>;
}

export type DisposalFormState = ReturnType<typeof useDisposalForm>;

/** The "create disposal note" form. Lots are loaded when a line picks its product. */
export function useDisposalForm({ productById, onCreated }: UseDisposalFormOptions) {
  const [isOpen, setIsOpen] = useState(false);
  const [rows, setRows] = useState<DisposalRow[]>([emptyDisposalRow()]);
  const [reason, setReason] = useState("EXPIRED");
  const [memo, setMemo] = useState("");
  const [lotsByProduct, setLotsByProduct] = useState<Record<string, ApiStockLot[]>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /** Starts with one empty line; the reason and memo of a closed, unsaved form are kept. */
  function open() {
    setError(null);
    setRows([emptyDisposalRow()]);
    setIsOpen(true);
  }

  async function loadLots(productId: string) {
    try {
      const lots = await inventoryService.lots(productId);
      setLotsByProduct((current) => ({
        ...current,
        [productId]: lots.filter((lot) => lot.currentQuantity > 0 && lot.status !== "CANCELED"),
      }));
    } catch (loadError) {
      setError((current) => current ?? getApiErrorMessage(loadError, "Không thể tải lô của sản phẩm."));
    }
  }

  function updateRow(index: number, patch: Partial<DisposalRow>) {
    let changes = patch;
    if (patch.productId) {
      const product = productById.get(patch.productId);
      const baseUnit = product?.units.find((unit) => unit.base) ?? product?.units[0];
      changes = { ...patch, unitId: baseUnit?.unitId ?? "", lotId: "" };
      void loadLots(patch.productId);
    }
    setRows((current) => current.map((row, rowIndex) => (rowIndex === index ? { ...row, ...changes } : row)));
  }

  async function submit() {
    if (isSaving) return;
    const invalid = findDisposalError(rows);
    setError(invalid);
    if (invalid) return;
    setIsSaving(true);
    try {
      await stockOutService.create(buildDisposalRequest(reason, memo, rows));
      setIsOpen(false);
      setRows([emptyDisposalRow()]);
      setReason("EXPIRED");
      setMemo("");
      await onCreated();
    } catch (createError) {
      setError(getApiErrorMessage(
        createError,
        "Không thể tạo phiếu xuất hủy. Kiểm tra lô, số lượng và trạng thái kiểm kê.",
      ));
    } finally {
      setIsSaving(false);
    }
  }

  return {
    isOpen,
    open,
    close: () => setIsOpen(false),
    rows,
    updateRow,
    addRow: () => setRows((current) => [...current, emptyDisposalRow()]),
    removeRow: (index: number) => setRows((current) => current.filter((_, rowIndex) => rowIndex !== index)),
    reason,
    setReason,
    memo,
    setMemo,
    lotsByProduct,
    isSaving,
    error,
    submit,
  };
}
