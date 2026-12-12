import type { ApiStockInDetail, StockInItemRequest } from "@/types";

// The stock-in API stores receipt dates in Vietnam wall-clock time.
const receiptDateFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Ho_Chi_Minh",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** Now in Vietnam, as a `datetime-local` value. */
export function currentReceiptDateTime() {
  const parts = Object.fromEntries(
    receiptDateFormatter.formatToParts(new Date()).map(({ type, value }) => [type, value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}

export function localDateToday() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export interface DraftRow {
  productId: string;
  unitId: string;
  quantity: string;
  unitPrice: string;
  expiryDate: string;
}

export const EMPTY_ROW: DraftRow = {
  productId: "",
  unitId: "",
  quantity: "",
  unitPrice: "",
  expiryDate: "",
};

/** Form state of a purchase receipt. Numbers stay strings while they are being typed. */
export interface ReceiptForm {
  supplierId: string;
  receiptDate: string;
  paidAmount: string;
  note: string;
  rows: DraftRow[];
}

export function emptyReceiptForm(): ReceiptForm {
  return { supplierId: "", receiptDate: currentReceiptDateTime(), paidAmount: "0", note: "", rows: [{ ...EMPTY_ROW }] };
}

export function receiptFormFromDetail({ note, items }: ApiStockInDetail): ReceiptForm {
  return {
    supplierId: note.supplierId,
    receiptDate: note.receiptDate ? note.receiptDate.slice(0, 16) : "",
    paidAmount: String(note.paidAmount ?? 0),
    note: note.note ?? "",
    rows: items.map((item) => ({
      productId: item.productId,
      unitId: item.unitId,
      quantity: String(item.quantity),
      unitPrice: String(item.unitPrice),
      expiryDate: item.expiryDate ?? "",
    })),
  };
}

export function rowAmount(row: DraftRow): number {
  return (Number(row.quantity) || 0) * (Number(row.unitPrice) || 0);
}

export function receiptTotal(rows: DraftRow[]): number {
  return rows.reduce((total, row) => total + rowAmount(row), 0);
}

/** Vietnamese message for the first rule the form breaks, or `null` if it can be saved. */
export function findReceiptFormError(form: ReceiptForm): string | null {
  if (!form.supplierId) return "Vui lòng chọn nhà cung cấp.";
  if (form.receiptDate && form.receiptDate > currentReceiptDateTime()) return "Ngày nhập không được ở tương lai.";
  const today = localDateToday();
  const hasInvalidRow = form.rows.some(
    (row) =>
      !row.productId ||
      !row.unitId ||
      !row.expiryDate ||
      row.expiryDate < today ||
      !Number.isFinite(Number(row.quantity)) ||
      Number(row.quantity) <= 0 ||
      !Number.isFinite(Number(row.unitPrice)) ||
      Number(row.unitPrice) <= 0,
  );
  if (hasInvalidRow) {
    return "Mỗi dòng cần có sản phẩm, đơn vị, hạn sử dụng từ hôm nay trở đi, số lượng lớn hơn 0 và đơn giá lớn hơn 0.";
  }
  if (Number(form.paidAmount) > receiptTotal(form.rows)) return "Số tiền đã trả không được vượt quá tổng tiền hàng.";
  return null;
}

export function buildReceiptRequest(form: ReceiptForm) {
  const items: StockInItemRequest[] = form.rows.map((row) => ({
    productId: row.productId,
    unitId: row.unitId,
    quantity: Number(row.quantity),
    unitPrice: Number(row.unitPrice),
    expiryDate: row.expiryDate,
  }));
  return {
    supplierId: form.supplierId,
    receiptDate: form.receiptDate || undefined,
    paidAmount: Number(form.paidAmount) || 0,
    note: form.note || undefined,
    items,
  };
}
