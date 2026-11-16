import { useCallback, useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
import { supplierApiService } from "@/services/supplierApiService";
import { supplierPaymentService } from "@/services/supplierPaymentService";
import { formatDate, formatDateTime } from "@/lib/format";
import type {
  ApiStockInNote,
  ApiSupplier,
  ApiSupplierPayment,
  ApiSupplierPaymentDetail,
  SupplierPaymentCreateRequest,
  SupplierRequest,
} from "@/types";

const PAGE_SIZE = 10;
const currency = (amount: number) => amount.toLocaleString("vi-VN") + " ₫";
const dateTime = formatDateTime;
const emptyForm: SupplierRequest = {
  supplierName: "",
  phoneNumber: "",
  email: "",
  address: "",
};

interface SupplierManagementPanelProps {
  allowDelete?: boolean;
}

export function SupplierManagementPanel({
  allowDelete = false,
}: SupplierManagementPanelProps) {
  const [suppliers, setSuppliers] = useState<ApiSupplier[]>([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [keyword, setKeyword] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<ApiSupplier | null>(
    null,
  );
  const [form, setForm] = useState<SupplierRequest>(emptyForm);
  const [historySupplier, setHistorySupplier] = useState<ApiSupplier | null>(
    null,
  );
  const [history, setHistory] = useState<ApiStockInNote[]>([]);
  const [paymentSupplier, setPaymentSupplier] = useState<ApiSupplier | null>(
    null,
  );
  const [payments, setPayments] = useState<ApiSupplierPayment[]>([]);
  const [paymentNotes, setPaymentNotes] = useState<ApiStockInNote[]>([]);
  const [selectedNoteId, setSelectedNoteId] = useState("");
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
  const [paymentDetail, setPaymentDetail] =
    useState<ApiSupplierPaymentDetail | null>(null);

  const outstandingTotal = useMemo(
    () =>
      history.reduce((total, stockInNote) => total + stockInNote.debtAmount, 0),
    [history],
  );

  const loadSuppliers = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await supplierApiService.list({
        keyword: keyword.trim() || undefined,
        page,
        size: PAGE_SIZE,
        sort: "supplierName,asc",
      });
      setSuppliers(result.content);
      setTotalPages(result.totalPages);
    } catch {
      setError("Không thể tải danh sách nhà cung cấp.");
    } finally {
      setIsLoading(false);
    }
  }, [keyword, page]);

  useEffect(() => {
    const timeout = window.setTimeout(
      () => void loadSuppliers(),
      keyword.trim() ? 250 : 0,
    );
    return () => window.clearTimeout(timeout);
  }, [loadSuppliers, keyword]);

  function openCreate() {
    setEditingSupplier(null);
    setForm({ ...emptyForm });
    setFormOpen(true);
    setError(null);
  }
  function openEdit(supplier: ApiSupplier) {
    setEditingSupplier(supplier);
    setForm({
      supplierName: supplier.supplierName,
      phoneNumber: supplier.phoneNumber ?? "",
      email: supplier.email ?? "",
      address: supplier.address ?? "",
    });
    setFormOpen(true);
    setError(null);
  }

  async function saveSupplier() {
    if (!form.supplierName.trim()) {
      setError("Tên nhà cung cấp là bắt buộc.");
      return;
    }
    setIsSaving(true);
    setError(null);
    try {
      const payload = {
        ...form,
        supplierName: form.supplierName.trim(),
        phoneNumber: form.phoneNumber?.trim() || undefined,
        email: form.email?.trim() || undefined,
        address: form.address?.trim() || undefined,
      };
      if (editingSupplier)
        await supplierApiService.update(editingSupplier.supplierId, payload);
      else await supplierApiService.create(payload);
      setFormOpen(false);
      await loadSuppliers();
    } catch {
      setError("Không thể lưu nhà cung cấp. Kiểm tra thông tin và thử lại.");
    } finally {
      setIsSaving(false);
    }
  }

  async function deleteSupplier(supplier: ApiSupplier) {
    if (!window.confirm(`Xóa nhà cung cấp ${supplier.supplierName}?`)) return;
    setError(null);
    try {
      await supplierApiService.remove(supplier.supplierId);
      await loadSuppliers();
    } catch {
      setError(
        "Không thể xóa nhà cung cấp. Nhà cung cấp có thể đã được dùng trong phiếu nhập.",
      );
    }
  }

  async function openStockInHistory(supplier: ApiSupplier) {
    setHistorySupplier(supplier);
    setHistory([]);
    setError(null);
    try {
      const result = await supplierApiService.stockInHistoryAll(
        supplier.supplierId,
        { sort: "createdAt,desc" },
      );
      setHistory(result);
    } catch {
      setError("Không thể tải lịch sử phiếu nhập của nhà cung cấp.");
    }
  }

  async function openPayments(supplier: ApiSupplier) {
    setPaymentSupplier(supplier);
    setError(null);
    setPayments([]);
    setPaymentNotes([]);
    try {
      const [paymentPage, completedNotes] = await Promise.all([
        supplierPaymentService.list(supplier.supplierId, {
          page: 0,
          size: 50,
          sort: "createdAt,desc",
        }),
        supplierApiService.stockInHistoryAll(supplier.supplierId, {
          status: "COMPLETED",
          sort: "createdAt,desc",
        }),
      ]);
      setPayments(paymentPage.content);
      setPaymentNotes(completedNotes);
    } catch {
      setError("Không thể tải lịch sử thanh toán nhà cung cấp.");
    }
  }

  async function submitPayment() {
    const stockInNote = paymentNotes.find(
      (item) => item.noteId === selectedNoteId,
    );
    const amount = Number(paymentAmount);
    if (
      !paymentSupplier ||
      !stockInNote ||
      !Number.isFinite(amount) ||
      amount <= 0 ||
      amount > stockInNote.debtAmount
    ) {
      setError(
        "Số tiền phải lớn hơn 0 và không vượt quá công nợ còn lại của phiếu nhập.",
      );
      return;
    }
    const request: SupplierPaymentCreateRequest = {
      amount,
      details: [{ stockInNoteId: stockInNote.noteId, amount }],
    };
    setIsSaving(true);
    setError(null);
    try {
      await supplierPaymentService.create(paymentSupplier.supplierId, request);
      setPaymentDialogOpen(false);
      setPaymentAmount("");
      setSelectedNoteId("");
      await openPayments(paymentSupplier);
    } catch {
      setError(
        "Không thể ghi nhận thanh toán. Kiểm tra công nợ và trạng thái phiếu nhập.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function viewPayment(paymentId: string) {
    if (!paymentSupplier) return;
    try {
      setPaymentDetail(
        await supplierPaymentService.get(paymentSupplier.supplierId, paymentId),
      );
    } catch {
      setError("Không thể tải chi tiết thanh toán.");
    }
  }

  const selectedPaymentNote = paymentNotes.find(
    (stockInNote) => stockInNote.noteId === selectedNoteId,
  );

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Quản lý nhà cung cấp
        </h1>
        <p className="text-sm text-muted-foreground">
          Thông tin nhà cung cấp, phiếu nhập và thanh toán công nợ.
        </p>
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-lg flex-1">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Tìm nhà cung cấp theo tên…"
            value={keyword}
            onChange={(event) => {
              setKeyword(event.target.value);
              setPage(0);
            }}
          />
        </div>
        <Button onClick={openCreate}>Thêm nhà cung cấp</Button>
      </div>
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tên nhà cung cấp</TableHead>
                <TableHead>Số điện thoại</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Địa chỉ</TableHead>
                <TableHead>Ngày tạo</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="py-12 text-center text-muted-foreground"
                  >
                    Đang tải…
                  </TableCell>
                </TableRow>
              ) : suppliers.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="py-12 text-center text-muted-foreground"
                  >
                    Chưa có nhà cung cấp
                  </TableCell>
                </TableRow>
              ) : (
                suppliers.map((supplier) => (
                  <TableRow key={supplier.supplierId}>
                    <TableCell className="font-medium">
                      {supplier.supplierName}
                    </TableCell>
                    <TableCell>{supplier.phoneNumber ?? "—"}</TableCell>
                    <TableCell>{supplier.email ?? "—"}</TableCell>
                    <TableCell>{supplier.address ?? "—"}</TableCell>
                    <TableCell>{formatDate(supplier.createdAt)}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => void openStockInHistory(supplier)}
                        >
                          Phiếu nhập
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => void openPayments(supplier)}
                        >
                          Thanh toán
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => openEdit(supplier)}
                        >
                          Sửa
                        </Button>
                        {allowDelete && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => void deleteSupplier(supplier)}
                          >
                            Xóa
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-3">
          <span className="text-sm text-muted-foreground">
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

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingSupplier ? "Cập nhật nhà cung cấp" : "Tạo nhà cung cấp"}
            </DialogTitle>
            <DialogDescription>
              Nhập thông tin theo dữ liệu supplier trong hệ thống.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="grid gap-1">
              <Label>Tên nhà cung cấp*</Label>
              <Input
                value={form.supplierName}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    supplierName: event.target.value,
                  }))
                }
              />
            </div>
            <div className="grid gap-1">
              <Label>Số điện thoại</Label>
              <Input
                value={form.phoneNumber ?? ""}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    phoneNumber: event.target.value,
                  }))
                }
              />
            </div>
            <div className="grid gap-1">
              <Label>Email</Label>
              <Input
                type="email"
                value={form.email ?? ""}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    email: event.target.value,
                  }))
                }
              />
            </div>
            <div className="grid gap-1">
              <Label>Địa chỉ</Label>
              <Input
                value={form.address ?? ""}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    address: event.target.value,
                  }))
                }
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setFormOpen(false)}>
              Đóng
            </Button>
            <Button disabled={isSaving} onClick={() => void saveSupplier()}>
              {isSaving ? "Đang lưu…" : "Lưu"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Sheet
        open={!!historySupplier}
        onOpenChange={(open) => !open && setHistorySupplier(null)}
      >
        <SheetContent className="sm:max-w-3xl overflow-y-auto">
          {historySupplier && (
            <>
              <SheetHeader>
                <SheetTitle>{historySupplier.supplierName}</SheetTitle>
                <SheetDescription>
                  Lịch sử phiếu nhập · Tổng công nợ trong trang này:{" "}
                  {currency(outstandingTotal)}
                </SheetDescription>
              </SheetHeader>
              <div className="px-4">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Mã phiếu</TableHead>
                      <TableHead>Ngày nhập</TableHead>
                      <TableHead>Tổng tiền</TableHead>
                      <TableHead>Đã trả</TableHead>
                      <TableHead>Còn nợ</TableHead>
                      <TableHead>Trạng thái</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {history.map((stockInNote) => (
                      <TableRow key={stockInNote.noteId}>
                        <TableCell className="font-medium">
                          {stockInNote.code}
                        </TableCell>
                        <TableCell>
                          {dateTime(stockInNote.receiptDate)}
                        </TableCell>
                        <TableCell>
                          {currency(stockInNote.totalAmount)}
                        </TableCell>
                        <TableCell>
                          {currency(stockInNote.paidAmount)}
                        </TableCell>
                        <TableCell
                          className={
                            stockInNote.debtAmount > 0 ? "text-destructive" : ""
                          }
                        >
                          {currency(stockInNote.debtAmount)}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{stockInNote.status}</Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      <Sheet
        open={!!paymentSupplier}
        onOpenChange={(open) => !open && setPaymentSupplier(null)}
      >
        <SheetContent className="sm:max-w-3xl overflow-y-auto">
          {paymentSupplier && (
            <>
              <SheetHeader>
                <SheetTitle>
                  Thanh toán · {paymentSupplier.supplierName}
                </SheetTitle>
                <SheetDescription>
                  Ghi nhận thanh toán và phân bổ vào phiếu nhập đã hoàn tất.
                </SheetDescription>
              </SheetHeader>
              <div className="flex justify-end px-4">
                <Button
                  onClick={() => {
                    setSelectedNoteId("");
                    setPaymentAmount("");
                    setPaymentDialogOpen(true);
                  }}
                >
                  Ghi nhận thanh toán
                </Button>
              </div>
              <div className="px-4">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Mã thanh toán</TableHead>
                      <TableHead>Ngày</TableHead>
                      <TableHead>Số tiền</TableHead>
                      <TableHead className="text-right">Chi tiết</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {payments.map((payment) => (
                      <TableRow key={payment.id}>
                        <TableCell className="font-medium">
                          {payment.code}
                        </TableCell>
                        <TableCell>{dateTime(payment.createdAt)}</TableCell>
                        <TableCell>{currency(payment.amount)}</TableCell>
                        <TableCell className="text-right">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => void viewPayment(payment.id)}
                          >
                            Xem
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      <Dialog open={paymentDialogOpen} onOpenChange={setPaymentDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ghi nhận thanh toán NCC</DialogTitle>
            <DialogDescription>
              Không thể phân bổ vượt công nợ còn lại của phiếu nhập.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="grid gap-1">
              <Label>Phiếu nhập đã hoàn tất</Label>
              <select
                className="h-10 rounded-md border bg-background px-3 text-sm"
                value={selectedNoteId}
                onChange={(event) => setSelectedNoteId(event.target.value)}
              >
                <option value="">Chọn phiếu nhập</option>
                {paymentNotes
                  .filter((stockInNote) => stockInNote.debtAmount > 0)
                  .map((stockInNote) => (
                    <option key={stockInNote.noteId} value={stockInNote.noteId}>
                      {stockInNote.code} · còn nợ{" "}
                      {currency(stockInNote.debtAmount)}
                    </option>
                  ))}
              </select>
            </div>
            <div className="grid gap-1">
              <Label>Số tiền</Label>
              <Input
                type="number"
                min="0.01"
                max={selectedPaymentNote?.debtAmount}
                step="0.01"
                value={paymentAmount}
                onChange={(event) => setPaymentAmount(event.target.value)}
              />
            </div>
            {selectedPaymentNote && (
              <p className="text-sm text-muted-foreground">
                Công nợ còn lại: {currency(selectedPaymentNote.debtAmount)}
              </p>
            )}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setPaymentDialogOpen(false)}
            >
              Đóng
            </Button>
            <Button disabled={isSaving} onClick={() => void submitPayment()}>
              {isSaving ? "Đang lưu…" : "Lưu thanh toán"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!paymentDetail}
        onOpenChange={(open) => !open && setPaymentDetail(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{paymentDetail?.payment.code}</DialogTitle>
            <DialogDescription>
              {paymentDetail
                ? `${dateTime(paymentDetail.payment.createdAt)} · ${currency(paymentDetail.payment.amount)}`
                : ""}
            </DialogDescription>
          </DialogHeader>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Phiếu nhập</TableHead>
                <TableHead>Số tiền phân bổ</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paymentDetail?.details.map((allocation) => (
                <TableRow key={allocation.id}>
                  <TableCell>
                    {allocation.stockInNoteCode ?? allocation.stockInNoteId}
                  </TableCell>
                  <TableCell>{currency(allocation.amount)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </DialogContent>
      </Dialog>
    </div>
  );
}
