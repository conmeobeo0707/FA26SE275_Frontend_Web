import { useAuth } from "@/hooks/useAuth";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PageHeader } from "@/components/common/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataPagination } from "@/components/common/DataPagination";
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
import { TableRowsSkeleton } from "@/components/ui/skeleton-patterns";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useLotCodes } from "@/hooks/useLotCodes";
import { inventoryService } from "@/services/inventoryService";
import { productApiService } from "@/services/productApiService";
import { stockOutService } from "@/services/stockOutService";
import { getApiErrorMessage } from "@/lib/apiError";
import { formatDateTime, formatVND } from "@/lib/format";
import { STATUS_TONE_CLASS } from "@/lib/statusStyles";
import { NOTE_STATUS_TONE, STOCK_OUT_STATUS_LABEL } from "@/lib/stockNoteStatus";
import type { ApiNoteStatus, ApiProduct, ApiStockLot, ApiStockOutDetail, ApiStockOutNote, StockOutItemRequest } from "@/types";
import { LIST_PAGE_SIZE } from "@/lib/pagination";
import { Skeleton } from "@/components/ui/skeleton"

const DISPOSAL_REASONS = [
  { code: "EXPIRED", label: "Hết hạn" },
  { code: "DAMAGED", label: "Hư hỏng" },
  { code: "LOST", label: "Thất thoát" },
  { code: "OTHER", label: "Khác" },
];

function disposalDescription(note: ApiStockOutNote) {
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
type DisposalAction = "approve" | "start" | "complete" | "cancel";

const DISPOSAL_ACTION = {
  approve: { label: "Duyệt phiếu", description: "Giữ số lượng đã duyệt cho phiếu hủy. Tồn kho được trừ khi nhân viên xác nhận đã hủy." },
  start: { label: "Bắt đầu hủy", description: "Ghi nhận bạn là nhân viên thực hiện hủy hàng." },
  complete: { label: "Xác nhận đã hủy", description: "Chỉ xác nhận sau khi đã hủy hàng. Hệ thống sẽ trừ số lượng đã hủy khỏi tồn kho." },
  cancel: { label: "Từ chối phiếu", description: "Lưu lý do từ chối và giữ nguyên tồn kho." },
};

function disposalStatus(note: ApiStockOutNote) {
  if (note.rejectionReason) return "Đã từ chối";
  if (note.status !== "PENDING") return STOCK_OUT_STATUS_LABEL[note.status];
  if (note.startedAt) return "Đang thực hiện";
  return note.approvedAt ? "Đã duyệt" : "Chờ duyệt";
}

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
interface WastePeriodSummary { noteCount: number; totalCost: number }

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

export function StockOutManagementPage({ canApprove = false }: { canApprove?: boolean }) {
  const { user } = useAuth();
  const [rejectionReason, setRejectionReason] = useState("");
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
  const [keyword, setKeyword] = useState("");
  const latestNotesRequest = useRef(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [detail, setDetail] = useState<ApiStockOutDetail | null>(null);
  const [pendingStatusUpdate, setPendingStatusUpdate] = useState<{
    note: ApiStockOutNote;
    action: DisposalAction;
  } | null>(null);
  const [statusUpdateError, setStatusUpdateError] = useState<string | null>(
    null,
  );
  const [rows, setRows] = useState<Row[]>([emptyRow()]);
  const [reason, setReason] = useState("EXPIRED");
  const [noteText, setNoteText] = useState("");
  const detailProductIds = useMemo(() => [...new Set(detail?.items.map((item) => item.productId))], [detail?.items]);
  const lotCodes = useLotCodes(detailProductIds);
  const disposalInfo = detail ? disposalDescription(detail.note) : null;
  const selectableProducts = products.filter((product) => !product.combo && product.stockQuantity > 0);
  const productMap = useMemo(
    () => new Map(products.map((product) => [product.productId, product])),
    [products],
  );

  const loadNotes = useCallback(async () => {
    const requestId = ++latestNotesRequest.current;
    setLoading(true);
    setError(null);
    try {
      const result = await stockOutService.list({
        keyword: keyword.trim() || undefined,
        type: "DISPOSAL",
        status: status === "ALL" ? undefined : status,
        page,
        size: LIST_PAGE_SIZE,
        sort: "createdAt,desc",
      });
      if (requestId !== latestNotesRequest.current) return;
      setNotes(result.content);
      setTotalPages(result.totalPages);
    } catch {
      if (requestId === latestNotesRequest.current) setError("Không thể tải danh sách phiếu xuất hủy.");
    } finally {
      if (requestId === latestNotesRequest.current) setLoading(false);
    }
  }, [page, status, keyword]);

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
      .then(setProducts)
      .catch(() => setError("Không thể tải sản phẩm."));
  }, []);
  useEffect(() => { if (canApprove) void loadWasteSummary(); }, [canApprove, loadWasteSummary]);

  async function loadLots(productId: string) {
    try {
      const lots = await inventoryService.lots(productId);
      setLotsByProduct((current) => ({
        ...current,
        [productId]: lots.filter(
          (lot) => lot.currentQuantity > 0 && lot.status !== "CANCELED",
        ),
      }));
    } catch (error) {
      setCreateError((current) => current ?? getApiErrorMessage(error, "Không thể tải lô của sản phẩm."));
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

  const estimatedLineCosts = rows.map((row) => {
    const unit = productMap.get(row.productId)?.units.find((item) => item.unitId === row.unitId);
    const lot = lotsByProduct[row.productId]?.find((item) => item.lotId === row.lotId);
    const quantity = Number(row.quantity);
    if (!unit || !lot || !Number.isFinite(quantity) || quantity <= 0) return null;
    const baseQuantity = Math.round(quantity * unit.conversionFactor * 100) / 100;
    return Math.round(baseQuantity * lot.unitCost * 100) / 100;
  });
  const estimatedTotal = estimatedLineCosts.some((cost) => cost === null)
    ? null : estimatedLineCosts.reduce<number>((sum, cost) => sum + (cost ?? 0), 0);

  async function createDisposal() {
    if (saving) return;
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
      setCreateError("Chọn sản phẩm, lô và số lượng hợp lệ cho từng dòng.");
      return;
    }
    setSaving(true);
    setCreateError(null);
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
    } catch (error) {
      setCreateError(getApiErrorMessage(
        error,
        "Không thể tạo phiếu xuất hủy. Kiểm tra lô, số lượng và trạng thái kiểm kê.",
      ));
    } finally {
      setSaving(false);
    }
  }

  function requestStatusUpdate(note: ApiStockOutNote, action: DisposalAction) {
    setStatusUpdateError(null);
    setRejectionReason("");
    setPendingStatusUpdate({ note, action });
  }

  async function confirmStatusUpdate() {
    if (!pendingStatusUpdate || saving) return;
    const { note: stockOutNote, action } = pendingStatusUpdate;
    if (action === "cancel" && !rejectionReason.trim()) {
      setStatusUpdateError("Nhập lý do từ chối.");
      return;
    }
    setStatusUpdateError(null);
    setSaving(true);
    setError(null);
    try {
      const updatedNote = action === "cancel"
        ? await stockOutService.cancel(stockOutNote.noteId, rejectionReason.trim())
        : await stockOutService[action](stockOutNote.noteId);
      setPendingStatusUpdate(null);
      setDetail((current) => current?.note.noteId === updatedNote.noteId ? { ...current, note: updatedNote } : current);
      if (detail?.note.noteId === updatedNote.noteId) {
        try {
          const updatedDetail = await stockOutService.get(updatedNote.noteId);
          setDetail((current) => current?.note.noteId === updatedNote.noteId ? updatedDetail : current);
        } catch {
          setDetail((current) => current?.note.noteId === updatedNote.noteId ? null : current);
          setError("Đã cập nhật phiếu. Mở lại chi tiết để tải thông tin mới nhất.");
        }
      }
      await Promise.all([loadNotes(), loadWasteSummary()]);
    } catch (error) {
      setStatusUpdateError(getApiErrorMessage(error, "Không thể cập nhật phiếu xuất hủy."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Phiếu xuất hủy"
        description="Hàng hết hạn, hư hỏng hoặc thất thoát."
        actions={user?.role === "STAFF" && <Button
          disabled={!selectableProducts.length}
          onClick={() => {
            setCreateError(null);
            setRows([emptyRow()]);
            setCreateOpen(true);
          }}
        >
          Tạo phiếu xuất hủy
        </Button>}
      />
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {canApprove && <>
    {reportError && <p role="alert" className="text-sm text-destructive">{reportError}</p>}
    <section className="grid gap-4 sm:grid-cols-2" aria-label="Báo cáo tổn thất">
      {([ ["week", "Tổn thất tuần này"], ["month", "Tổn thất tháng này"] ] as const).map(([period, title]) => {
        const summary = wasteSummary[period];
        return <Card key={period}><CardContent className="grid gap-2 p-4">
          <h2 className="font-medium">{title}</h2>
          {reportLoading ? <><Skeleton className="h-4 w-48" /><Skeleton className="h-7 w-32" /></> : <>
            <p className="text-sm text-muted-foreground">{summary.noteCount} phiếu xuất hủy đã hoàn tất</p>
            <p className="text-xl font-semibold">{formatVND(summary.totalCost)}</p>
            <p className="text-xs text-muted-foreground">Tổng giá vốn hàng hủy, tính theo ngày hoàn tất phiếu.</p>
          </>}
        </CardContent></Card>;
      })}
    </section>
      </>}
      <Tabs
        value={status}
        onValueChange={(value) => {
          setStatus(value as typeof status);
          setPage(0);
        }}
      >
        <TabsList className="h-auto flex-wrap">
          {(["ALL", "PENDING", "COMPLETED", "CANCELLED"] as const).map((value) => (
            <TabsTrigger key={value} value={value}>
              {value === "ALL" ? "Tất cả" : STOCK_OUT_STATUS_LABEL[value]}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      <Input aria-label="Tìm theo mã phiếu" placeholder="Tìm theo mã phiếu..." maxLength={100}
        value={keyword} onChange={(event) => { setKeyword(event.target.value); setPage(0); }}
        className="sm:max-w-sm" />
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mã phiếu</TableHead>
                <TableHead className="text-right">Giá vốn</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead>Ngày tạo</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={5} className="p-0">
                    <TableRowsSkeleton columns={["text", "text", "badge", "text", "actions"]} />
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
                    <TableCell>{formatVND(stockOutNote.totalCost)}{stockOutNote.status === "PENDING" && <span className="block text-xs text-muted-foreground">Dự kiến</span>}</TableCell>
                    <TableCell>
                      <Badge className={STATUS_TONE_CLASS[NOTE_STATUS_TONE[stockOutNote.status]]}>
                        {disposalStatus(stockOutNote)}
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
                      {canApprove && stockOutNote.status === "PENDING" && !stockOutNote.approvedAt && (
                        <>
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={saving}
                            onClick={() => requestStatusUpdate(stockOutNote, "approve")}
                          >
                            Duyệt
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={saving}
                            onClick={() => requestStatusUpdate(stockOutNote, "cancel")}
                          >
                            Từ chối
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
      <DataPagination
        page={page + 1}
        totalPages={totalPages}
        onPageChange={(p) => setPage(p - 1)}
      />
      <Sheet open={!!detail} onOpenChange={(open) => !open && setDetail(null)}>
        <SheetContent className="sm:max-w-3xl overflow-y-auto">
          {detail && (
            <>
              <SheetHeader>
                <SheetTitle>{detail.note.code}</SheetTitle>
                <SheetDescription>
                  {disposalStatus(detail.note)}
                </SheetDescription>
              </SheetHeader>
              <div className="px-4">
                <dl className="mb-4 grid gap-3 text-sm sm:grid-cols-2">
                  <div><dt className="font-medium">Lý do xuất hủy</dt><dd>{disposalInfo?.reason || "—"}</dd></div>
                  <div><dt className="font-medium">Ngày lập</dt><dd>{formatDateTime(detail.note.createdAt)}</dd></div>
                  <div className="sm:col-span-2"><dt className="font-medium">Ghi chú</dt><dd className="whitespace-pre-wrap break-words">{disposalInfo?.memo || "—"}</dd></div>
                  {detail.note.stocktakeNoteId && <div><dt>Phiếu kiểm kho</dt><dd>{detail.note.note}</dd></div>}
                  <div><dt>Người lập</dt><dd>{detail.createdByName ?? (detail.note.createdBy ? "Không rõ người lập" : "—")}</dd></div>
                  <div><dt>Người duyệt</dt><dd>{detail.approvedByName ?? (detail.note.approvedBy ? "Không rõ người duyệt" : "—")}</dd></div>
                  {detail.note.approvedAt && <div><dt>Thời điểm duyệt</dt><dd>{formatDateTime(detail.note.approvedAt)}</dd></div>}
                  {detail.note.startedAt && <div><dt>Bắt đầu hủy</dt><dd>{formatDateTime(detail.note.startedAt)}</dd></div>}
                  {detail.note.completedAt && <div><dt>Hoàn tất hủy</dt><dd>{formatDateTime(detail.note.completedAt)}</dd></div>}
                  {detail.note.rejectionReason && <div><dt>Lý do từ chối</dt><dd>{detail.note.rejectionReason}</dd></div>}
                </dl>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Sản phẩm</TableHead>
                      <TableHead>Mã lô</TableHead>
                      <TableHead className="text-right">Số lượng</TableHead>
                      <TableHead className="text-right">Giá vốn/đv</TableHead>
                      <TableHead className="text-right">Thành tiền</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {detail.items.map((item) => (
                      <TableRow key={item.itemId}>
                        <TableCell>
                          {productMap.get(item.productId)?.name ?? "Không rõ sản phẩm"}
                        </TableCell>
                        <TableCell className="font-mono text-xs">
                          {item.lotId ? lotCodes.get(item.lotId) ?? "—" : "—"}
                        </TableCell>
                        <TableCell>
                          {item.quantity} {productMap.get(item.productId)?.units.find((unit) => unit.unitId === item.unitId)?.unitName}
                        </TableCell>
                        <TableCell className="text-right">{formatVND(item.unitPrice)}</TableCell>
                        <TableCell className="text-right">{formatVND(item.totalPrice)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                <p className="mt-4">
                  {detail.note.status === "PENDING" ? "Tổng giá vốn dự kiến" : "Tổng giá vốn"}: <strong>{formatVND(detail.note.totalCost)}</strong>
                </p>
              </div>
              {canApprove && detail.note.status === "PENDING" && !detail.note.approvedAt && (
                <SheetFooter className="flex-row justify-end border-t">
                  <Button variant="outline" disabled={saving} onClick={() => requestStatusUpdate(detail.note, "cancel")}>
                    Hủy phiếu
                  </Button>
                  <Button disabled={saving} onClick={() => requestStatusUpdate(detail.note, "approve")}>
                    Duyệt phiếu
                  </Button>
                </SheetFooter>
              )}
              {user?.role === "STAFF" && detail.note.status === "PENDING" && detail.note.approvedAt &&
                (!detail.note.startedAt || detail.note.startedBy === user.id) && (
                <SheetFooter className="flex-row justify-end border-t">
                  <Button disabled={saving} onClick={() => requestStatusUpdate(detail.note, detail.note.startedAt ? "complete" : "start")}>
                    {detail.note.startedAt ? "Xác nhận đã hủy" : "Bắt đầu hủy"}
                  </Button>
                </SheetFooter>
              )}
            </>
          )}
        </SheetContent>
      </Sheet>
      <Dialog open={createOpen} onOpenChange={(open) => {
        if (!saving) setCreateOpen(open);
      }}>
        <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Tạo phiếu xuất hủy</DialogTitle>
            <DialogDescription>
              Chọn lô và số lượng. Tồn kho thay đổi khi hoàn tất phiếu.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-1">
              <Label htmlFor="stock-out-reason">Lý do</Label>
              <Select value={reason} onValueChange={setReason}>
                <SelectTrigger id="stock-out-reason" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DISPOSAL_REASONS.map(({ code, label }) => (
                    <SelectItem key={code} value={code}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1">
              <Label htmlFor="stock-out-note">Ghi chú</Label>
              <Input
                id="stock-out-note"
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
                    <Label htmlFor={`stock-out-product-${index}`}>Sản phẩm</Label>
                    <Select
                      value={row.productId}
                      onValueChange={(value) =>
                        updateRow(index, { productId: value })
                      }
                    >
                      <SelectTrigger id={`stock-out-product-${index}`} className="w-full">
                        <SelectValue placeholder="Chọn sản phẩm" />
                      </SelectTrigger>
                      <SelectContent>
                        {selectableProducts.map((item) => (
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
                    <Label htmlFor={`stock-out-lot-${index}`}>Lô</Label>
                    <Select
                      value={row.lotId}
                      onValueChange={(value) =>
                        updateRow(index, { lotId: value })
                      }
                      disabled={!row.productId}
                    >
                      <SelectTrigger id={`stock-out-lot-${index}`} className="w-full">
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
                    <Label htmlFor={`stock-out-unit-${index}`}>Đơn vị</Label>
                    <Select
                      value={row.unitId}
                      onValueChange={(value) =>
                        updateRow(index, { unitId: value })
                      }
                      disabled={!product}
                    >
                      <SelectTrigger id={`stock-out-unit-${index}`} className="w-full">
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
                    <Label htmlFor={`stock-out-quantity-${index}`}>Số lượng</Label>
                    <Input
                      id={`stock-out-quantity-${index}`}
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={row.quantity}
                      onChange={(event) =>
                        updateRow(index, { quantity: event.target.value })
                      }
                    />
                  </div>
                  <div className="sm:col-span-2 flex flex-wrap items-end justify-between gap-2">
                    <p className="text-sm">Thành tiền dự kiến: <strong>{estimatedLineCosts[index] == null ? "—" : formatVND(estimatedLineCosts[index])}</strong></p>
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
          <p className="text-right text-sm">Tổng giá vốn dự kiến: <strong>{estimatedTotal === null ? "—" : formatVND(estimatedTotal)}</strong></p>
          {createError && (
            <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
              {createError}
            </p>
          )}
          <DialogFooter>
            <Button variant="outline" disabled={saving} onClick={() => setCreateOpen(false)}>
              Đóng
            </Button>
            <Button disabled={saving} onClick={() => void createDisposal()}>
              {saving ? "Đang tạo…" : "Tạo phiếu chờ duyệt"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <ConfirmationDialog
        open={!!pendingStatusUpdate}
        title={pendingStatusUpdate ? `${DISPOSAL_ACTION[pendingStatusUpdate.action].label}?` : ""}
        description={pendingStatusUpdate ? `${pendingStatusUpdate.note.code}. ${DISPOSAL_ACTION[pendingStatusUpdate.action].description}` : ""}
        confirmLabel={pendingStatusUpdate ? DISPOSAL_ACTION[pendingStatusUpdate.action].label : "Xác nhận"}
        destructive={pendingStatusUpdate?.action === "cancel"}
        isLoading={saving}
        error={statusUpdateError}
        onOpenChange={(open) => {
          if (!open) setPendingStatusUpdate(null);
        }}
        onConfirm={() => void confirmStatusUpdate()}
      >
        {pendingStatusUpdate?.action === "cancel" && (
          <div className="grid gap-2">
            <Label htmlFor="disposal-rejection-reason">Lý do từ chối</Label>
            <Input id="disposal-rejection-reason" maxLength={1000} value={rejectionReason}
              onChange={(event) => setRejectionReason(event.target.value)} disabled={saving} />
          </div>
        )}
      </ConfirmationDialog>
    </div>
  );
}
