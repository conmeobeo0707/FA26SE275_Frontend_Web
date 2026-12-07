import { PageHeader } from "@/components/common/PageHeader";
import { Textarea } from "@/components/ui/textarea";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataPagination } from "@/components/common/DataPagination";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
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
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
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
import { productApiService } from "@/services/productApiService";
import { useLotCodes } from "@/hooks/useLotCodes";
import { useAuth } from "@/hooks/useAuth";
import { stockOutService } from "@/services/stockOutService";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { stocktakeService, type StocktakeAssignee } from "@/services/stocktakeService";
import { formatDateTime } from "@/lib/format";
import { getApiErrorMessage } from "@/lib/apiError";
import { STATUS_TONE_CLASS, TREND_TONE_CLASS } from "@/lib/statusStyles";
import { STOCKTAKE_STATUS_LABEL, STOCKTAKE_STATUS_TONE } from "@/lib/stockNoteStatus";
import type {
  ApiProduct,
  ApiStocktakeDetail,
  ApiStocktakeNote,
  ApiStocktakeStatus,
  CountedProduct,
} from "@/types";
import { LIST_PAGE_SIZE } from "@/lib/pagination";

const STOCKTAKE_ACTION = {
  complete: { label: "Gửi kết quả", description: "Kết quả có chênh lệch hoặc hàng hỏng sẽ được gửi cho quản lý duyệt." },
  approve: { label: "Duyệt kiểm kê", description: "Áp dụng chênh lệch tồn kho và giữ riêng hàng hỏng, nếu có." },
  return: { label: "Trả kết quả", description: "Nhân viên có thể sửa số đếm và nộp lại." },
  cancel: { label: "Hủy phiếu", description: "Phiếu đã hủy sẽ không thể hoàn tất." },
};

export default function InventoryCheckPage() {
  const { user } = useAuth();
  const isManager = user?.role === "MANAGER";
  const [assignees, setAssignees] = useState<StocktakeAssignee[]>([]);
  const [selectedStaffId, setSelectedStaffId] = useState("");
  const [notes, setNotes] = useState<ApiStocktakeNote[]>([]);
  const [products, setProducts] = useState<ApiProduct[]>([]);
  const [status, setStatus] = useState<ApiStocktakeStatus | "ALL">("ALL");
  const [keyword, setKeyword] = useState("");
  const latestNotesRequest = useRef(0);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [selectedProductIds, setSelectedProductIds] = useState<Set<string>>(
    new Set(),
  );
  const [detail, setDetail] = useState<ApiStocktakeDetail | null>(null);
  const detailProductIds = useMemo(() => detail?.products.map((product) => product.productId) ?? [], [detail?.products]);
  const lotCodes = useLotCodes(detailProductIds);
  const canCount = !isManager && detail?.note.status === "ASSIGNED";
  const [pendingStocktakeAction, setPendingStocktakeAction] = useState<
    "complete" | "cancel" | "approve" | "return" | null
  >(null);
  const [confirmationError, setConfirmationError] = useState<string | null>(
    null,
  );
  const [actualValues, setActualValues] = useState<Record<string, string>>({});
  const [damageValues, setDamageValues] = useState<Record<string, string>>({});
  const [damageReasons, setDamageReasons] = useState<Record<string, string>>({});
  const [reviewReturnReason, setReviewReturnReason] = useState("");
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [itemNotes, setItemNotes] = useState<Record<string, string>>({});
  const productsById = useMemo(
    () => new Map(products.map((product) => [product.productId, product])),
    [products],
  );
  const countableProducts = useMemo(
    () =>
      products.filter(
        (product) => !product.combo && product.stockQuantity > 0,
      ),
    [products],
  );

  const loadNotes = useCallback(async () => {
    const requestId = ++latestNotesRequest.current;
    setIsLoading(true);
    setError(null);
    try {
      const result = await stocktakeService.list({
        status: status === "ALL" ? undefined : status,
        keyword: keyword.trim() || undefined,
        page,
        size: LIST_PAGE_SIZE,
        sort: "createdAt,desc",
      });
      if (requestId !== latestNotesRequest.current) return;
      setNotes(result.content);
      setTotalPages(result.totalPages);
    } catch {
      if (requestId === latestNotesRequest.current) setError("Không thể tải danh sách phiếu kiểm kê.");
    } finally {
      if (requestId === latestNotesRequest.current) setIsLoading(false);
    }
  }, [keyword, page, status]);

  useEffect(() => {
    void loadNotes();
  }, [loadNotes]);
  useEffect(() => {
    productApiService
      .listAll({ sort: "name,asc" })
      .then((result) => setProducts(result))
      .catch(() => setError("Không thể tải danh sách sản phẩm."));
  }, []);

  useEffect(() => {
    if (!isManager) return;
    stocktakeService.assignees().then(setAssignees)
      .catch(() => setError("Không thể tải danh sách nhân viên."));
  }, [isManager]);

  function openDetail(stocktakeNote: ApiStocktakeNote) {
    setSelectedStaffId("");
    setError(null);
    stocktakeService
      .get(stocktakeNote.noteId)
      .then((stocktakeDetail) => {
        setDetail(stocktakeDetail);
        const actuals: Record<string, string> = {};
        const damages: Record<string, string> = {};
        const damageReasonValues: Record<string, string> = {};
        const reasonValues: Record<string, string> = {};
        const noteValues: Record<string, string> = {};
        stocktakeDetail.products.forEach((product) =>
          product.lots.forEach((lot) => {
            actuals[lot.itemId] =
              lot.actualQuantity == null ? "" : String(lot.actualQuantity);
            damages[lot.itemId] = String(lot.damagedQuantity ?? 0);
            damageReasonValues[lot.itemId] = lot.damageReason ?? "";
            reasonValues[lot.itemId] = lot.reason ?? "";
            noteValues[lot.itemId] = lot.note ?? "";
          }),
        );
        setActualValues(actuals);
        setDamageValues(damages);
        setDamageReasons(damageReasonValues);
        setReasons(reasonValues);
        setItemNotes(noteValues);
      })
      .catch(() => setError("Không thể tải chi tiết phiếu kiểm kê."));
  }

  function toggleProduct(productId: string, checked: boolean) {
    setSelectedProductIds((current) => {
      const next = new Set(current);
      if (checked) next.add(productId);
      else next.delete(productId);
      return next;
    });
  }

  async function createStocktake() {
    if (isSaving) return;
    if (!selectedProductIds.size) {
      setCreateError("Chọn ít nhất một sản phẩm để kiểm kê.");
      return;
    }
    setIsSaving(true);
    setCreateError(null);
    try {
      const created = await stocktakeService.create({
        productIds: [...selectedProductIds],
      });
      setCreateOpen(false);
      setSelectedProductIds(new Set());
      await loadNotes();
      setSelectedStaffId("");
      setDetail(created);
      const actuals: Record<string, string> = {};
      created.products.forEach((product) =>
        product.lots.forEach((lot) => {
          actuals[lot.itemId] = "";
        }),
      );
      setActualValues(actuals);
      setDamageValues({});
      setDamageReasons({});
      setReasons({});
      setItemNotes({});
    } catch (error) {
      setCreateError(getApiErrorMessage(
        error,
        "Không thể tạo phiếu kiểm kê. Kiểm tra sản phẩm có lô tồn và chưa bị khóa bởi phiên khác.",
      ));
    } finally {
      setIsSaving(false);
    }
  }

  async function assignStaff() {
    if (!detail || !selectedStaffId) return;
    setIsSaving(true);
    setError(null);
    try {
      setDetail(await stocktakeService.assign(detail.note.noteId, selectedStaffId));
      await loadNotes();
    } catch {
      setError("Không thể phân công phiếu. Kiểm tra trạng thái phiếu và nhân viên.");
    } finally {
      setIsSaving(false);
    }
  }

  async function createDisposal() {
    if (!detail || detail.note.status !== "PENDING_DISPOSAL" || detail.pendingDisposalCode || isSaving) return;
    setIsSaving(true);
    setError(null);
    try {
      const disposal = await stockOutService.createStocktakeDisposal(detail.note.noteId);
      setDetail({ ...detail, pendingDisposalCode: disposal.code });
    } catch (error) {
      setError(getApiErrorMessage(error, "Không thể tạo phiếu xuất hủy. Vui lòng thử lại."));
    } finally {
      setIsSaving(false);
    }
  }

  function buildCountRequest(): { products: CountedProduct[] } | null {
    if (!detail) return null;
    return {
      products: detail.products.map((product) => ({
        productId: product.productId,
        lots: product.lots.map((lot) => ({
          itemId: lot.itemId,
          actualQuantity: Number(actualValues[lot.itemId]),
          damagedQuantity: Number(damageValues[lot.itemId] || 0),
          damageReason: damageReasons[lot.itemId]?.trim() || undefined,
          reason: reasons[lot.itemId]?.trim() || undefined,
          note: itemNotes[lot.itemId]?.trim() || undefined,
        })),
      })),
    };
  }

  async function saveCounts() {
    const countRequest = buildCountRequest();
    if (!detail || !countRequest || isSaving) return;
    const counts = countRequest.products.flatMap((product) => product.lots);
    if (counts.some(({ itemId, actualQuantity }) =>
      !actualValues[itemId]?.trim() || !Number.isFinite(actualQuantity) || actualQuantity < 0
    )) {
      setError("Nhập số lượng thực tế không âm cho tất cả các lô.");
      return;
    }
    if (counts.some(({ damagedQuantity, actualQuantity }) =>
      !Number.isFinite(damagedQuantity) || damagedQuantity < 0 || damagedQuantity > actualQuantity
    )) {
      setError("Số lượng hỏng phải từ 0 đến tổng số lượng thực tế.");
      return;
    }
    setIsSaving(true);
    setError(null);
    try {
      const updated = await stocktakeService.submitCounts(
        detail.note.noteId,
        countRequest,
      );
      const savedLots = new Map(updated.products.flatMap((product) =>
        product.lots.map((lot) => [lot.itemId, lot] as const),
      ));
      if (counts.some(({ itemId, damagedQuantity }) =>
        !savedLots.has(itemId) || Number(savedLots.get(itemId)?.damagedQuantity ?? 0) !== damagedQuantity
      )) {
        setError("Số lượng hỏng trả về không khớp với số đã nhập. Dữ liệu bạn nhập vẫn còn trên form.");
        return;
      }
      setDetail(updated);
    } catch (error) {
      setError(getApiErrorMessage(
        error,
        "Không thể lưu số đếm. Phiếu có thể đã đổi trạng thái hoặc dữ liệu lô không hợp lệ.",
      ));
    } finally {
      setIsSaving(false);
    }
  }

  function requestCompleteStocktake() {
    if (!detail) return;
    if (Object.values(actualValues).some((value) => value === "" || !Number.isFinite(Number(value)) || Number(value) < 0)) {
      setError("Nhập số đếm cho tất cả lô trước khi hoàn tất.");
      return;
    }
    const invalidDamage = detail.products.some((product) => product.lots.some((lot) => {
      const damaged = Number(damageValues[lot.itemId] || 0);
      return !Number.isFinite(damaged) || damaged < 0 || damaged > Number(actualValues[lot.itemId])
        || (damaged > 0 && !damageReasons[lot.itemId]?.trim());
    }));
    if (invalidDamage) {
      setError("Số hàng hỏng phải từ 0 đến số đếm thực tế. Nhập lý do cho lô có hàng hỏng.");
      return;
    }
    const missingReason = detail.products.some((product) => product.lots.some(
      (lot) => Number(actualValues[lot.itemId]) !== lot.systemQuantity && !reasons[lot.itemId]?.trim(),
    ));
    if (missingReason) {
      setError("Nhập lý do cho tất cả các lô có chênh lệch.");
      return;
    }
    setConfirmationError(null);
    setPendingStocktakeAction("complete");
  }

  function requestCancelStocktake() {
    if (!detail) return;
    setConfirmationError(null);
    setPendingStocktakeAction("cancel");
  }

  async function confirmStocktakeAction() {
    if (!detail || !pendingStocktakeAction || isSaving) return;
    const action = pendingStocktakeAction;
    if (action === "return" && !reviewReturnReason.trim()) {
      setConfirmationError("Nhập lý do trả kết quả.");
      return;
    }
    setIsSaving(true);
    setConfirmationError(null);
    setError(null);
    try {
      if (action === "complete") {
        const countRequest = buildCountRequest();
        if (!countRequest) return;
        const completed = await stocktakeService.complete(detail.note.noteId, countRequest);
        setDetail(completed);
      } else if (action === "approve") {
        setDetail(await stocktakeService.approve(detail.note.noteId));
      } else if (action === "return") {
        setDetail(await stocktakeService.returnForCorrection(detail.note.noteId, reviewReturnReason.trim()));
      } else {
        await stocktakeService.cancel(detail.note.noteId);
        setDetail(null);
      }
      setPendingStocktakeAction(null);
      await loadNotes();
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

  const allProductsSelected =
    countableProducts.length > 0 &&
    selectedProductIds.size === countableProducts.length;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Kiểm kê kho"
        actions={isManager && <Button
          onClick={() => {
            setCreateError(null);
            setSelectedProductIds(new Set());
            setCreateOpen(true);
          }}
        >
          Tạo phiếu kiểm kê
        </Button>}
      />
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      <Tabs
        value={status}
        onValueChange={(value) => {
          setStatus(value as typeof status);
          setPage(0);
        }}
      >
        <TabsList className="h-auto flex-wrap">
          {(["ALL", "DRAFT", "ASSIGNED", "PENDING_REVIEW", "PENDING_DISPOSAL", "COMPLETED", "CANCELLED"] as const).map((tab) => (
            <TabsTrigger key={tab} value={tab}>
              {tab === "ALL" ? "Tất cả" : STOCKTAKE_STATUS_LABEL[tab]}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <Input
        type="search"
        aria-label="Tìm theo mã phiếu kiểm kê"
        placeholder="Tìm theo mã phiếu..."
        maxLength={100}
        className="sm:max-w-sm"
        value={keyword}
        onChange={(event) => {
          setKeyword(event.target.value);
          setPage(0);
        }}
      />

      <Card>
        <CardContent className="p-0">
          {(
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mã phiếu</TableHead>
                  <TableHead>Ngày tạo</TableHead>
                  <TableHead>Nhân viên phụ trách</TableHead>
                  <TableHead>Trạng thái</TableHead>
                  <TableHead className="text-right">Chi tiết</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={5} className="p-0">
                      <TableRowsSkeleton columns={["text", "text", "text", "badge", "actions"]} />
                    </TableCell>
                  </TableRow>
                ) : notes.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={5}
                      className="py-12 text-center text-muted-foreground"
                    >
                      {keyword.trim() ? "Không tìm thấy phiếu kiểm kê phù hợp." : "Chưa có phiếu kiểm kê"}
                    </TableCell>
                  </TableRow>
                ) : (
                  notes.map((stocktakeNote) => (
                    <TableRow key={stocktakeNote.noteId}>
                      <TableCell className="font-medium">
                        {stocktakeNote.code}
                      </TableCell>
                      <TableCell>
                        {formatDateTime(stocktakeNote.stocktakeDate)}
                      </TableCell>
                      <TableCell>
                        {stocktakeNote.handleBy
                          ? assignees.find((staff) => staff.userId === stocktakeNote.handleBy)?.fullName
                            ?? (user?.id === stocktakeNote.handleBy ? user.name : "Không rõ nhân viên")
                          : "—"}
                      </TableCell>
                      <TableCell>
                        <Badge className={STATUS_TONE_CLASS[STOCKTAKE_STATUS_TONE[stocktakeNote.status]]}>
                          {STOCKTAKE_STATUS_LABEL[stocktakeNote.status]}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openDetail(stocktakeNote)}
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

      <Dialog open={createOpen} onOpenChange={(open) => {
        if (!isSaving) setCreateOpen(open);
      }}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Tạo phiên kiểm kê</DialogTitle>
            <DialogDescription>
              Chọn sản phẩm. Hệ thống sẽ chụp danh sách lô hiện tại để nhân viên
              đếm.
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-center gap-2 border-b pb-2">
            <Checkbox
              id="inventory-check-select-all"
              checked={allProductsSelected}
              onCheckedChange={(checked) =>
                setSelectedProductIds(
                  checked
                    ? new Set(
                        countableProducts.map((product) => product.productId),
                      )
                    : new Set(),
                )
              }
            />
            <Label htmlFor="inventory-check-select-all">Chọn tất cả sản phẩm ({countableProducts.length})</Label>
          </div>
          <div className="max-h-72 overflow-y-auto">
            {countableProducts.map((product) => (
              <label
                key={product.productId}
                className="flex items-center gap-3 border-b py-2 text-sm"
              >
                <Checkbox
                  checked={selectedProductIds.has(product.productId)}
                  onCheckedChange={(checked) =>
                    toggleProduct(product.productId, Boolean(checked))
                  }
                />
                <span>
                  {product.name}{" "}
                  <span className="text-muted-foreground">· {product.sku}</span>
                </span>
              </label>
            ))}
          </div>
          {createError && (
            <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
              {createError}
            </p>
          )}
          <DialogFooter>
            <Button variant="outline" disabled={isSaving} onClick={() => setCreateOpen(false)}>
              Đóng
            </Button>
            <Button onClick={() => void createStocktake()} disabled={isSaving}>
              {isSaving ? "Đang tạo…" : "Tạo phiên"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Sheet open={!!detail} onOpenChange={(open) => !open && setDetail(null)}>
        <SheetContent className="sm:max-w-4xl overflow-y-auto">
          {detail && (
            <>
              <SheetHeader>
                <SheetTitle>{detail.note.code}</SheetTitle>
                <SheetDescription>
                  {formatDateTime(detail.note.stocktakeDate)} ·{" "}
                  {STOCKTAKE_STATUS_LABEL[detail.note.status]}
                </SheetDescription>
              </SheetHeader>
              <div className="px-4">
                {detail.products.map((productLots) => {
                  const product = productsById.get(productLots.productId);
                  const baseUnit =
                    product?.units.find((unit) => unit.base) ??
                    product?.units[0];
                  return (
                    <section key={productLots.productId} className="mb-6">
                      <h2 className="mb-2 font-semibold">
                        {product?.name ?? "Không rõ sản phẩm"}{" "}
                        <span className="text-sm font-normal text-muted-foreground">
                          ({baseUnit?.unitName ?? "đơn vị cơ sở"})
                        </span>
                      </h2>
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Mã lô</TableHead>
                            <TableHead>Tồn hệ thống</TableHead>
                            <TableHead>Tổng thực tế</TableHead>
                            <TableHead>Hỏng</TableHead>
                            <TableHead>Hàng tốt</TableHead>
                            <TableHead>Lý do hỏng</TableHead>
                            <TableHead>Chênh lệch</TableHead>
                            <TableHead>Lý do chênh lệch</TableHead>
                            <TableHead>Ghi chú</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {productLots.lots.map((lot) => {
                            const difference =
                              actualValues[lot.itemId] === undefined ||
                              actualValues[lot.itemId] === ""
                                ? null
                                : Number(actualValues[lot.itemId]) -
                                  lot.systemQuantity;
                            return (
                              <TableRow key={lot.itemId}>
                                <TableCell className="font-mono text-xs">
                                  {lotCodes.get(lot.lotId) ?? "—"}
                                </TableCell>
                                <TableCell className="text-right">{lot.systemQuantity}</TableCell>
                                <TableCell className="text-right">
                                  {canCount ? (
                                    <Input
                                      aria-label="Số lượng thực tế"
                                      className="w-28 text-right"
                                      type="number"
                                      min="0"
                                      step="0.01"
                                      value={actualValues[lot.itemId] ?? ""}
                                      onChange={(event) =>
                                        setActualValues((current) => ({
                                          ...current,
                                          [lot.itemId]: event.target.value,
                                        }))
                                      }
                                    />
                                  ) : (
                                    lot.actualQuantity
                                  )}
                                </TableCell>
                                <TableCell>
                                  {canCount ? (
                                    <Input aria-label="Số lượng hỏng" type="number" min="0" step="0.01"
                                      max={actualValues[lot.itemId] || undefined} className="w-24"
                                      value={damageValues[lot.itemId] ?? ""}
                                      disabled={isSaving}
                                      onChange={(event) => {
                                        const value = event.currentTarget.value;
                                        setDamageValues((current) => ({ ...current, [lot.itemId]: value }));
                                      }} />
                                  ) : (lot.damagedQuantity ?? 0)}
                                </TableCell>
                                <TableCell>
                                  {canCount
                                    ? (actualValues[lot.itemId] ? Number((Number(actualValues[lot.itemId]) - Number(damageValues[lot.itemId] || 0)).toFixed(2)) : "—")
                                    : (lot.goodQuantity ?? "—")}
                                </TableCell>
                                <TableCell>
                                  {canCount && Number(damageValues[lot.itemId]) > 0 ? (
                                    <Input aria-label="Lý do hỏng" maxLength={255} className="min-w-36"
                                      value={damageReasons[lot.itemId] ?? ""}
                                      disabled={isSaving}
                                      onChange={(event) => {
                                        const value = event.currentTarget.value;
                                        setDamageReasons((current) => ({ ...current, [lot.itemId]: value }));
                                      }} />
                                  ) : (canCount ? "—" : (lot.damageReason ?? "—"))}
                                </TableCell>
                                <TableCell
                                  className={
                                    difference === null
                                      ? ""
                                      : difference < 0
                                        ? TREND_TONE_CLASS.down
                                        : difference > 0
                                          ? TREND_TONE_CLASS.up
                                          : "text-muted-foreground"
                                  }
                                >
                                  {canCount ? (difference ?? "—") : (lot.diffQuantity ?? "—")}
                                </TableCell>
                                <TableCell>
                                  {canCount ? (
                                    <Input
                                      aria-label="Lý do chênh lệch"
                                      className="min-w-40"
                                      value={reasons[lot.itemId] ?? ""}
                                      onChange={(event) =>
                                        setReasons((current) => ({
                                          ...current,
                                          [lot.itemId]: event.target.value,
                                        }))
                                      }
                                    />
                                  ) : (
                                    (lot.reason ?? "—")
                                  )}
                                </TableCell>
                                <TableCell>
                                  {canCount ? (
                                    <Input
                                      className="min-w-40"
                                      aria-label="Ghi chú kiểm kê"
                                      name={`stocktake-note-${lot.itemId}`}
                                      autoComplete="off"
                                      value={itemNotes[lot.itemId] ?? ""}
                                      onChange={(event) =>
                                        setItemNotes((current) => ({
                                          ...current,
                                          [lot.itemId]: event.target.value,
                                        }))
                                      }
                                    />
                                  ) : (
                                    (lot.note ?? "—")
                                  )}
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </section>
                  );
                })}
              </div>
              {error && <p role="alert" className="px-4 text-sm text-destructive">{error}</p>}
              {detail.note.reviewReturnReason && (
                <p role="status" className="px-4 text-sm">Lý do trả kết quả: {detail.note.reviewReturnReason}</p>
              )}
              {detail.note.status === "PENDING_DISPOSAL" && !detail.pendingDisposalCode && (
                <p role="status" className="px-4 text-sm">
                  {isManager
                    ? "Đang chờ nhân viên phụ trách lập phiếu xuất hủy."
                    : detail.note.reviewedAt
                      ? "Kết quả kiểm kê đã duyệt. Lập phiếu xuất hủy cho hàng hỏng."
                      : "Lập phiếu xuất hủy phần thiếu theo quy trình của phiếu này."}
                </p>
              )}
              {detail.pendingDisposalCode && (
                <p className="px-4 text-sm">Phiếu xuất hủy {detail.pendingDisposalCode} đang được xử lý.</p>
              )}
              <SheetFooter className="flex-row flex-wrap items-center justify-between gap-2 border-t">
                <div>
                  {isManager && !detail.note.reviewedAt && detail.note.status !== "COMPLETED" && detail.note.status !== "CANCELLED" && (
                    <Button
                      variant="outline"
                      className="border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
                      onClick={requestCancelStocktake}
                      disabled={isSaving}
                    >Hủy phiếu</Button>
                  )}
                </div>
                <div className="flex flex-wrap items-center justify-end gap-2">
                {isManager && detail.note.status === "DRAFT" && (
                  <>
                    <Select value={selectedStaffId} onValueChange={setSelectedStaffId}>
                      <SelectTrigger aria-label="Nhân viên phụ trách" className="w-56"><SelectValue placeholder="Chọn nhân viên" /></SelectTrigger>
                      <SelectContent>
                        {assignees.map((staff) => <SelectItem key={staff.userId} value={staff.userId}>{staff.fullName}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <Button onClick={() => void assignStaff()} disabled={isSaving || !selectedStaffId}>Phân công</Button>
                  </>
                )}
                {isManager && detail.note.status === "PENDING_REVIEW" && (
                  <>
                    <Button variant="outline" disabled={isSaving} onClick={() => {
                      setConfirmationError(null);
                      setReviewReturnReason("");
                      setPendingStocktakeAction("return");
                    }}>Trả kết quả</Button>
                    <Button disabled={isSaving} onClick={() => {
                      setConfirmationError(null);
                      setPendingStocktakeAction("approve");
                    }}>Duyệt kiểm kê</Button>
                  </>
                )}
                {canCount && (
                  <>
                    <Button variant="outline" onClick={() => void saveCounts()} disabled={isSaving}>Lưu số đếm</Button>
                    <Button onClick={requestCompleteStocktake} disabled={isSaving}>Gửi kết quả kiểm kê</Button>
                  </>
                )}
                {!isManager && detail.note.status === "PENDING_DISPOSAL" && !detail.pendingDisposalCode && (
                  <Button onClick={() => void createDisposal()} disabled={isSaving}>Lập phiếu xuất hủy</Button>
                )}
                </div>
              </SheetFooter>
            </>
          )}
        </SheetContent>
      </Sheet>
      <ConfirmationDialog
        open={pendingStocktakeAction !== null}
        title={pendingStocktakeAction ? `${STOCKTAKE_ACTION[pendingStocktakeAction].label}?` : ""}
        description={pendingStocktakeAction ? `${detail?.note.code ?? ""}. ${STOCKTAKE_ACTION[pendingStocktakeAction].description}` : ""}
        confirmLabel={pendingStocktakeAction ? STOCKTAKE_ACTION[pendingStocktakeAction].label : "Xác nhận"}
        destructive={pendingStocktakeAction === "cancel"}
        isLoading={isSaving}
        error={confirmationError}
        onOpenChange={(open) => {
          if (!open) setPendingStocktakeAction(null);
        }}
        onConfirm={() => void confirmStocktakeAction()}
      >
        {pendingStocktakeAction === "return" && (
          <Textarea aria-label="Lý do trả kết quả" maxLength={1000} value={reviewReturnReason}
            disabled={isSaving} onChange={(event) => setReviewReturnReason(event.target.value)} />
        )}
      </ConfirmationDialog>
    </div>
  );
}
