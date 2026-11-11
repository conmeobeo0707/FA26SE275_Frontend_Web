import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ConfirmationDialog } from "@/components/common/ConfirmationDialog";
import { DatePicker } from "@/components/common/DatePicker";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { productApiService } from "@/services/productApiService";
import { stockInService } from "@/services/stockInService";
import { supplierApiService } from "@/services/supplierApiService";
import type { ApiProduct, ApiStockInDetail, ApiStockInNote, ApiSupplier, ApiNoteStatus, StockInItemRequest } from "@/types";

const PAGE_SIZE = 10;
const formatVND = (amount: number) => amount.toLocaleString("vi-VN") + " ₫";
const formatDate = (value: string) => new Date(value).toLocaleString("vi-VN");
function minimumReceiptDateTime() {
  const date = new Date();
  if (date.getSeconds() > 0 || date.getMilliseconds() > 0) date.setMinutes(date.getMinutes() + 1);
  date.setSeconds(0, 0);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}T${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}
function localDateToday() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

interface DraftRow {
  productId: string;
  unitId: string;
  quantity: string;
  unitPrice: string;
  expiryDate: string;
}

const EMPTY_ROW: DraftRow = { productId: "", unitId: "", quantity: "", unitPrice: "", expiryDate: "" };
const STATUS_LABEL: Record<ApiNoteStatus, string> = { PENDING: "Chờ xử lý", COMPLETED: "Đã hoàn tất", CANCELLED: "Đã hủy" };
const STATUS_CLASS: Record<ApiNoteStatus, string> = {
  PENDING: "bg-amber-500/10 text-amber-600 border border-amber-500/30",
  COMPLETED: "bg-green-500/10 text-green-600 border border-green-500/30",
  CANCELLED: "bg-red-500/10 text-red-600 border border-red-500/30",
};

export default function PurchaseReceiptPage() {
  const [notes, setNotes] = useState<ApiStockInNote[]>([]);
  const [suppliers, setSuppliers] = useState<ApiSupplier[]>([]);
  const [products, setProducts] = useState<ApiProduct[]>([]);
  const [status, setStatus] = useState<ApiNoteStatus | "ALL">("ALL");
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [pendingStatusChange, setPendingStatusChange] = useState<{ stockInNote: ApiStockInNote; action: "complete" | "cancel" } | null>(null);
  const [isChangingStatus, setIsChangingStatus] = useState(false);
  const [statusChangeError, setStatusChangeError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [detail, setDetail] = useState<ApiStockInDetail | null>(null);
  const [supplierId, setSupplierId] = useState("");
  const [receiptDate, setReceiptDate] = useState("");
  const [paidAmount, setPaidAmount] = useState("0");
  const [noteText, setNoteText] = useState("");
  const [rows, setRows] = useState<DraftRow[]>([{ ...EMPTY_ROW }]);
  const minimumReceiptDate = minimumReceiptDateTime();

  const supplierNames = useMemo(() => new Map(suppliers.map((supplier) => [supplier.supplierId, supplier.supplierName])), [suppliers]);
  const productById = useMemo(() => new Map(products.map((product) => [product.productId, product])), [products]);
  const totalAmount = rows.reduce((total, row) => total + (Number(row.quantity) || 0) * (Number(row.unitPrice) || 0), 0);

  const loadNotes = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await stockInService.list({ status: status === "ALL" ? undefined : status, page, size: PAGE_SIZE, sort: "createdAt,desc" });
      setNotes(result.content);
      setTotalPages(result.totalPages);
    } catch {
      setError("Không thể tải danh sách phiếu nhập.");
    } finally {
      setIsLoading(false);
    }
  }, [page, status]);

  useEffect(() => { void loadNotes(); }, [loadNotes]);

  useEffect(() => {
    Promise.all([
      supplierApiService.list({ page: 0, size: 100, sort: "supplierName,asc" }),
      productApiService.listAll({ sort: "name,asc" }),
    ]).then(([supplierPage, productPage]) => {
      setSuppliers(supplierPage.content);
      setProducts(productPage);
    }).catch(() => setError("Không thể tải danh sách nhà cung cấp và sản phẩm."));
  }, []);

  function resetForm() {
    setEditingId(null);
    setSupplierId(suppliers[0]?.supplierId ?? "");
    setReceiptDate(minimumReceiptDateTime());
    setPaidAmount("0");
    setNoteText("");
    setRows([{ ...EMPTY_ROW }]);
    setFormError(null);
  }

  function updateRow(index: number, patch: Partial<DraftRow>) {
    setRows((currentRows) => currentRows.map((row, rowIndex) => {
      if (rowIndex !== index) return row;
      const nextRow = { ...row, ...patch };
      if (patch.productId) {
        const product = productById.get(patch.productId);
        const baseUnit = product?.units.find((unit) => unit.base) ?? product?.units[0];
        nextRow.unitId = baseUnit?.unitId ?? "";
      }
      return nextRow;
    }));
  }

  async function openEdit(stockInNote: ApiStockInNote) {
    setError(null);
    try {
      const stockInDetail = await stockInService.get(stockInNote.noteId);
      setDetail(null);
      setFormError(null);
      setEditingId(stockInNote.noteId);
      setSupplierId(stockInDetail.note.supplierId);
      setReceiptDate(stockInDetail.note.receiptDate?.slice(0, 16) ?? "");
      setPaidAmount(String(stockInDetail.note.paidAmount ?? 0));
      setNoteText(stockInDetail.note.note ?? "");
      setRows(stockInDetail.items.map((item) => ({
        productId: item.productId,
        unitId: item.unitId,
        quantity: String(item.quantity),
        unitPrice: String(item.unitPrice),
        expiryDate: item.expiryDate ?? "",
      })));
      setDialogOpen(true);
    } catch {
      setError("Không thể tải chi tiết phiếu nhập để sửa.");
    }
  }

  async function viewDetails(stockInNote: ApiStockInNote) {
    setError(null);
    try {
      setDetail(await stockInService.get(stockInNote.noteId));
    } catch {
      setError("Không thể tải chi tiết phiếu nhập.");
    }
  }

  async function saveNote() {
    const minimumReceiptTime = new Date(minimumReceiptDateTime()).getTime();
    const selectedReceiptTime = receiptDate ? new Date(receiptDate).getTime() : Number.NaN;
    if (!supplierId) {
      setFormError("Vui lòng chọn nhà cung cấp.");
      return;
    }
    if (!receiptDate || !Number.isFinite(selectedReceiptTime) || (!editingId && selectedReceiptTime < minimumReceiptTime)) {
      setFormError("Ngày nhập phải từ thời điểm hiện tại trở đi.");
      return;
    }
    const today = localDateToday();
    if (rows.some((row) => !row.productId || !row.unitId || !row.expiryDate || row.expiryDate < today || !Number.isFinite(Number(row.quantity)) || Number(row.quantity) <= 0 || !Number.isFinite(Number(row.unitPrice)) || Number(row.unitPrice) <= 0)) {
      setFormError("Mỗi dòng cần có sản phẩm, đơn vị, hạn sử dụng từ hôm nay trở đi, số lượng lớn hơn 0 và đơn giá lớn hơn 0.");
      return;
    }
    const items: StockInItemRequest[] = rows.map((row) => ({
      productId: row.productId,
      unitId: row.unitId,
      quantity: Number(row.quantity),
      unitPrice: Number(row.unitPrice),
      expiryDate: row.expiryDate,
    }));
    setIsSaving(true);
    setFormError(null);
    try {
      const payload = {
        supplierId,
        receiptDate: receiptDate || undefined,
        paidAmount: Number(paidAmount) || 0,
        note: noteText || undefined,
        items,
      };
      if (editingId) await stockInService.update(editingId, payload);
      else await stockInService.create(payload);
      setDialogOpen(false);
      await loadNotes();
    } catch {
      setFormError("Không thể lưu phiếu nhập. Hãy kiểm tra dữ liệu nhập và trạng thái phiếu.");
    } finally {
      setIsSaving(false);
    }
  }

  async function confirmStatusChange() {
    if (!pendingStatusChange) return;
    const { stockInNote, action } = pendingStatusChange;
    setIsChangingStatus(true);
    setStatusChangeError(null);
    try {
      if (action === "complete") await stockInService.complete(stockInNote.noteId);
      else await stockInService.cancel(stockInNote.noteId);
      setPendingStatusChange(null);
      await loadNotes();
    } catch {
      setStatusChangeError(action === "complete" ? "Không thể hoàn tất phiếu nhập. Hãy kiểm tra trạng thái và dữ liệu của phiếu." : "Không thể hủy phiếu nhập. Hãy kiểm tra trạng thái phiếu.");
    } finally {
      setIsChangingStatus(false);
    }
  }

  function productName(productId: string) { return productById.get(productId)?.name ?? productId; }
  function unitName(productId: string, unitId: string) {
    return productById.get(productId)?.units.find((unit) => unit.unitId === unitId)?.unitName ?? unitId;
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Phiếu nhập hàng</h1>
        <Button onClick={() => { resetForm(); setError(null); setFormError(null); setDialogOpen(true); }} disabled={!suppliers.length || !products.length}>
          <Plus className="size-4" /> Tạo phiếu nhập
        </Button>
      </div>

      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

      <div className="flex flex-wrap gap-2">
        {(["ALL", "PENDING", "COMPLETED", "CANCELLED"] as const).map((tab) => (
          <Button key={tab} variant={status === tab ? "default" : "outline"} size="sm" onClick={() => { setStatus(tab); setPage(0); }}>
            {tab === "ALL" ? "Tất cả" : STATUS_LABEL[tab]}
          </Button>
        ))}
      </div>

      <Card><CardContent className="p-0">
        <Table>
          <TableHeader><TableRow>
            <TableHead>Mã phiếu</TableHead><TableHead>Nhà cung cấp</TableHead><TableHead>Tổng tiền</TableHead>
            <TableHead>Đã trả</TableHead><TableHead>Còn nợ</TableHead><TableHead>Trạng thái</TableHead><TableHead>Ngày nhập</TableHead><TableHead className="text-right">Thao tác</TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {isLoading ? <TableRow><TableCell colSpan={8} className="py-12 text-center text-muted-foreground">Đang tải phiếu nhập…</TableCell></TableRow>
              : notes.length === 0 ? <TableRow><TableCell colSpan={8} className="py-12 text-center text-muted-foreground">Chưa có phiếu nhập</TableCell></TableRow>
              : notes.map((stockInNote) => <TableRow key={stockInNote.noteId}>
                <TableCell className="font-medium">{stockInNote.code}</TableCell>
                <TableCell>{supplierNames.get(stockInNote.supplierId) ?? stockInNote.supplierId}</TableCell>
                <TableCell>{formatVND(stockInNote.totalAmount)}</TableCell>
                <TableCell>{formatVND(stockInNote.paidAmount)}</TableCell>
                <TableCell>{formatVND(stockInNote.debtAmount)}</TableCell>
                <TableCell><Badge className={STATUS_CLASS[stockInNote.status]}>{STATUS_LABEL[stockInNote.status]}</Badge></TableCell>
                <TableCell>{formatDate(stockInNote.receiptDate)}</TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1">
                    <Button variant="ghost" size="sm" onClick={() => void viewDetails(stockInNote)}>Xem</Button>
                    {stockInNote.status === "PENDING" && <>
                      <Button variant="ghost" size="sm" onClick={() => void openEdit(stockInNote)}>Sửa</Button>
                      <Button variant="ghost" size="sm" onClick={() => { setStatusChangeError(null); setPendingStatusChange({ stockInNote, action: "complete" }); }}>Hoàn tất</Button>
                      <Button variant="ghost" size="sm" onClick={() => { setStatusChangeError(null); setPendingStatusChange({ stockInNote, action: "cancel" }); }}>Hủy</Button>
                    </>}
                  </div>
                </TableCell>
              </TableRow>)}
          </TableBody>
        </Table>
      </CardContent></Card>

      {totalPages > 1 && <div className="flex items-center justify-end gap-3">
        <span className="text-sm text-muted-foreground">Trang {page + 1}/{totalPages}</span>
        <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage((current) => current - 1)}>Trước</Button>
        <Button variant="outline" size="sm" disabled={page + 1 >= totalPages} onClick={() => setPage((current) => current + 1)}>Sau</Button>
      </div>}

      <Sheet open={!!detail} onOpenChange={(open) => !open && setDetail(null)}>
        <SheetContent className="sm:max-w-2xl overflow-y-auto">
          {detail && <>
            <SheetHeader><SheetTitle>{detail.note.code}</SheetTitle><SheetDescription>{supplierNames.get(detail.note.supplierId) ?? detail.note.supplierId} · {formatDate(detail.note.receiptDate)}</SheetDescription></SheetHeader>
            <div className="px-4">
              <Table><TableHeader><TableRow><TableHead>Sản phẩm</TableHead><TableHead>Số lượng</TableHead><TableHead>Đơn vị</TableHead><TableHead>Đơn giá</TableHead><TableHead>Hạn sử dụng</TableHead></TableRow></TableHeader>
                <TableBody>{detail.items.map((item) => <TableRow key={item.itemId}>
                  <TableCell>{productName(item.productId)}</TableCell><TableCell>{item.quantity}</TableCell><TableCell>{unitName(item.productId, item.unitId)}</TableCell>
                  <TableCell>{formatVND(item.unitPrice)}</TableCell><TableCell>{item.expiryDate ?? "—"}</TableCell>
                </TableRow>)}</TableBody>
              </Table>
              <div className="mt-4 grid gap-1 border-t pt-3 text-sm">
                <p>Tổng tiền: <strong>{formatVND(detail.note.totalAmount)}</strong></p>
                <p>Đã thanh toán: {formatVND(detail.note.paidAmount)} · Còn nợ: {formatVND(detail.note.debtAmount)}</p>
                {detail.note.note && <p className="text-muted-foreground">Ghi chú: {detail.note.note}</p>}
              </div>
            </div>
          </>}
        </SheetContent>
      </Sheet>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-5xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editingId ? "Cập nhật phiếu nhập" : "Tạo phiếu nhập"}</DialogTitle><DialogDescription>Phiếu được lưu ở trạng thái chờ xử lý cho đến khi hoàn tất.</DialogDescription></DialogHeader>
          <div className="grid gap-4">
            {formError && <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">{formError}</p>}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-2"><Label>Nhà cung cấp*</Label>
                <Select value={supplierId} onValueChange={setSupplierId}><SelectTrigger><SelectValue placeholder="Chọn nhà cung cấp" /></SelectTrigger><SelectContent>
                  {suppliers.map((supplier) => <SelectItem key={supplier.supplierId} value={supplier.supplierId}>{supplier.supplierName}</SelectItem>)}
                </SelectContent></Select>
              </div>
              <div className="grid gap-2"><Label>Ngày nhập*</Label><Input type="datetime-local" required min={editingId ? undefined : minimumReceiptDate} value={receiptDate} onChange={(event) => setReceiptDate(event.target.value)} /></div>
              <div className="grid gap-2"><Label>Số tiền đã trả</Label><Input type="number" min="0" step="0.01" value={paidAmount} onChange={(event) => setPaidAmount(event.target.value)} /></div>
              <div className="grid gap-2"><Label>Ghi chú</Label><Textarea className="min-h-9" value={noteText} onChange={(event) => setNoteText(event.target.value)} /></div>
            </div>
            <div className="flex items-center justify-between"><h2 className="font-medium">Sản phẩm nhập</h2><Button type="button" size="sm" variant="outline" onClick={() => setRows((current) => [...current, { ...EMPTY_ROW }])}><Plus className="size-4" /> Thêm dòng</Button></div>
            <div className="grid gap-3">
              {rows.map((row, index) => {
                const product = productById.get(row.productId);
                return <div key={index} className="grid items-end gap-2 rounded-md border p-3 sm:grid-cols-6">
                  <div className="grid gap-1 sm:col-span-2"><Label>Sản phẩm*</Label><Select value={row.productId} onValueChange={(value) => updateRow(index, { productId: value })}><SelectTrigger><SelectValue placeholder="Chọn sản phẩm" /></SelectTrigger><SelectContent>
                    {products.filter((item) => !item.combo && item.status === "ACTIVE").map((item) => <SelectItem key={item.productId} value={item.productId}>{item.name} · {item.sku}</SelectItem>)}
                  </SelectContent></Select></div>
                  <div className="grid gap-1"><Label>Đơn vị*</Label><Select value={row.unitId} onValueChange={(value) => updateRow(index, { unitId: value })} disabled={!product}><SelectTrigger><SelectValue placeholder="Đơn vị" /></SelectTrigger><SelectContent>
                    {product?.units.filter((unit) => unit.status === undefined || unit.status === "ACTIVE").map((unit) => <SelectItem key={unit.unitId} value={unit.unitId}>{unit.unitName}</SelectItem>)}
                  </SelectContent></Select></div>
                  <div className="grid gap-1"><Label>Số lượng*</Label><Input type="number" min="0.01" step="0.01" required value={row.quantity} onChange={(event) => updateRow(index, { quantity: event.target.value })} /></div>
                  <div className="grid gap-1"><Label>Đơn giá*</Label><Input type="number" min="0.01" step="0.01" required value={row.unitPrice} onChange={(event) => updateRow(index, { unitPrice: event.target.value })} /></div>
                  <div className="grid gap-1 sm:col-span-2"><Label>Hạn sử dụng*</Label><DatePicker value={row.expiryDate} onChange={(value) => updateRow(index, { expiryDate: value })} minDate={new Date(localDateToday())} /></div>
                  <div className="sm:col-span-4 flex items-center justify-between text-sm text-muted-foreground">
                    <span>Thành tiền: {formatVND((Number(row.quantity) || 0) * (Number(row.unitPrice) || 0))}</span>
                    <Button type="button" variant="ghost" size="icon-sm" onClick={() => setRows((current) => current.filter((_, rowIndex) => rowIndex !== index))} disabled={rows.length === 1} aria-label="Xóa dòng"><Trash2 className="size-4" /></Button>
                  </div>
                </div>;
              })}
            </div>
            <div className="flex flex-wrap justify-between gap-2 border-t pt-3"><span>Tổng tiền hàng: <strong>{formatVND(totalAmount)}</strong></span><span>Còn nợ dự kiến: <strong>{formatVND(Math.max(0, totalAmount - (Number(paidAmount) || 0)))}</strong></span></div>
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setDialogOpen(false)}>Đóng</Button><Button onClick={() => void saveNote()} disabled={isSaving}>{isSaving ? "Đang lưu…" : "Lưu phiếu"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmationDialog
        open={!!pendingStatusChange}
        title={pendingStatusChange?.action === "complete" ? "Hoàn tất phiếu nhập?" : "Hủy phiếu nhập?"}
        description={pendingStatusChange?.action === "complete"
          ? `Xác nhận hoàn tất phiếu ${pendingStatusChange.stockInNote.code}. Hệ thống sẽ tạo lô hàng và cập nhật tồn kho.`
          : `Xác nhận hủy phiếu ${pendingStatusChange?.stockInNote.code}. Phiếu đã hủy sẽ không thể hoàn tất.`}
        confirmLabel={pendingStatusChange?.action === "complete" ? "Hoàn tất phiếu" : "Hủy phiếu"}
        destructive={pendingStatusChange?.action === "cancel"}
        isLoading={isChangingStatus}
        error={statusChangeError}
        onOpenChange={(open) => { if (!open) setPendingStatusChange(null); }}
        onConfirm={() => void confirmStatusChange()}
      />
    </div>
  );
}
