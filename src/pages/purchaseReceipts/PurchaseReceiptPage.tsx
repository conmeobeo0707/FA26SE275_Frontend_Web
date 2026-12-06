import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQueries, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import {
  SortableTableHead,
  type SortDir,
} from "@/components/common/SortableTableHead";
import { PageHeader } from "@/components/common/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataPagination } from "@/components/common/DataPagination";
import { Card, CardContent } from "@/components/ui/card";
import { ConfirmationDialog } from "@/components/common/ConfirmationDialog";
import { PurchaseReceiptSummaryCards } from "./PurchaseReceiptSummaryCards";
import { DatePicker } from "@/components/common/DatePicker";
import { DateTimePicker } from "@/components/common/DateTimePicker";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { SupplierPicker } from "@/components/suppliers/SupplierPicker";
import { TableRowsSkeleton } from "@/components/ui/skeleton-patterns";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { productApiService } from "@/services/productApiService";
import { stockInService } from "@/services/stockInService";
import { supplierApiService } from "@/services/supplierApiService";
import { getApiErrorMessage } from "@/lib/apiError";
import { formatDateTime, formatVND } from "@/lib/format";
import { STATUS_TONE_CLASS } from "@/lib/statusStyles";
import { NOTE_STATUS_TONE, STOCK_IN_STATUS_LABEL } from "@/lib/stockNoteStatus";
import type {
  ApiProduct,
  ApiStockInDetail,
  ApiStockInNote,
  ApiNoteStatus,
  StockInItemRequest,
} from "@/types";
import { useUrlPage, useUrlState } from "@/hooks/useUrlState";
import { LIST_PAGE_SIZE } from "@/lib/pagination";

const STATUS_TAB_VALUES = ["ALL", "PENDING", "COMPLETED", "CANCELLED"] as const satisfies readonly (ApiNoteStatus | "ALL")[];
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

function currentReceiptDateTime() {
  const parts = Object.fromEntries(
    receiptDateFormatter.formatToParts(new Date()).map(({ type, value }) => [type, value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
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

const EMPTY_ROW: DraftRow = {
  productId: "",
  unitId: "",
  quantity: "",
  unitPrice: "",
  expiryDate: "",
};

type SortField = "totalAmount" | "paidAmount" | "debtAmount" | "receiptDate";

export default function PurchaseReceiptPage() {
  const [notes, setNotes] = useState<ApiStockInNote[]>([]);
  const queryClient = useQueryClient();
  const [products, setProducts] = useState<ApiProduct[]>([]);
  // Status tab, page and search keyword live in the URL (survive reload/Back, shareable).
  const [status, setStatus] = useUrlState<ApiNoteStatus | "ALL">("status", "ALL", STATUS_TAB_VALUES);
  const [page, setPage] = useUrlPage();
  const [keyword, setKeyword] = useUrlState("q", "");
  const [totalPages, setTotalPages] = useState(0);
  const latestNotesRequest = useRef(0);
  const [isLoading, setIsLoading] = useState(true);
  /** Bumped after a successful action so the KPI cards reload. */
  const [summaryKey, setSummaryKey] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [pendingStatusChange, setPendingStatusChange] = useState<{
    stockInNote: ApiStockInNote;
    action: "complete" | "cancel";
  } | null>(null);
  const [isChangingStatus, setIsChangingStatus] = useState(false);
  const [statusChangeError, setStatusChangeError] = useState<string | null>(
    null,
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [detail, setDetail] = useState<ApiStockInDetail | null>(null);
  const [supplierId, setSupplierId] = useState("");
  const [receiptDate, setReceiptDate] = useState("");
  const [paidAmount, setPaidAmount] = useState("0");
  const [noteText, setNoteText] = useState("");
  const [rows, setRows] = useState<DraftRow[]>([{ ...EMPTY_ROW }]);
  const [sortField, setSortField] = useState<SortField | null>(null);
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const maxReceiptDate = currentReceiptDateTime();

  const supplierIds = [...new Set([
    ...notes.map((note) => note.supplierId),
    detail?.note.supplierId,
    dialogOpen ? supplierId : undefined,
  ].filter((id): id is string => Boolean(id)))];
  const supplierQueries = useQueries({
    queries: supplierIds.map((id) => ({
      queryKey: ["purchase-receipt-supplier", id],
      queryFn: () => supplierApiService.get(id),
      staleTime: 30_000,
    })),
  });
  const supplierNames = new Map(supplierQueries.flatMap(({ data }) =>
    data ? [[data.supplierId, data.supplierName] as const] : [],
  ));
  const productById = useMemo(
    () => new Map(products.map((product) => [product.productId, product])),
    [products],
  );
  const totalAmount = rows.reduce(
    (total, row) =>
      total + (Number(row.quantity) || 0) * (Number(row.unitPrice) || 0),
    0,
  );

  function handleSort(field: SortField) {
    setPage(0);
    if (sortField !== field) {
      setSortField(field);
      setSortDir("asc");
    } else {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    }
  }

  const loadNotes = useCallback(async () => {
    const requestId = ++latestNotesRequest.current;
    setIsLoading(true);
    setError(null);
    try {
      const result = await stockInService.list({
        keyword: keyword.trim() || undefined,
        status: status === "ALL" ? undefined : status,
        page,
        size: LIST_PAGE_SIZE,
        sort: sortField ? `${sortField},${sortDir}` : "createdAt,desc",
      });
      if (requestId !== latestNotesRequest.current) return;
      setNotes(result.content);
      setTotalPages(result.totalPages);
    } catch {
      if (requestId === latestNotesRequest.current) setError("Không thể tải danh sách phiếu nhập.");
    } finally {
      if (requestId === latestNotesRequest.current) setIsLoading(false);
    }
  }, [page, status, sortField, sortDir, keyword]);

  useEffect(() => {
    void loadNotes();
  }, [loadNotes]);

  useEffect(() => {
    let active = true;
    productApiService.listAll({ sort: "name,asc" })
      .then((result) => { if (active) setProducts(result); })
      .catch(() => { if (active) setError("Không thể tải danh sách sản phẩm."); });
    return () => { active = false; };
  }, []);

  function resetForm() {
    setEditingId(null);
    setSupplierId("");
    setReceiptDate(currentReceiptDateTime());
    setPaidAmount("0");
    setNoteText("");
    setRows([{ ...EMPTY_ROW }]);
    setFormError(null);
  }

  function updateRow(index: number, patch: Partial<DraftRow>) {
    setRows((currentRows) =>
      currentRows.map((row, rowIndex) => {
        if (rowIndex !== index) return row;
        const nextRow = { ...row, ...patch };
        if (patch.productId) {
          const product = productById.get(patch.productId);
          const baseUnit =
            product?.units.find((unit) => unit.base) ?? product?.units[0];
          nextRow.unitId = baseUnit?.unitId ?? "";
        }
        return nextRow;
      }),
    );
  }

  async function openEdit(stockInNote: ApiStockInNote) {
    setError(null);
    try {
      const stockInDetail = await stockInService.get(stockInNote.noteId);
      setDetail(null);
      setFormError(null);
      setEditingId(stockInNote.noteId);
      setSupplierId(stockInDetail.note.supplierId);
      setReceiptDate(
        stockInDetail.note.receiptDate
          ? stockInDetail.note.receiptDate.slice(0, 16)
          : "",
      );
      setPaidAmount(String(stockInDetail.note.paidAmount ?? 0));
      setNoteText(stockInDetail.note.note ?? "");
      setRows(
        stockInDetail.items.map((item) => ({
          productId: item.productId,
          unitId: item.unitId,
          quantity: String(item.quantity),
          unitPrice: String(item.unitPrice),
          expiryDate: item.expiryDate ?? "",
        })),
      );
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
    if (!supplierId) {
      setFormError("Vui lòng chọn nhà cung cấp.");
      return;
    }
    if (receiptDate && receiptDate > currentReceiptDateTime()) {
      setFormError("Ngày nhập không được ở tương lai.");
      return;
    }
    const today = localDateToday();
    if (
      rows.some(
        (row) =>
          !row.productId ||
          !row.unitId ||
          !row.expiryDate ||
          row.expiryDate < today ||
          !Number.isFinite(Number(row.quantity)) ||
          Number(row.quantity) <= 0 ||
          !Number.isFinite(Number(row.unitPrice)) ||
          Number(row.unitPrice) <= 0,
      )
    ) {
      setFormError(
        "Mỗi dòng cần có sản phẩm, đơn vị, hạn sử dụng từ hôm nay trở đi, số lượng lớn hơn 0 và đơn giá lớn hơn 0.",
      );
      return;
    }
    if (Number(paidAmount) > totalAmount) {
      setFormError("Số tiền đã trả không được vượt quá tổng tiền hàng.");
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
      setSummaryKey((k) => k + 1);
      await loadNotes();
    } catch (saveError) {
      setFormError(
        getApiErrorMessage(
          saveError,
          "Không thể lưu phiếu nhập. Hãy kiểm tra dữ liệu nhập và trạng thái phiếu.",
        ),
      );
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
      if (action === "complete")
        await stockInService.complete(stockInNote.noteId);
      else await stockInService.cancel(stockInNote.noteId);
      setPendingStatusChange(null);
      setSummaryKey((k) => k + 1);
      await loadNotes();
    } catch {
      setStatusChangeError(
        action === "complete"
          ? "Không thể hoàn tất phiếu nhập. Hãy kiểm tra trạng thái và dữ liệu của phiếu."
          : "Không thể hủy phiếu nhập. Hãy kiểm tra trạng thái phiếu.",
      );
    } finally {
      setIsChangingStatus(false);
    }
  }

  function productName(productId: string) {
    return productById.get(productId)?.name ?? "Không rõ sản phẩm";
  }
  function unitName(productId: string, unitId: string) {
    return (
      productById.get(productId)?.units.find((unit) => unit.unitId === unitId)
        ?.unitName ?? "—"
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Phiếu nhập hàng" />

      <PurchaseReceiptSummaryCards refreshKey={summaryKey} />

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs
          value={status}
          onValueChange={(value) => {
            setStatus(value as ApiNoteStatus | "ALL");
            setPage(0);
          }}
        >
          <TabsList className="h-auto flex-wrap">
            {STATUS_TAB_VALUES.map(
              (tab) => (
                <TabsTrigger key={tab} value={tab}>
                  {tab === "ALL" ? "Tất cả" : STOCK_IN_STATUS_LABEL[tab]}
                </TabsTrigger>
              ),
            )}
          </TabsList>
        </Tabs>
        <Button
          onClick={() => {
            resetForm();
            setError(null);
            setFormError(null);
            setDialogOpen(true);
          }}
          disabled={!products.length}
        >
          <Plus className="size-4" /> Tạo phiếu nhập
        </Button>
      </div>

      <Input aria-label="Tìm theo mã phiếu" placeholder="Tìm theo mã phiếu..." maxLength={100}
        value={keyword} onChange={(event) => { setKeyword(event.target.value); setPage(0); }}
        className="sm:max-w-sm" />
      <Card>
        <CardContent className="p-0">
          {(
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mã phiếu</TableHead>
                  <TableHead>Nhà cung cấp</TableHead>
                  <SortableTableHead
                    label="Tổng tiền"
                    field="totalAmount"
                    sortField={sortField}
                    sortDir={sortDir}
                    onSort={handleSort}
                    className="text-right"
                  />
                  <SortableTableHead
                    label="Đã trả"
                    field="paidAmount"
                    sortField={sortField}
                    sortDir={sortDir}
                    onSort={handleSort}
                    className="text-right"
                  />
                  <SortableTableHead
                    label="Còn nợ"
                    field="debtAmount"
                    sortField={sortField}
                    sortDir={sortDir}
                    onSort={handleSort}
                    className="text-right"
                  />
                  <TableHead>Trạng thái</TableHead>
                  <SortableTableHead
                    label="Ngày nhập"
                    field="receiptDate"
                    sortField={sortField}
                    sortDir={sortDir}
                    onSort={handleSort}
                  />
                  <TableHead className="text-right"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={8} className="p-0">
                      <TableRowsSkeleton columns={["text", "text", "text", "text", "text", "badge", "text", "actions"]} />
                    </TableCell>
                  </TableRow>
                ) : notes.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={8}
                      className="py-12 text-center text-muted-foreground"
                    >
                      Chưa có phiếu nhập
                    </TableCell>
                  </TableRow>
                ) : (
                  notes.map((stockInNote) => (
                    <TableRow key={stockInNote.noteId}>
                      <TableCell className="font-medium">
                        {stockInNote.code}
                      </TableCell>
                      <TableCell>
                        {supplierNames.get(stockInNote.supplierId) ?? "Không rõ nhà cung cấp"}
                      </TableCell>
                      <TableCell className="text-right">
                        {formatVND(stockInNote.totalAmount)}
                      </TableCell>
                      <TableCell className="text-right">{formatVND(stockInNote.paidAmount)}</TableCell>
                      <TableCell className="text-right">{formatVND(stockInNote.debtAmount)}</TableCell>
                      <TableCell>
                        <Badge className={STATUS_TONE_CLASS[NOTE_STATUS_TONE[stockInNote.status]]}>
                          {STOCK_IN_STATUS_LABEL[stockInNote.status]}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {formatDateTime(stockInNote.receiptDate)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => void viewDetails(stockInNote)}
                        >
                          Xem
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <DataPagination
        page={page + 1}
        totalPages={totalPages}
        onPageChange={(p) => setPage(p - 1)}
      />

      <Sheet open={!!detail} onOpenChange={(open) => !open && setDetail(null)}>
        <SheetContent className="sm:max-w-2xl overflow-y-auto">
          {detail && (
            <>
              <SheetHeader>
                <SheetTitle className="pr-8">{detail.note.code}</SheetTitle>
                <SheetDescription>
                  {supplierNames.get(detail.note.supplierId) ?? "Không rõ nhà cung cấp"}{" "}
                  · {formatDateTime(detail.note.receiptDate)}
                </SheetDescription>
                <Badge className={`w-fit ${STATUS_TONE_CLASS[NOTE_STATUS_TONE[detail.note.status]]}`}>
                  {STOCK_IN_STATUS_LABEL[detail.note.status]}
                </Badge>
              </SheetHeader>
              <div className="px-4">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Sản phẩm</TableHead>
                      <TableHead className="text-right">Số lượng</TableHead>
                      <TableHead>Đơn vị</TableHead>
                      <TableHead className="text-right">Đơn giá</TableHead>
                      <TableHead>Hạn sử dụng</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {detail.items.map((item) => (
                      <TableRow key={item.itemId}>
                        <TableCell>{productName(item.productId)}</TableCell>
                        <TableCell className="text-right">{item.quantity}</TableCell>
                        <TableCell>
                          {unitName(item.productId, item.unitId)}
                        </TableCell>
                        <TableCell className="text-right">{formatVND(item.unitPrice)}</TableCell>
                        <TableCell>{item.expiryDate ?? "—"}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                <div className="mt-4 grid gap-1 border-t pt-3 text-sm">
                  <p>
                    Tổng tiền:{" "}
                    <strong>{formatVND(detail.note.totalAmount)}</strong>
                  </p>
                  <p>
                    Đã thanh toán: {formatVND(detail.note.paidAmount)} · Còn nợ:{" "}
                    {formatVND(detail.note.debtAmount)}
                  </p>
                  {detail.note.note && (
                    <p className="text-muted-foreground">
                      Ghi chú: {detail.note.note}
                    </p>
                  )}
                </div>
              </div>
              {detail.note.status === "PENDING" && (
                <SheetFooter className="flex-row items-center justify-between gap-2 border-t">
                  <Button
                    variant="outline"
                    className="border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
                    onClick={() => {
                      const stockInNote = detail.note;
                      setDetail(null);
                      setStatusChangeError(null);
                      setPendingStatusChange({ stockInNote, action: "cancel" });
                    }}
                  >
                    Hủy phiếu
                  </Button>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      onClick={() => {
                        const note = detail.note;
                        setDetail(null);
                        void openEdit(note);
                      }}
                    >
                      Sửa phiếu
                    </Button>
                    <Button
                      onClick={() => {
                        const stockInNote = detail.note;
                        setDetail(null);
                        setStatusChangeError(null);
                        setPendingStatusChange({ stockInNote, action: "complete" });
                      }}
                    >
                      Hoàn tất
                    </Button>
                  </div>
                </SheetFooter>
              )}
            </>
          )}
        </SheetContent>
      </Sheet>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-5xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingId ? "Cập nhật phiếu nhập" : "Tạo phiếu nhập"}
            </DialogTitle>
            <DialogDescription>
              Phiếu được lưu ở trạng thái chờ xử lý cho đến khi hoàn tất.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4">
            {formError && (
              <p
                role="alert"
                className="rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive"
              >
                {formError}
              </p>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="purchase-receipt-supplier">Nhà cung cấp*</Label>
                <SupplierPicker
                  id="purchase-receipt-supplier"
                  value={supplierId}
                  selectedName={supplierNames.get(supplierId)}
                  disabled={isSaving}
                  onSelect={(supplier) => {
                    queryClient.setQueryData(["purchase-receipt-supplier", supplier.supplierId], supplier);
                    setSupplierId(supplier.supplierId);
                  }}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="receipt-date">Ngày nhập (giờ Việt Nam)</Label>
                <DateTimePicker
                  id="receipt-date"
                  value={receiptDate}
                  onChange={setReceiptDate}
                  maxDate={new Date(maxReceiptDate)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="receipt-paid-amount">Số tiền đã trả</Label>
                <Input
                  id="receipt-paid-amount"
                  type="number"
                  min="0"
                  step="1000"
                  value={paidAmount}
                  onChange={(event) => setPaidAmount(event.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="receipt-note">Ghi chú</Label>
                <Textarea
                  id="receipt-note"
                  className="min-h-9"
                  value={noteText}
                  onChange={(event) => setNoteText(event.target.value)}
                />
              </div>
            </div>
            <div className="flex items-center justify-between">
              <h2 className="font-medium">Sản phẩm nhập</h2>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  setRows((current) => [...current, { ...EMPTY_ROW }])
                }
              >
                <Plus className="size-4" /> Thêm dòng
              </Button>
            </div>
            <div className="grid gap-3">
              {rows.map((row, index) => {
                const product = productById.get(row.productId);
                return (
                  <div
                    key={index}
                    className="grid items-end gap-2 rounded-md border p-3 sm:grid-cols-6"
                  >
                    <div className="grid min-w-0 gap-1 sm:col-span-2">
                      <Label htmlFor={`receipt-product-${index}`}>Sản phẩm*</Label>
                      <Select
                        value={row.productId}
                        onValueChange={(value) =>
                          updateRow(index, { productId: value })
                        }
                      >
                        <SelectTrigger id={`receipt-product-${index}`} className="w-full">
                          <SelectValue placeholder="Chọn sản phẩm" />
                        </SelectTrigger>
                        <SelectContent>
                          {products
                            .filter(
                              (item) => !item.combo && (item.status !== "DISCONTINUE" || item.productId === row.productId),
                            )
                            .map((item) => (
                              <SelectItem
                                key={item.productId}
                                value={item.productId}
                              >
                                {item.name} · {item.sku}
                              </SelectItem>
                            ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="grid min-w-0 gap-1">
                      <Label htmlFor={`receipt-unit-${index}`}>Đơn vị*</Label>
                      <Select
                        value={row.unitId}
                        onValueChange={(value) =>
                          updateRow(index, { unitId: value })
                        }
                        disabled={!product}
                      >
                        <SelectTrigger id={`receipt-unit-${index}`} className="w-full">
                          <SelectValue placeholder="Đơn vị" />
                        </SelectTrigger>
                        <SelectContent>
                          {product?.units
                            .filter(
                              (unit) =>
                                unit.status === undefined ||
                                unit.status === "ACTIVE",
                            )
                            .map((unit) => (
                              <SelectItem key={unit.unitId} value={unit.unitId}>
                                {unit.unitName}
                              </SelectItem>
                            ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="grid min-w-0 gap-1">
                      <Label htmlFor={`receipt-quantity-${index}`}>Số lượng*</Label>
                      <Input
                        id={`receipt-quantity-${index}`}
                        type="number"
                        min="0"
                        step="1"
                        required
                        value={row.quantity}
                        onChange={(event) =>
                          updateRow(index, { quantity: event.target.value })
                        }
                      />
                    </div>
                    <div className="grid min-w-0 gap-1">
                      <Label htmlFor={`receipt-unit-price-${index}`}>Đơn giá*</Label>
                      <Input
                        id={`receipt-unit-price-${index}`}
                        type="number"
                        min="0"
                        step="1000"
                        required
                        value={row.unitPrice}
                        onChange={(event) =>
                          updateRow(index, { unitPrice: event.target.value })
                        }
                      />
                    </div>
                    <div className="grid min-w-0 gap-1 sm:col-span-2">
                      <Label htmlFor={`receipt-expiry-${index}`}>Hạn sử dụng*</Label>
                      <DatePicker
                        id={`receipt-expiry-${index}`}
                        value={row.expiryDate}
                        onChange={(value) =>
                          updateRow(index, { expiryDate: value })
                        }
                        minDate={new Date(localDateToday())}
                      />
                    </div>
                    <div className="sm:col-span-4 flex items-center justify-between text-sm text-muted-foreground">
                      <span>
                        Thành tiền:{" "}
                        {formatVND(
                          (Number(row.quantity) || 0) *
                            (Number(row.unitPrice) || 0),
                        )}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        onClick={() =>
                          setRows((current) =>
                            current.filter((_, rowIndex) => rowIndex !== index),
                          )
                        }
                        disabled={rows.length === 1}
                        aria-label="Xóa dòng"
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="flex flex-wrap justify-between gap-2 border-t pt-3">
              <span>
                Tổng tiền hàng: <strong>{formatVND(totalAmount)}</strong>
              </span>
              <span>
                Còn nợ dự kiến:{" "}
                <strong>
                  {formatVND(
                    Math.max(0, totalAmount - (Number(paidAmount) || 0)),
                  )}
                </strong>
              </span>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Đóng
            </Button>
            <Button onClick={() => void saveNote()} disabled={isSaving}>
              {isSaving ? "Đang lưu…" : "Lưu phiếu"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmationDialog
        open={!!pendingStatusChange}
        title={
          pendingStatusChange?.action === "complete"
            ? "Hoàn tất phiếu nhập?"
            : "Hủy phiếu nhập?"
        }
        description={
          pendingStatusChange?.action === "complete"
            ? `Xác nhận hoàn tất phiếu ${pendingStatusChange.stockInNote.code}. Hệ thống sẽ tạo lô hàng và cập nhật tồn kho.`
            : `Xác nhận hủy phiếu ${pendingStatusChange?.stockInNote.code}. Phiếu đã hủy sẽ không thể hoàn tất.`
        }
        confirmLabel={
          pendingStatusChange?.action === "complete"
            ? "Hoàn tất phiếu"
            : "Hủy phiếu"
        }
        destructive={pendingStatusChange?.action === "cancel"}
        isLoading={isChangingStatus}
        error={statusChangeError}
        onOpenChange={(open) => {
          if (!open) setPendingStatusChange(null);
        }}
        onConfirm={() => void confirmStatusChange()}
      />
    </div>
  );
}
