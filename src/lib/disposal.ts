import { STOCK_OUT_STATUS_LABEL } from "@/lib/stockNoteStatus";
import type { ApiProduct, ApiStockLot, ApiStockOutNote, StockOutCreateRequest } from "@/types";

export const DISPOSAL_REASONS = [
  { code: "EXPIRED", label: "Hết hạn" },
  { code: "DAMAGED", label: "Hư hỏng" },
  { code: "LOST", label: "Thất thoát" },
  { code: "OTHER", label: "Khác" },
];

/** Splits the stored note ("CODE: memo") back into the reason's label and the free text. */
export function disposalDescription(note: ApiStockOutNote) {
  if (note.stocktakeNoteId) return { reason: "Thiếu hụt khi kiểm kê", memo: null };
  const text = note.note?.trim() ?? "";
  const colon = text.indexOf(":");
  const code = colon < 0 ? text : text.slice(0, colon).trim();
  const reason = DISPOSAL_REASONS.find((option) => option.code === code);
  return {
    reason: reason?.label ?? null,
    memo: reason ? (colon < 0 ? null : text.slice(colon + 1).trim()) : text,
  };
}

/** PENDING covers several steps, so the label also depends on who has acted on the note. */
export function disposalStatus(note: ApiStockOutNote) {
  if (note.rejectionReason) return "Đã từ chối";
  if (note.status !== "PENDING") return STOCK_OUT_STATUS_LABEL[note.status];
  if (note.startedAt) return "Đang thực hiện";
  return note.approvedAt ? "Đã duyệt" : "Chờ duyệt";
}

/** One line of the create form. The quantity stays a string while it is being typed. */
export interface DisposalRow {
  productId: string;
  unitId: string;
  lotId: string;
  quantity: string;
}

export const emptyDisposalRow = (): DisposalRow => ({ productId: "", unitId: "", lotId: "", quantity: "" });

/** Cost of one line at the lot's unit cost, or `null` while the line is incomplete. */
export function estimateRowCost(row: DisposalRow, product: ApiProduct | undefined, lots: ApiStockLot[] | undefined): number | null {
  const unit = product?.units.find((item) => item.unitId === row.unitId);
  const lot = lots?.find((item) => item.lotId === row.lotId);
  const quantity = Number(row.quantity);
  if (!unit || !lot || !Number.isFinite(quantity) || quantity <= 0) return null;
  const baseQuantity = Math.round(quantity * unit.conversionFactor * 100) / 100;
  return Math.round(baseQuantity * lot.unitCost * 100) / 100;
}

export function findDisposalError(rows: DisposalRow[]): string | null {
  const hasInvalidRow = rows.some(
    (row) =>
      !row.productId ||
      !row.unitId ||
      !row.lotId ||
      !Number.isFinite(Number(row.quantity)) ||
      Number(row.quantity) <= 0,
  );
  return hasInvalidRow ? "Chọn sản phẩm, lô và số lượng hợp lệ cho từng dòng." : null;
}

export function buildDisposalRequest(reason: string, memo: string, rows: DisposalRow[]): StockOutCreateRequest {
  return {
    type: "DISPOSAL",
    note: `${reason}${memo.trim() ? `: ${memo.trim()}` : ""}`,
    items: rows.map((row) => ({
      productId: row.productId,
      unitId: row.unitId,
      lotId: row.lotId,
      quantity: Number(row.quantity),
    })),
  };
}
