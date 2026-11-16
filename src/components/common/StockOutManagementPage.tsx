import { useCallback, useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ConfirmationDialog } from "@/components/common/ConfirmationDialog";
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
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { inventoryService } from "@/services/inventoryService";
import { productApiService } from "@/services/productApiService";
import { stockOutService } from "@/services/stockOutService";
import { formatDateTime } from "@/lib/format";
import { STATUS_TONE_CLASS } from "@/lib/statusStyles";
import type { ApiNoteStatus, ApiProduct, ApiStockLot, ApiStockOutDetail, ApiStockOutNote, StockOutItemRequest } from "@/types";

const PAGE_SIZE = 10;
const STATUS_LABEL: Record<ApiNoteStatus, string> = { PENDING: "Chờ xử lý", COMPLETED: "Đã hoàn tất", CANCELLED: "Đã hủy" };
const STATUS_CLASS: Record<ApiNoteStatus, string> = { PENDING: STATUS_TONE_CLASS.warning, COMPLETED: STATUS_TONE_CLASS.success, CANCELLED: STATUS_TONE_CLASS.danger };
const money = (amount: number) => amount.toLocaleString("vi-VN") + " ₫";
interface Row {
  productId: string;
  unitId: string;
  lotId: string;
  quantity: string;
}
const emptyRow = (): Row => ({
  productId: "",
  unitId: "",
  lotId: "",
  quantity: "",
});
interface Row { productId: string; unitId: string; lotId: string; quantity: string }
interface WastePeriodSummary { noteCount: number; totalCost: number }
const emptyRow = (): Row => ({ productId: "", unitId: "", lotId: "", quantity: "" });

function getPeriodSummaries(notes: ApiStockOutNote[]): { week: WastePeriodSummary; month: WastePeriodSummary } {
  const now = new Date();
  const weekStart = new Date(now);
  weekStart.setHours(0, 0, 0, 0);
  weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7));
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const summaries = {
    week: { noteCount: 0, totalCost: 0 },
    month: { noteCount: 0, totalCost: 0 },
  };

  for (const stockOutNote of notes) {
    // A disposal affects inventory when it is completed, so use updatedAt
    // rather than the note creation date (which may have been PENDING).
    const completedAt = new Date(stockOutNote.updatedAt);
    if (Number.isNaN(completedAt.getTime()) || completedAt > now) continue;
    if (completedAt >= weekStart) {
      summaries.week.noteCount += 1;
      summaries.week.totalCost += stockOutNote.totalCost;
    }
    if (completedAt >= monthStart) {
      summaries.month.noteCount += 1;
      summaries.month.totalCost += stockOutNote.totalCost;
    }
  }
  return summaries;
}

export function StockOutManagementPage() {
  const [notes, setNotes] = useState<ApiStockOutNote[]>([]);
  const [wasteSummary, setWasteSummary] = useState<{ week: WastePeriodSummary; month: WastePeriodSummary }>({
    week: { noteCount: 0, totalCost: 0 },
    month: { noteCount: 0, totalCost: 0 },
  });
  const [reportLoading, setReportLoading] = useState(true);
  const [reportError, setReportError] = useState<string | null>(null);
  const [products, setProducts] = useState<ApiProduct[]>([]);
  const [lotsByProduct, setLotsByProduct] = useState<
    Record<string, ApiStockLot[]>
  >({});
  const [status, setStatus] = useState<ApiNoteStatus | "ALL">("ALL");
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [detail, setDetail] = useState<ApiStockOutDetail | null>(null);
  const [pendingStatusUpdate, setPendingStatusUpdate] = useState<{
    note: ApiStockOutNote;
    action: "complete" | "cancel";
  } | null>(null);
  const [statusUpdateError, setStatusUpdateError] = useState<string | null>(
    null,
  );
  const [rows, setRows] = useState<Row[]>([emptyRow()]);
  const [reason, setReason] = useState("EXPIRED");
  const [noteText, setNoteText] = useState("");
  const productMap = useMemo(
    () => new Map(products.map((product) => [product.productId, product])),
    [products],
  );

  const loadNotes = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await stockOutService.list({
        type: "DISPOSAL",
        status: status === "ALL" ? undefined : status,
        page,
        size: PAGE_SIZE,
        sort: "createdAt,desc",
      });
      setNotes(result.content);
      setTotalPages(result.totalPages);
    } catch {
      setError("Không thể tải danh sách phiếu xuất hủy.");
    } finally {
      setLoading(false);
    }
  }, [page, status]);

  const loadWasteSummary = useCallback(async () => {
    setReportLoading(true);
    setReportError(null);
    try {
      const firstPage = await stockOutService.list({ type: "DISPOSAL", status: "COMPLETED", page: 0, size: 100, sort: "updatedAt,desc" });
      const remainingPages = await Promise.all(
        Array.from({ length: Math.max(0, firstPage.totalPages - 1) }, (_, index) =>
          stockOutService.list({ type: "DISPOSAL", status: "COMPLETED", page: index + 1, size: 100, sort: "updatedAt,desc" }),
        ),
      );
      const completedNotes = [firstPage, ...remainingPages].flatMap((result) => result.content);
      setWasteSummary(getPeriodSummaries(completedNotes));
    } catch {
      setReportError("Không thể tải báo cáo xuất hủy theo tuần và tháng.");
    } finally {
      setReportLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadNotes();
  }, [loadNotes]);
  useEffect(() => {
    productApiService
      .listAll({ sort: "name,asc" })
      .then((result) =>
        setProducts(
          result.filter(
            (product) => !product.combo && product.status === "ACTIVE",
          ),
        ),
      )
      .catch(() => setError("Không thể tải sản phẩm."));
  }, []);
  useEffect(() => { void loadNotes(); }, [loadNotes]);
  useEffect(() => { void loadWasteSummary(); }, [loadWasteSummary]);
  useEffect(() => { productApiService.listAll({ sort: "name,asc" }).then((result) => setProducts(result.filter((product) => !product.combo && product.status === "ACTIVE"))).catch(() => setError("Không thể tải sản phẩm.")); }, []);

  async function loadLots(productId: string) {
    try {
      const lots = await inventoryService.lots(productId);
      setLotsByProduct((current) => ({
        ...current,
        [productId]: lots.filter(
          (lot) => lot.currentQuantity > 0 && lot.status !== "CANCELED",
        ),
      }));
    } catch {
      setError("Không thể tải lô của sản phẩm.");
    }
  }

  function updateRow(index: number, patch: Partial<Row>) {
    setRows((current) =>
      current.map((row, rowIndex) =>
        rowIndex === index ? { ...row, ...patch } : row,
      ),
    );
    if (patch.productId) {
      const product = productMap.get(patch.productId);
      const baseUnit =
        product?.units.find((unit) => unit.base) ?? product?.units[0];
      setRows((current) =>
        current.map((row, rowIndex) =>
          rowIndex === index
            ? {
                ...row,
                productId: patch.productId!,
                unitId: baseUnit?.unitId ?? "",
                lotId: "",
              }
            : row,
        ),
      );
      void loadLots(patch.productId);
    }
  }

  async function createDisposal() {
    if (
      rows.some(
        (row) =>
          !row.productId ||
          !row.unitId ||
          !row.lotId ||
          !Number.isFinite(Number(row.quantity)) ||
          Number(row.quantity) <= 0,
      )
    ) {
      setError("Chọn sản phẩm, lô và số lượng hợp lệ cho từng dòng.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const items: StockOutItemRequest[] = rows.map((row) => ({
        productId: row.productId,
        unitId: row.unitId,
        lotId: row.lotId,
        quantity: Number(row.quantity),
      }));
      await stockOutService.create({
        type: "DISPOSAL",
        note: `${reason}${noteText.trim() ? `: ${noteText.trim()}` : ""}`,
        items,
      });
      setCreateOpen(false);
      setRows([emptyRow()]);
      setReason("EXPIRED");
      setNoteText("");
      await loadNotes();
    } catch {
      setError(
        "Không thể tạo phiếu xuất hủy. Kiểm tra lô, số lượng và trạng thái kiểm kê.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function confirmStatusUpdate() {
    if (!pendingStatusUpdate) return;
    const { note: stockOutNote, action } = pendingStatusUpdate;
    setStatusUpdateError(null);
    setSaving(true);
    setError(null);
    try {
      if (action === "complete")
        await stockOutService.complete(stockOutNote.noteId);
      else await stockOutService.cancel(stockOutNote.noteId);
      setPendingStatusUpdate(null);
      await loadNotes();
      if (detail?.note.noteId === stockOutNote.noteId)
        setDetail(await stockOutService.get(stockOutNote.noteId));
    } catch {
      setStatusUpdateError(
        action === "complete"
          ? "Không thể hoàn tất phiếu; hãy kiểm tra tồn lô."
          : "Không thể hủy phiếu.",
      );
    } finally {
      setSaving(false);
    }
      await Promise.all([loadNotes(), loadWasteSummary()]);
      if (detail?.note.noteId === stockOutNote.noteId) setDetail(await stockOutService.get(stockOutNote.noteId));
    } catch { setStatusUpdateError(action === "complete" ? "Không thể hoàn tất phiếu; hãy kiểm tra tồn lô." : "Không thể hủy phiếu."); }
    finally { setSaving(false); }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Phiếu xuất hủy</h1>
          <p className="text-sm text-muted-foreground">
            Hàng hết hạn, hư hỏng hoặc thất thoát.
          </p>
        </div>
        <Button
          disabled={!products.length}
          onClick={() => {
            setError(null);
            setRows([emptyRow()]);
            setCreateOpen(true);
          }}
        >
          Tạo phiếu xuất hủy
        </Button>
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {(["ALL", "PENDING", "COMPLETED", "CANCELLED"] as const).map(
          (value) => (
            <Button
              key={value}
              size="sm"
              variant={status === value ? "default" : "outline"}
              onClick={() => {
                setStatus(value);
                setPage(0);
              }}
            >
              {value === "ALL" ? "Tất cả" : STATUS_LABEL[value]}
            </Button>
          ),
        )}
      </div>
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mã phiếu</TableHead>
                <TableHead>Giá vốn</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead>Ngày tạo</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={5} className="py-12 text-center">
                    Đang tải…
                  </TableCell>
                </TableRow>
              ) : notes.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="py-12 text-center">
                    Chưa có phiếu xuất hủy
                  </TableCell>
                </TableRow>
              ) : (
                notes.map((stockOutNote) => (
                  <TableRow key={stockOutNote.noteId}>
                    <TableCell className="font-medium">
                      {stockOutNote.code}
                    </TableCell>
                    <TableCell>{money(stockOutNote.totalCost)}</TableCell>
                    <TableCell>
                      <Badge className={STATUS_CLASS[stockOutNote.status]}>
                        {STATUS_LABEL[stockOutNote.status]}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {formatDateTime(stockOutNote.createdAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          stockOutService
                            .get(stockOutNote.noteId)
                            .then(setDetail)
                            .catch(() =>
                              setError("Không thể tải chi tiết phiếu."),
                            )
                        }
                      >
                        Xem
                      </Button>
                      {stockOutNote.status === "PENDING" && (
                        <>
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={saving}
                            onClick={() => {
                              setStatusUpdateError(null);
                              setPendingStatusUpdate({
                                note: stockOutNote,
                                action: "complete",
                              });
                            }}
                          >
                            Hoàn tất
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={saving}
                            onClick={() => {
                              setStatusUpdateError(null);
                              setPendingStatusUpdate({
                                note: stockOutNote,
                                action: "cancel",
                              });
                            }}
                          >
                            Hủy
                          </Button>
                        </>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      {totalPages > 1 && (
        <div className="flex justify-end items-center gap-3">
          <span className="text-sm">
            Trang {page + 1}/{totalPages}
          </span>
          <Button
            size="sm"
            variant="outline"
            disabled={page === 0}
            onClick={() => setPage((current) => current - 1)}
          >
            Trước
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={page + 1 >= totalPages}
            onClick={() => setPage((current) => current + 1)}
          >
            Sau
          </Button>
        </div>
      )}
      <Sheet open={!!detail} onOpenChange={(open) => !open && setDetail(null)}>
        <SheetContent className="sm:max-w-3xl overflow-y-auto">
          {detail && (
            <>
              <SheetHeader>
                <SheetTitle>{detail.note.code}</SheetTitle>
                <SheetDescription>
                  {detail.note.status} · {detail.note.note ?? ""}
                </SheetDescription>
              </SheetHeader>
              <div className="px-4">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Sản phẩm</TableHead>
                      <TableHead>Lô</TableHead>
                      <TableHead>Số lượng</TableHead>
                      <TableHead>Giá vốn/đv</TableHead>
                      <TableHead>Thành tiền</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {detail.items.map((item) => (
                      <TableRow key={item.itemId}>
                        <TableCell>
                          {productMap.get(item.productId)?.name ??
                            item.productId}
                        </TableCell>
                        <TableCell className="font-mono text-xs">
                          {item.lotId}
                        </TableCell>
                        <TableCell>{item.quantity}</TableCell>
                        <TableCell>{money(item.unitPrice)}</TableCell>
                        <TableCell>{money(item.totalPrice)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                <p className="mt-4">
                  Tổng giá vốn: <strong>{money(detail.note.totalCost)}</strong>
                </p>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Tạo phiếu xuất hủy</DialogTitle>
            <DialogDescription>
              Chọn lô và số lượng. Tồn kho thay đổi khi hoàn tất phiếu.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-1">
              <Label>Lý do</Label>
              <Select value={reason} onValueChange={setReason}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="EXPIRED">Hết hạn</SelectItem>
                  <SelectItem value="DAMAGED">Hư hỏng</SelectItem>
                  <SelectItem value="LOST">Thất thoát</SelectItem>
                  <SelectItem value="OTHER">Khác</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1">
              <Label>Ghi chú</Label>
              <Input
                value={noteText}
                onChange={(event) => setNoteText(event.target.value)}
              />
            </div>
          </div>
          <div className="flex justify-end">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setRows((current) => [...current, emptyRow()])}
            >
              Thêm dòng
            </Button>
          </div>
          <div className="grid gap-3">
            {rows.map((row, index) => {
              const product = productMap.get(row.productId);
              const units =
                product?.units.filter(
                  (unit) =>
                    unit.status === undefined || unit.status === "ACTIVE",
                ) ?? [];
              return (
                <div
                  key={index}
                  className="grid gap-2 rounded border p-3 sm:grid-cols-4"
                >
                  <div className="grid gap-1 sm:col-span-2">
                    <Label>Sản phẩm</Label>
                    <Select
                      value={row.productId}
                      onValueChange={(value) =>
                        updateRow(index, { productId: value })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Chọn sản phẩm" />
                      </SelectTrigger>
                      <SelectContent>
                        {products.map((item) => (
                          <SelectItem
                            key={item.productId}
                            value={item.productId}
                          >
                            {item.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid gap-1">
                    <Label>Lô</Label>
                    <Select
                      value={row.lotId}
                      onValueChange={(value) =>
                        updateRow(index, { lotId: value })
                      }
                      disabled={!row.productId}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Chọn lô" />
                      </SelectTrigger>
                      <SelectContent>
                        {(lotsByProduct[row.productId] ?? []).map((lot) => (
                          <SelectItem key={lot.lotId} value={lot.lotId}>
                            {lot.lotCode} · còn {lot.currentQuantity}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid gap-1">
                    <Label>Đơn vị</Label>
                    <Select
                      value={row.unitId}
                      onValueChange={(value) =>
                        updateRow(index, { unitId: value })
                      }
                      disabled={!product}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Đơn vị" />
                      </SelectTrigger>
                      <SelectContent>
                        {units.map((unit) => (
                          <SelectItem key={unit.unitId} value={unit.unitId}>
                            {unit.unitName}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid gap-1">
                    <Label>Số lượng</Label>
                    <Input
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={row.quantity}
                      onChange={(event) =>
                        updateRow(index, { quantity: event.target.value })
                      }
                    />
                  </div>
                  <div className="sm:col-span-2 flex items-end justify-end">
                    <Button
                      variant="ghost"
                      disabled={rows.length === 1}
                      onClick={() =>
                        setRows((current) =>
                          current.filter((_, rowIndex) => rowIndex !== index),
                        )
                      }
                    >
                      Xóa dòng
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Đóng
            </Button>
            <Button disabled={saving} onClick={() => void createDisposal()}>
              {saving ? "Đang tạo…" : "Tạo phiếu chờ xử lý"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <ConfirmationDialog
        open={!!pendingStatusUpdate}
        title={
          pendingStatusUpdate?.action === "complete"
            ? "Hoàn tất phiếu xuất hủy?"
            : "Hủy phiếu xuất hủy?"
        }
        description={
          pendingStatusUpdate?.action === "complete"
            ? `Xác nhận hoàn tất phiếu ${pendingStatusUpdate.note.code}. Tồn kho của các lô đã chọn sẽ bị trừ.`
            : `Xác nhận hủy phiếu ${pendingStatusUpdate?.note.code}. Phiếu đã hủy sẽ không thể hoàn tất.`
        }
        confirmLabel={
          pendingStatusUpdate?.action === "complete"
            ? "Hoàn tất phiếu"
            : "Hủy phiếu"
        }
        destructive={pendingStatusUpdate?.action === "cancel"}
        isLoading={saving}
        error={statusUpdateError}
        onOpenChange={(open) => {
          if (!open) setPendingStatusUpdate(null);
        }}
        onConfirm={() => void confirmStatusUpdate()}
      />
    </div>
  );
  return <div className="flex flex-col gap-6">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-2xl font-semibold">Phiếu xuất hủy</h1><p className="text-sm text-muted-foreground">Quản lý hàng hết hạn, hư hỏng, thất thoát và báo cáo tổn thất.</p></div><Button disabled={!products.length} onClick={() => { setError(null); setRows([emptyRow()]); setCreateOpen(true); }}>Tạo phiếu xuất hủy</Button></div>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    {reportError && <p role="alert" className="text-sm text-destructive">{reportError}</p>}
    <section className="grid gap-4 sm:grid-cols-2" aria-label="Báo cáo tổn thất">
      {([ ["week", "Tổn thất tuần này"], ["month", "Tổn thất tháng này"] ] as const).map(([period, title]) => {
        const summary = wasteSummary[period];
        return <Card key={period}><CardContent className="grid gap-2 p-4">
          <h2 className="font-medium">{title}</h2>
          {reportLoading ? <p className="text-sm text-muted-foreground">Đang tải báo cáo…</p> : <>
            <p className="text-sm text-muted-foreground">{summary.noteCount} phiếu xuất hủy đã hoàn tất</p>
            <p className="text-xl font-semibold">{money(summary.totalCost)}</p>
            <p className="text-xs text-muted-foreground">Tổng giá vốn hàng hủy, tính theo ngày hoàn tất phiếu.</p>
          </>}
        </CardContent></Card>;
      })}
    </section>
    <div className="flex flex-wrap gap-2">{(["ALL", "PENDING", "COMPLETED", "CANCELLED"] as const).map((value) => <Button key={value} size="sm" variant={status === value ? "default" : "outline"} onClick={() => { setStatus(value); setPage(0); }}>{value === "ALL" ? "Tất cả" : STATUS_LABEL[value]}</Button>)}</div>
    <Card><CardContent className="p-0"><Table><TableHeader><TableRow><TableHead>Mã phiếu</TableHead><TableHead>Giá vốn</TableHead><TableHead>Trạng thái</TableHead><TableHead>Ngày tạo</TableHead><TableHead className="text-right">Thao tác</TableHead></TableRow></TableHeader><TableBody>
      {loading ? <TableRow><TableCell colSpan={5} className="py-12 text-center">Đang tải…</TableCell></TableRow> : notes.length === 0 ? <TableRow><TableCell colSpan={5} className="py-12 text-center">Chưa có phiếu xuất hủy</TableCell></TableRow> : notes.map((stockOutNote) => <TableRow key={stockOutNote.noteId}><TableCell className="font-medium">{stockOutNote.code}</TableCell><TableCell>{money(stockOutNote.totalCost)}</TableCell><TableCell><Badge className={STATUS_CLASS[stockOutNote.status]}>{STATUS_LABEL[stockOutNote.status]}</Badge></TableCell><TableCell>{new Date(stockOutNote.createdAt).toLocaleString("vi-VN")}</TableCell><TableCell className="text-right"><Button size="sm" variant="ghost" onClick={() => stockOutService.get(stockOutNote.noteId).then(setDetail).catch(() => setError("Không thể tải chi tiết phiếu."))}>Xem</Button>{stockOutNote.status === "PENDING" && <><Button size="sm" variant="ghost" disabled={saving} onClick={() => { setStatusUpdateError(null); setPendingStatusUpdate({ note: stockOutNote, action: "complete" }); }}>Hoàn tất</Button><Button size="sm" variant="ghost" disabled={saving} onClick={() => { setStatusUpdateError(null); setPendingStatusUpdate({ note: stockOutNote, action: "cancel" }); }}>Hủy</Button></>}</TableCell></TableRow>)}</TableBody></Table></CardContent></Card>
    {totalPages > 1 && <div className="flex justify-end items-center gap-3"><span className="text-sm">Trang {page + 1}/{totalPages}</span><Button size="sm" variant="outline" disabled={page === 0} onClick={() => setPage((current) => current - 1)}>Trước</Button><Button size="sm" variant="outline" disabled={page + 1 >= totalPages} onClick={() => setPage((current) => current + 1)}>Sau</Button></div>}
    <Sheet open={!!detail} onOpenChange={(open) => !open && setDetail(null)}><SheetContent className="sm:max-w-3xl overflow-y-auto">{detail && <><SheetHeader><SheetTitle>{detail.note.code}</SheetTitle><SheetDescription>{detail.note.status} · {detail.note.note ?? ""}</SheetDescription></SheetHeader><div className="px-4"><Table><TableHeader><TableRow><TableHead>Sản phẩm</TableHead><TableHead>Lô</TableHead><TableHead>Số lượng</TableHead><TableHead>Giá vốn/đv</TableHead><TableHead>Thành tiền</TableHead></TableRow></TableHeader><TableBody>{detail.items.map((item) => <TableRow key={item.itemId}><TableCell>{productMap.get(item.productId)?.name ?? item.productId}</TableCell><TableCell className="font-mono text-xs">{item.lotId}</TableCell><TableCell>{item.quantity}</TableCell><TableCell>{money(item.unitPrice)}</TableCell><TableCell>{money(item.totalPrice)}</TableCell></TableRow>)}</TableBody></Table><p className="mt-4">Tổng giá vốn: <strong>{money(detail.note.totalCost)}</strong></p></div></>}</SheetContent></Sheet>
    <Dialog open={createOpen} onOpenChange={setCreateOpen}><DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto"><DialogHeader><DialogTitle>Tạo phiếu xuất hủy</DialogTitle><DialogDescription>Chọn lô và số lượng. Tồn kho thay đổi khi hoàn tất phiếu.</DialogDescription></DialogHeader>
      <div className="grid gap-3 sm:grid-cols-2"><div className="grid gap-1"><Label>Lý do</Label><Select value={reason} onValueChange={setReason}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="EXPIRED">Hết hạn</SelectItem><SelectItem value="DAMAGED">Hư hỏng</SelectItem><SelectItem value="LOST">Thất thoát</SelectItem><SelectItem value="OTHER">Khác</SelectItem></SelectContent></Select></div><div className="grid gap-1"><Label>Ghi chú</Label><Input value={noteText} onChange={(event) => setNoteText(event.target.value)} /></div></div>
      <div className="flex justify-end"><Button variant="outline" size="sm" onClick={() => setRows((current) => [...current, emptyRow()])}>Thêm dòng</Button></div>
      <div className="grid gap-3">{rows.map((row, index) => { const product = productMap.get(row.productId); const units = product?.units.filter((unit) => unit.status === undefined || unit.status === "ACTIVE") ?? []; return <div key={index} className="grid gap-2 rounded border p-3 sm:grid-cols-4">
        <div className="grid gap-1 sm:col-span-2"><Label>Sản phẩm</Label><Select value={row.productId} onValueChange={(value) => updateRow(index, { productId: value })}><SelectTrigger><SelectValue placeholder="Chọn sản phẩm" /></SelectTrigger><SelectContent>{products.map((item) => <SelectItem key={item.productId} value={item.productId}>{item.name}</SelectItem>)}</SelectContent></Select></div>
        <div className="grid gap-1"><Label>Lô</Label><Select value={row.lotId} onValueChange={(value) => updateRow(index, { lotId: value })} disabled={!row.productId}><SelectTrigger><SelectValue placeholder="Chọn lô" /></SelectTrigger><SelectContent>{(lotsByProduct[row.productId] ?? []).map((lot) => <SelectItem key={lot.lotId} value={lot.lotId}>{lot.lotCode} · còn {lot.currentQuantity}</SelectItem>)}</SelectContent></Select></div>
        <div className="grid gap-1"><Label>Đơn vị</Label><Select value={row.unitId} onValueChange={(value) => updateRow(index, { unitId: value })} disabled={!product}><SelectTrigger><SelectValue placeholder="Đơn vị" /></SelectTrigger><SelectContent>{units.map((unit) => <SelectItem key={unit.unitId} value={unit.unitId}>{unit.unitName}</SelectItem>)}</SelectContent></Select></div>
        <div className="grid gap-1"><Label>Số lượng</Label><Input type="number" min="0.01" step="0.01" value={row.quantity} onChange={(event) => updateRow(index, { quantity: event.target.value })} /></div>
        <div className="sm:col-span-2 flex items-end justify-end"><Button variant="ghost" disabled={rows.length === 1} onClick={() => setRows((current) => current.filter((_, rowIndex) => rowIndex !== index))}>Xóa dòng</Button></div>
      </div>; })}</div>
      <DialogFooter><Button variant="outline" onClick={() => setCreateOpen(false)}>Đóng</Button><Button disabled={saving} onClick={() => void createDisposal()}>{saving ? "Đang tạo…" : "Tạo phiếu chờ xử lý"}</Button></DialogFooter>
    </DialogContent></Dialog>
    <ConfirmationDialog
      open={!!pendingStatusUpdate}
      title={pendingStatusUpdate?.action === "complete" ? "Hoàn tất phiếu xuất hủy?" : "Hủy phiếu xuất hủy?"}
      description={pendingStatusUpdate?.action === "complete"
        ? `Xác nhận hoàn tất phiếu ${pendingStatusUpdate.note.code}. Tồn kho của các lô đã chọn sẽ bị trừ.`
        : `Xác nhận hủy phiếu ${pendingStatusUpdate?.note.code}. Phiếu đã hủy sẽ không thể hoàn tất.`}
      confirmLabel={pendingStatusUpdate?.action === "complete" ? "Hoàn tất phiếu" : "Hủy phiếu"}
      destructive={pendingStatusUpdate?.action === "cancel"}
      isLoading={saving}
      error={statusUpdateError}
      onOpenChange={(open) => { if (!open) setPendingStatusUpdate(null); }}
      onConfirm={() => void confirmStatusUpdate()}
    />
  </div>;
}
