import { useCallback, useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { STATUS_TONE_CLASS, TREND_TONE_CLASS } from "@/lib/statusStyles";
import type {
  ApiProduct,
  ApiStocktakeDetail,
  ApiStocktakeNote,
  ApiStocktakeStatus,
  CountedProduct,
} from "@/types";

const PAGE_SIZE = 10;
const STATUS_LABEL: Record<ApiStocktakeStatus, string> = {
  DRAFT: "Chờ phân công",
  ASSIGNED: "Đã phân công",
  PENDING_DISPOSAL: "Chờ xử lý thiếu hụt",
  COMPLETED: "Hoàn thành",
  CANCELLED: "Đã hủy",
};
const STATUS_CLASS: Record<ApiStocktakeStatus, string> = {
  DRAFT: STATUS_TONE_CLASS.info,
  ASSIGNED: STATUS_TONE_CLASS.info,
  PENDING_DISPOSAL: STATUS_TONE_CLASS.warning,
  COMPLETED: STATUS_TONE_CLASS.success,
  CANCELLED: STATUS_TONE_CLASS.danger,
};

export default function InventoryCheckPage() {
  const { user } = useAuth();
  const isManager = user?.role === "MANAGER";
  const [assignees, setAssignees] = useState<StocktakeAssignee[]>([]);
  const [selectedStaffId, setSelectedStaffId] = useState("");
  const [notes, setNotes] = useState<ApiStocktakeNote[]>([]);
  const [products, setProducts] = useState<ApiProduct[]>([]);
  const [status, setStatus] = useState<ApiStocktakeStatus | "ALL">("ALL");
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedProductIds, setSelectedProductIds] = useState<Set<string>>(
    new Set(),
  );
  const [detail, setDetail] = useState<ApiStocktakeDetail | null>(null);
  const detailProductIds = useMemo(() => detail?.products.map((product) => product.productId) ?? [], [detail?.products]);
  const lotCodes = useLotCodes(detailProductIds);
  const canCount = !isManager && detail?.note.status === "ASSIGNED";
  const [pendingStocktakeAction, setPendingStocktakeAction] = useState<
    "complete" | "cancel" | null
  >(null);
  const [confirmationError, setConfirmationError] = useState<string | null>(
    null,
  );
  const [actualValues, setActualValues] = useState<Record<string, string>>({});
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [itemNotes, setItemNotes] = useState<Record<string, string>>({});
  const productsById = useMemo(
    () => new Map(products.map((product) => [product.productId, product])),
    [products],
  );
  const countableProducts = useMemo(
    () =>
      products.filter(
        (product) => !product.combo && product.status === "ACTIVE",
      ),
    [products],
  );

  const loadNotes = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await stocktakeService.list({
        status: status === "ALL" ? undefined : status,
        page,
        size: PAGE_SIZE,
        sort: "createdAt,desc",
      });
      setNotes(result.content);
      setTotalPages(result.totalPages);
    } catch {
      setError("Không thể tải danh sách phiếu kiểm kê.");
    } finally {
      setIsLoading(false);
    }
  }, [page, status]);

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
        const reasonValues: Record<string, string> = {};
        const noteValues: Record<string, string> = {};
        stocktakeDetail.products.forEach((product) =>
          product.lots.forEach((lot) => {
            actuals[lot.itemId] =
              lot.actualQuantity == null ? "" : String(lot.actualQuantity);
            reasonValues[lot.itemId] = lot.reason ?? "";
            noteValues[lot.itemId] = lot.note ?? "";
          }),
        );
        setActualValues(actuals);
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
    if (!selectedProductIds.size) {
      setError("Chọn ít nhất một sản phẩm để kiểm kê.");
      return;
    }
    setIsSaving(true);
    setError(null);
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
      setReasons({});
      setItemNotes({});
    } catch {
      setError(
        "Không thể tạo phiếu kiểm kê. Kiểm tra sản phẩm có lô tồn và chưa bị khóa bởi phiên khác.",
      );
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
    if (!detail) return;
    setIsSaving(true);
    setError(null);
    try {
      const disposal = await stockOutService.createStocktakeDisposal(detail.note.noteId);
      setDetail({ ...detail, pendingDisposalCode: disposal.code });
    } catch {
      setError("Không thể tạo phiếu xuất hủy. Kiểm tra xem đã có phiếu chờ duyệt chưa.");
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
          reason: reasons[lot.itemId]?.trim() || undefined,
          note: itemNotes[lot.itemId]?.trim() || undefined,
        })),
      })),
    };
  }

  async function saveCounts() {
    const countRequest = buildCountRequest();
    if (!detail || !countRequest) return;
    if (
      Object.values(actualValues).some(
        (value) =>
          value === "" || Number(value) < 0 || !Number.isFinite(Number(value)),
      )
    ) {
      setError("Nhập số lượng thực tế không âm cho tất cả các lô.");
      return;
    }
    setIsSaving(true);
    setError(null);
    try {
      const updated = await stocktakeService.submitCounts(
        detail.note.noteId,
        countRequest,
      );
      setDetail(updated);
    } catch {
      setError(
        "Không thể lưu số đếm. Phiếu có thể đã đổi trạng thái hoặc dữ liệu lô không hợp lệ.",
      );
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
    if (!detail || !pendingStocktakeAction) return;
    const action = pendingStocktakeAction;
    setIsSaving(true);
    setConfirmationError(null);
    try {
      if (action === "complete") {
        const countRequest = buildCountRequest();
        if (!countRequest) return;
        const completed = await stocktakeService.complete(detail.note.noteId, countRequest);
        setDetail(completed);
      } else {
        await stocktakeService.cancel(detail.note.noteId);
        setDetail(null);
      }
      setPendingStocktakeAction(null);
      await loadNotes();
    } catch {
      setConfirmationError(
        action === "complete"
          ? "Không thể hoàn tất kiểm kê. Kiểm tra số đếm, lý do chênh lệch và trạng thái tồn kho."
          : "Không thể hủy phiếu kiểm kê.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  const allProductsSelected =
    countableProducts.length > 0 &&
    selectedProductIds.size === countableProducts.length;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Kiểm kê kho</h1>
        {isManager && <Button
          onClick={() => {
            setSelectedProductIds(new Set());
            setCreateOpen(true);
          }}
        >
          Tạo phiếu kiểm kê
        </Button>}
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        {(["ALL", "DRAFT", "ASSIGNED", "PENDING_DISPOSAL", "COMPLETED", "CANCELLED"] as const).map((tab) => (
          <Button
            key={tab}
            size="sm"
            variant={status === tab ? "default" : "outline"}
            onClick={() => {
              setStatus(tab);
              setPage(0);
            }}
          >
            {tab === "ALL" ? "Tất cả" : STATUS_LABEL[tab]}
          </Button>
        ))}
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <TableRowsSkeleton
              columns={["text", "text", "text", "badge", "actions"]}
            />
          ) : (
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
                {notes.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={5}
                      className="py-12 text-center text-muted-foreground"
                    >
                      Chưa có phiếu kiểm kê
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
                        <Badge className={STATUS_CLASS[stocktakeNote.status]}>
                          {STATUS_LABEL[stocktakeNote.status]}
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

      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-3">
          <span className="text-sm text-muted-foreground">
            Trang {page + 1}/{totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page === 0}
            onClick={() => setPage((current) => current - 1)}
          >
            Trước
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={page + 1 >= totalPages}
            onClick={() => setPage((current) => current + 1)}
          >
            Sau
          </Button>
        </div>
      )}

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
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
            <Label>Chọn tất cả sản phẩm ({countableProducts.length})</Label>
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
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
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
                  {STATUS_LABEL[detail.note.status]}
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
                            <TableHead>Thực tế</TableHead>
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
                                <TableCell>{lot.systemQuantity}</TableCell>
                                <TableCell>
                                  {canCount ? (
                                    <Input
                                      className="w-28"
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
                                    <Input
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
                                  {difference ?? "—"}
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
              {detail.pendingDisposalCode && (
                <p className="px-4 text-sm">Phiếu xuất hủy {detail.pendingDisposalCode} đang chờ duyệt.</p>
              )}
              <SheetFooter className="flex-row flex-wrap justify-end gap-2">
                {isManager && detail.note.status === "DRAFT" && (
                  <>
                    <Select value={selectedStaffId} onValueChange={setSelectedStaffId}>
                      <SelectTrigger aria-label="Nhân viên phụ trách"><SelectValue placeholder="Chọn nhân viên" /></SelectTrigger>
                      <SelectContent>
                        {assignees.map((staff) => <SelectItem key={staff.userId} value={staff.userId}>{staff.fullName}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <Button onClick={() => void assignStaff()} disabled={isSaving || !selectedStaffId}>Phân công</Button>
                  </>
                )}
                {isManager && detail.note.status !== "COMPLETED" && detail.note.status !== "CANCELLED" && (
                  <Button variant="destructive" onClick={requestCancelStocktake} disabled={isSaving}>Hủy phiếu</Button>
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
              </SheetFooter>
            </>
          )}
        </SheetContent>
      </Sheet>
      <ConfirmationDialog
        open={pendingStocktakeAction !== null}
        title={
          pendingStocktakeAction === "complete"
            ? "Gửi kết quả kiểm kê?"
            : "Hủy phiên kiểm kê?"
        }
        description={
          pendingStocktakeAction === "complete"
            ? `Xác nhận hoàn tất phiên ${detail?.note.code ?? ""}. Phần thiếu sẽ được xử lý qua phiếu xuất hủy chờ quản lý duyệt.`
            : `Xác nhận hủy phiên ${detail?.note.code ?? ""}. Phiếu đã hủy sẽ không thể hoàn tất.`
        }
        confirmLabel={
          pendingStocktakeAction === "complete"
            ? "Gửi kết quả"
            : "Hủy phiên"
        }
        destructive={pendingStocktakeAction === "cancel"}
        isLoading={isSaving}
        error={confirmationError}
        onOpenChange={(open) => {
          if (!open) setPendingStocktakeAction(null);
        }}
        onConfirm={() => void confirmStocktakeAction()}
      />
    </div>
  );
}
