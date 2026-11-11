import { useCallback, useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { ConfirmationDialog } from "@/components/common/ConfirmationDialog";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { productApiService } from "@/services/productApiService";
import { stocktakeService } from "@/services/stocktakeService";
import type { ApiProduct, ApiStocktakeDetail, ApiStocktakeNote, ApiStocktakeStatus, CountedProduct } from "@/types";

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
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
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { STATUS_TONE_CLASS } from "@/lib/statusStyles"

export default function InventoryCheckPage() {
  const [notes, setNotes] = useState<ApiStocktakeNote[]>([]);
  const [products, setProducts] = useState<ApiProduct[]>([]);
  const [status, setStatus] = useState<ApiStocktakeStatus | "ALL">("ALL");
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedProductIds, setSelectedProductIds] = useState<Set<string>>(new Set());
  const [detail, setDetail] = useState<ApiStocktakeDetail | null>(null);
  const [pendingStocktakeAction, setPendingStocktakeAction] = useState<"complete" | "cancel" | null>(null);
  const [confirmationError, setConfirmationError] = useState<string | null>(null);
  const [actualValues, setActualValues] = useState<Record<string, string>>({});
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [itemNotes, setItemNotes] = useState<Record<string, string>>({});
  const productsById = useMemo(() => new Map(products.map((product) => [product.productId, product])), [products]);
  const countableProducts = useMemo(() => products.filter((product) => !product.combo && product.status === "ACTIVE"), [products]);

  const loadNotes = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await stocktakeService.list({ status: status === "ALL" ? undefined : status, page, size: PAGE_SIZE, sort: "createdAt,desc" });
      setNotes(result.content);
      setTotalPages(result.totalPages);
    } catch {
      setError("Không thể tải danh sách phiếu kiểm kê.");
    } finally {
      setIsLoading(false);
    }
  }, [page, status]);

const STATUS_LABEL: Record<SessionStatus, string> = { in_progress: "Đang kiểm", completed: "Hoàn thành", cancelled: "Đã hủy" }
const STATUS_BADGE_CLASS: Record<SessionStatus, string> = {
  in_progress: STATUS_TONE_CLASS.info,
  completed: STATUS_TONE_CLASS.success,
  cancelled: STATUS_TONE_CLASS.danger,
}

function diffClass(diff: number) {
  if (diff < 0) return "text-destructive font-medium"
  if (diff > 0) return "text-success font-medium"
  return "text-muted-foreground"
}

export default function InventoryCheckPage() {
  const [detailSession, setDetailSession] = useState<InventoryCheckSession | null>(null)
  const [items, setItems] = useState<CheckItem[]>(MOCK_CHECK_ITEMS)
  const [completeTarget, setCompleteTarget] = useState<InventoryCheckSession | null>(null)

  function toggleProduct(productId: string, checked: boolean) {
    setSelectedProductIds((current) => {
      const next = new Set(current);
      if (checked) next.add(productId); else next.delete(productId);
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
      const created = await stocktakeService.create({ productIds: [...selectedProductIds] });
      setCreateOpen(false);
      setSelectedProductIds(new Set());
      await loadNotes();
      setDetail(created);
      const actuals: Record<string, string> = {};
      created.products.forEach((product) => product.lots.forEach((lot) => { actuals[lot.itemId] = ""; }));
      setActualValues(actuals);
      setReasons({});
      setItemNotes({});
    } catch {
      setError("Không thể tạo phiếu kiểm kê. Kiểm tra sản phẩm có lô tồn và chưa bị khóa bởi phiên khác.");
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
    if (Object.values(actualValues).some((value) => value === "" || Number(value) < 0 || !Number.isFinite(Number(value)))) {
      setError("Nhập số lượng thực tế không âm cho tất cả các lô.");
      return;
    }
    setIsSaving(true);
    setError(null);
    try {
      const updated = await stocktakeService.submitCounts(detail.note.noteId, countRequest);
      setDetail(updated);
    } catch {
      setError("Không thể lưu số đếm. Phiếu có thể đã đổi trạng thái hoặc dữ liệu lô không hợp lệ.");
    } finally {
      setIsSaving(false);
    }
  }

  function requestCompleteStocktake() {
    if (!detail) return;
    if (Object.values(actualValues).some((value) => value === "")) {
      setError("Nhập số đếm cho tất cả lô trước khi hoàn tất.");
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
        if (countRequest) await stocktakeService.submitCounts(detail.note.noteId, countRequest);
        const completed = await stocktakeService.complete(detail.note.noteId);
        setDetail(completed);
      } else {
        await stocktakeService.cancel(detail.note.noteId);
        setDetail(null);
      }
      setPendingStocktakeAction(null);
      await loadNotes();
    } catch {
      setConfirmationError(action === "complete"
        ? "Không thể hoàn tất kiểm kê. Kiểm tra số đếm, lý do chênh lệch và trạng thái tồn kho."
        : "Không thể hủy phiếu kiểm kê.");
    } finally {
      setIsSaving(false);
    }
  }

  const allProductsSelected = countableProducts.length > 0 && selectedProductIds.size === countableProducts.length;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Kiểm kê kho</h1>
        <Button onClick={() => { setSelectedProductIds(new Set()); setCreateOpen(true); }}>Tạo phiên kiểm kê</Button>
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

      <div className="flex flex-wrap gap-2">
        {(["ALL", "DRAFT", "COMPLETED", "CANCELLED"] as const).map((tab) => <Button key={tab} size="sm" variant={status === tab ? "default" : "outline"} onClick={() => { setStatus(tab); setPage(0); }}>
          {tab === "ALL" ? "Tất cả" : STATUS_LABEL[tab]}
        </Button>)}
      </div>

      <Sheet open={!!detailSession} onOpenChange={(open) => !open && setDetailSession(null)}>
        <SheetContent className="sm:max-w-[520px]">
          {detailSession && (
            <>
              <SheetHeader>
                <SheetTitle>{detailSession.sessionCode}</SheetTitle>
                <SheetDescription>
                  {detailSession.checkedBy} · {discrepancyCount} mặt hàng lệch số
                </SheetDescription>
              </SheetHeader>
              <div className="px-4">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Ảnh</TableHead>
                      <TableHead>Tên SP</TableHead>
                      <TableHead>Tồn sổ sách</TableHead>
                      <TableHead>Thực tế</TableHead>
                      <TableHead>Chênh lệch</TableHead>
                      <TableHead>ĐV</TableHead>
                      <TableHead>Ghi chú</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {items.map((item) => (
                      <TableRow key={item.productId}>
                        <TableCell><img src={item.productImage} alt={item.productName} className="size-8 rounded object-cover" /></TableCell>
                        <TableCell className="font-medium">{item.productName}</TableCell>
                        <TableCell>{item.expectedQty}</TableCell>
                        <TableCell>
                          {detailSession.status === "in_progress" ? (
                            <Input
                              type="number"
                              className="w-20"
                              value={item.actualQty}
                              onChange={(e) => updateActual(item.productId, e.target.value)}
                            />
                          ) : (
                            item.actualQty
                          )}
                        </TableCell>
                        <TableCell className={diffClass(item.difference)}>{item.difference}</TableCell>
                        <TableCell>{item.unit}</TableCell>
                        <TableCell>
                          {detailSession.status === "in_progress" ? (
                            <Input
                              className="w-36"
                              value={item.note}
                              onChange={(e) => updateNote(item.productId, e.target.value)}
                            />
                          ) : (
                            <span className="text-muted-foreground">{item.note || "—"}</span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              {detailSession.status === "in_progress" && (
                <SheetFooter className="flex-row justify-end">
                  <Button onClick={() => setCompleteTarget(detailSession)}>Hoàn thành kiểm kê</Button>
                </SheetFooter>
              )}
            </>
          )}
        </SheetContent>
      </Sheet>

      {totalPages > 1 && <div className="flex items-center justify-end gap-3"><span className="text-sm text-muted-foreground">Trang {page + 1}/{totalPages}</span>
        <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage((current) => current - 1)}>Trước</Button>
        <Button variant="outline" size="sm" disabled={page + 1 >= totalPages} onClick={() => setPage((current) => current + 1)}>Sau</Button>
      </div>}

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="flex max-h-[85vh] flex-col">
          <DialogHeader>
            <DialogTitle>Tạo phiên kiểm kê</DialogTitle>
            <DialogDescription>Chọn sản phẩm cần kiểm kê.</DialogDescription>
          </DialogHeader>
          <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pr-1">
            <label className="flex items-center gap-2 border-b pb-2 text-sm font-medium">
              <Checkbox
                checked={selectedProducts.size === MOCK_ALL_PRODUCTS.length}
                onCheckedChange={toggleAll}
              />
              Chọn tất cả
            </label>
            {MOCK_ALL_PRODUCTS.map((product) => (
              <label key={product.id} className="flex items-center gap-2 text-sm">
                <Checkbox
                  checked={selectedProducts.has(product.id)}
                  onCheckedChange={() => toggleProduct(product.id)}
                />
                {product.name}
              </label>
            ))}
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setCreateOpen(false)}>Đóng</Button><Button onClick={() => void createStocktake()} disabled={isSaving}>{isSaving ? "Đang tạo…" : "Tạo phiên"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Sheet open={!!detail} onOpenChange={(open) => !open && setDetail(null)}>
        <SheetContent className="sm:max-w-4xl overflow-y-auto">
          {detail && <>
            <SheetHeader><SheetTitle>{detail.note.code}</SheetTitle><SheetDescription>{formatDateTime(detail.note.stocktakeDate)} · {STATUS_LABEL[detail.note.status]}</SheetDescription></SheetHeader>
            <div className="px-4">
              {detail.products.map((productLots) => {
                const product = productsById.get(productLots.productId);
                const baseUnit = product?.units.find((unit) => unit.base) ?? product?.units[0];
                return <section key={productLots.productId} className="mb-6">
                  <h2 className="mb-2 font-semibold">{product?.name ?? productLots.productId} <span className="text-sm font-normal text-muted-foreground">({baseUnit?.unitName ?? "đơn vị cơ sở"})</span></h2>
                  <Table><TableHeader><TableRow><TableHead>Mã lô</TableHead><TableHead>Tồn hệ thống</TableHead><TableHead>Thực tế</TableHead><TableHead>Chênh lệch</TableHead><TableHead>Lý do chênh lệch</TableHead><TableHead>Ghi chú</TableHead></TableRow></TableHeader>
                    <TableBody>{productLots.lots.map((lot) => {
                      const difference = actualValues[lot.itemId] === undefined || actualValues[lot.itemId] === "" ? null : Number(actualValues[lot.itemId]) - lot.systemQuantity;
                      return <TableRow key={lot.itemId}>
                        <TableCell className="font-mono text-xs">{lot.lotId}</TableCell><TableCell>{lot.systemQuantity}</TableCell>
                        <TableCell>{detail.note.status === "DRAFT" ? <Input className="w-28" type="number" min="0" step="0.01" value={actualValues[lot.itemId] ?? ""} onChange={(event) => setActualValues((current) => ({ ...current, [lot.itemId]: event.target.value }))} /> : lot.actualQuantity}</TableCell>
                        <TableCell>{detail.note.status === "DRAFT" ? <Input className="min-w-40" value={reasons[lot.itemId] ?? ""} onChange={(event) => setReasons((current) => ({ ...current, [lot.itemId]: event.target.value }))} /> : lot.reason ?? "—"}</TableCell>
                        <TableCell>{detail.note.status === "DRAFT" ? <Input className="min-w-40" value={itemNotes[lot.itemId] ?? ""} onChange={(event) => setItemNotes((current) => ({ ...current, [lot.itemId]: event.target.value }))} /> : lot.note ?? "—"}</TableCell>
                        <TableCell className={difference === null ? "" : difference < 0 ? "text-red-600" : difference > 0 ? "text-green-600" : "text-muted-foreground"}>{difference ?? "—"}</TableCell>
                      </TableRow>;
                    })}</TableBody>
                  </Table>
                </section>;
              })}
              {detail.note.status === "DRAFT" && <div className="flex flex-wrap justify-end gap-2 border-t pt-4">
                <Button variant="outline" onClick={() => void saveCounts()} disabled={isSaving}>Lưu số đếm</Button>
                <Button variant="destructive" onClick={requestCancelStocktake} disabled={isSaving}>Hủy phiếu</Button>
                <Button onClick={requestCompleteStocktake} disabled={isSaving}>Hoàn tất kiểm kê</Button>
              </div>}
            </div>
          </>}
        </SheetContent>
      </Sheet>
      <ConfirmationDialog
        open={pendingStocktakeAction !== null}
        title={pendingStocktakeAction === "complete" ? "Hoàn tất kiểm kê?" : "Hủy phiên kiểm kê?"}
        description={pendingStocktakeAction === "complete"
          ? `Xác nhận hoàn tất phiên ${detail?.note.code ?? ""}. Hệ thống sẽ áp dụng chênh lệch số đếm vào tồn kho.`
          : `Xác nhận hủy phiên ${detail?.note.code ?? ""}. Phiếu đã hủy sẽ không thể hoàn tất.`}
        confirmLabel={pendingStocktakeAction === "complete" ? "Hoàn tất kiểm kê" : "Hủy phiên"}
        destructive={pendingStocktakeAction === "cancel"}
        isLoading={isSaving}
        error={confirmationError}
        onOpenChange={(open) => { if (!open) setPendingStocktakeAction(null); }}
        onConfirm={() => void confirmStocktakeAction()}
      />
    </div>
  );
}
