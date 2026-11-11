import { useEffect, useMemo, useState } from "react"
import { Plus, Trash2 } from "lucide-react"

import { getApiErrorMessage } from "@/lib/apiError"
import { STATUS_TONE_CLASS } from "@/lib/statusStyles"
import { supplierApiService } from "@/services/supplierApiService"
import type { ApiSupplier } from "@/types"
import { DatePicker } from "@/components/common/DatePicker"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

// ─── INTERFACES ───
interface ReceiptItem {
  productId: string
  productName: string
  qty: number
  unit: string
  unitPrice: number
  totalPrice: number
  expiryDate: string | null
  batchNumber: string
}
function localDateToday() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

const formatVND = (n: number) => n.toLocaleString("vi-VN") + " ₫"
const formatDate = (s: string) => new Date(s).toLocaleDateString("vi-VN")

// ─── MOCK DATA ───
// Receipts below are still mock (stock-in wiring is out of scope); their supplierId/supplierName are
// placeholders. The supplier picker itself uses real suppliers from `/api/suppliers`.
const MOCK_RECEIPTS: PurchaseReceipt[] = [
  {
    id: "1", receiptCode: "PN-001", supplierId: "1", supplierName: "Cty TNHH Predma",
    items: [{ productId: "1", productName: "Bột mì số 8", qty: 50, unit: "kg", unitPrice: 38000, totalPrice: 1900000, expiryDate: "2027-06-30", batchNumber: "LOT-BM-001" }],
    totalAmount: 1900000, status: "received", note: "", createdBy: "Staff A", createdAt: "2026-10-01", receivedAt: "2026-10-01",
  },
  {
    id: "2", receiptCode: "PN-002", supplierId: "2", supplierName: "Cty CP Anchor VN",
    items: [{ productId: "3", productName: "Bơ Anchor 1kg", qty: 20, unit: "hộp", unitPrice: 150000, totalPrice: 3000000, expiryDate: "2026-12-31", batchNumber: "LOT-BO-001" }],
    totalAmount: 3000000, status: "draft", note: "Kiểm tra trước khi nhận", createdBy: "Staff B", createdAt: "2026-10-07", receivedAt: null,
  },
]
// TODO: useQuery(['purchase-receipts', status], ...)

const STATUS_TABS: { value: ReceiptStatus | "all"; label: string }[] = [
  { value: "all", label: "Tất cả" },
  { value: "draft", label: "Nháp" },
  { value: "received", label: "Đã nhận" },
  { value: "cancelled", label: "Đã hủy" },
]
const STATUS_BADGE_CLASS: Record<ReceiptStatus, string> = {
  draft: STATUS_TONE_CLASS.warning,
  received: STATUS_TONE_CLASS.success,
  cancelled: STATUS_TONE_CLASS.danger,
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

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingReceipt, setEditingReceipt] = useState<PurchaseReceipt | null>(null)
  const [suppliers, setSuppliers] = useState<ApiSupplier[]>([])
  const [suppliersError, setSuppliersError] = useState<string | null>(null)
  const [supplierId, setSupplierId] = useState("")

  useEffect(() => {
    // Backend page size is unbounded for this lookup in practice; 200 covers a dropdown.
    supplierApiService
      .list({ page: 0, size: 200, sort: "supplierName,asc" })
      .then((page) => setSuppliers(page.content))
      .catch((e) => setSuppliersError(getApiErrorMessage(e, "Không tải được danh sách nhà cung cấp.")))
  }, [])
  const [note, setNote] = useState("")
  const [rows, setRows] = useState<DraftRow[]>([EMPTY_ROW])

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

  function openCreateDialog() {
    setEditingReceipt(null)
    setSupplierId(suppliers[0]?.supplierId ?? "")
    setNote("")
    setRows([EMPTY_ROW])
    setDialogOpen(true)
  }

  function openEditDialog(receipt: PurchaseReceipt) {
    setEditingReceipt(receipt)
    // Mock receipts carry placeholder ids, so fall back to matching the supplier by name.
    const match =
      suppliers.find((s) => s.supplierId === receipt.supplierId) ??
      suppliers.find((s) => s.supplierName === receipt.supplierName)
    setSupplierId(match?.supplierId ?? "")
    setNote(receipt.note)
    setRows(
      receipt.items.map((item) => ({
        productName: item.productName,
        qty: String(item.qty),
        unit: item.unit,
        unitPrice: String(item.unitPrice),
        expiryDate: item.expiryDate ?? "",
        batchNumber: item.batchNumber,
      }))
    )
    setDialogOpen(true)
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

      <Sheet open={!!viewTarget} onOpenChange={(open) => !open && setViewTarget(null)}>
        <SheetContent className="sm:max-w-[520px]">
          {viewTarget && (
            <>
              <SheetHeader>
                <SheetTitle>{viewTarget.receiptCode}</SheetTitle>
                <SheetDescription>{viewTarget.supplierName} · {formatDate(viewTarget.createdAt)}</SheetDescription>
              </SheetHeader>
              <div className="flex flex-col gap-3 px-4">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Tên</TableHead>
                      <TableHead>SL</TableHead>
                      <TableHead>ĐV</TableHead>
                      <TableHead>Đơn giá</TableHead>
                      <TableHead>Thành tiền</TableHead>
                      <TableHead>HSD</TableHead>
                      <TableHead>Số lô</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {viewTarget.items.map((item, i) => (
                      <TableRow key={i}>
                        <TableCell className="font-medium">{item.productName}</TableCell>
                        <TableCell>{item.qty}</TableCell>
                        <TableCell>{item.unit}</TableCell>
                        <TableCell>{formatVND(item.unitPrice)}</TableCell>
                        <TableCell>{formatVND(item.totalPrice)}</TableCell>
                        <TableCell className="text-muted-foreground">{item.expiryDate ? formatDate(item.expiryDate) : "—"}</TableCell>
                        <TableCell className="text-muted-foreground">{item.batchNumber}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                <div className="flex justify-between border-t pt-3 text-base font-bold">
                  <span>Tổng cộng</span>
                  <span>{formatVND(viewTarget.totalAmount)}</span>
                </div>
                {viewTarget.note && <p className="text-sm text-muted-foreground italic">{viewTarget.note}</p>}
              </div>
            </div>
          </>}
        </SheetContent>
      </Sheet>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="flex max-h-[85vh] w-auto max-w-[95vw] flex-col sm:max-w-5xl">
          <DialogHeader>
            <DialogTitle>{editingReceipt ? "Sửa phiếu nhập" : "Tạo phiếu nhập"}</DialogTitle>
            <DialogDescription>Nhập thông tin phiếu nhập hàng từ nhà cung cấp.</DialogDescription>
          </DialogHeader>
          <div className="grid min-h-0 flex-1 gap-4 overflow-y-auto pr-1">
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-2">
                <Label>Nhà cung cấp*</Label>
                <Select value={supplierId} onValueChange={setSupplierId}>
                  <SelectTrigger className="w-full"><SelectValue placeholder="Chọn nhà cung cấp" /></SelectTrigger>
                  <SelectContent>
                    {suppliers.map((s) => (
                      <SelectItem key={s.supplierId} value={s.supplierId}>{s.supplierName}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {suppliersError && <p className="text-xs text-destructive">{suppliersError}</p>}
              </div>
              <div className="grid gap-2">
                <Label htmlFor="pr-note">Ghi chú</Label>
                <Textarea id="pr-note" className="min-h-9" value={note} onChange={(e) => setNote(e.target.value)} />
              </div>
              <div className="grid gap-2"><Label>Ngày nhập*</Label><Input type="datetime-local" required min={editingId ? undefined : minimumReceiptDate} value={receiptDate} onChange={(event) => setReceiptDate(event.target.value)} /></div>
              <div className="grid gap-2"><Label>Số tiền đã trả</Label><Input type="number" min="0" step="0.01" value={paidAmount} onChange={(event) => setPaidAmount(event.target.value)} /></div>
              <div className="grid gap-2"><Label>Ghi chú</Label><Input value={noteText} onChange={(event) => setNoteText(event.target.value)} /></div>
            </div>

            <div className="rounded-md border">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="min-w-[160px]">Tên SP*</TableHead>
                      <TableHead className="min-w-[90px]">SL*</TableHead>
                      <TableHead className="min-w-[90px]">ĐV*</TableHead>
                      <TableHead className="min-w-[120px]">Đơn giá*</TableHead>
                      <TableHead className="min-w-[150px]">Ngày HSD</TableHead>
                      <TableHead className="min-w-[120px]">Số lô</TableHead>
                      <TableHead className="min-w-[120px]">Thành tiền</TableHead>
                      <TableHead />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map((row, index) => (
                      <TableRow key={index}>
                        <TableCell><Input value={row.productName} onChange={(e) => updateRow(index, { productName: e.target.value })} /></TableCell>
                        <TableCell><Input type="number" className="w-20" value={row.qty} onChange={(e) => updateRow(index, { qty: e.target.value })} /></TableCell>
                        <TableCell><Input className="w-20" value={row.unit} onChange={(e) => updateRow(index, { unit: e.target.value })} /></TableCell>
                        <TableCell><Input type="number" className="w-28" value={row.unitPrice} onChange={(e) => updateRow(index, { unitPrice: e.target.value })} /></TableCell>
                        <TableCell><DatePicker className="w-36" value={row.expiryDate} onChange={(v) => updateRow(index, { expiryDate: v })} /></TableCell>
                        <TableCell><Input className="w-28" value={row.batchNumber} onChange={(e) => updateRow(index, { batchNumber: e.target.value })} /></TableCell>
                        <TableCell className="whitespace-nowrap text-muted-foreground">{formatVND((Number(row.qty) || 0) * (Number(row.unitPrice) || 0))}</TableCell>
                        <TableCell>
                          <Button type="button" variant="ghost" size="icon-sm" onClick={() => removeRow(index)} disabled={rows.length === 1}>
                            <Trash2 className="size-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <div className="flex items-center justify-between border-t p-3">
                <Button type="button" variant="outline" size="sm" onClick={addRow}>
                  <Plus className="size-4" /> Thêm dòng
                </Button>
                <p className="text-sm font-semibold">Tổng cộng: {formatVND(draftTotal)}</p>
              </div>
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
