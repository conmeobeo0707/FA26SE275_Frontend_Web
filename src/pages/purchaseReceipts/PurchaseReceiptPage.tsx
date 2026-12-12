import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Plus } from "lucide-react";

import { ConfirmationDialog } from "@/components/common/ConfirmationDialog";
import { DataPagination } from "@/components/common/DataPagination";
import { PageHeader } from "@/components/common/PageHeader";
import type { SortDir } from "@/components/common/SortableTableHead";
import { PurchaseReceiptDetailSheet } from "@/components/purchaseReceipts/PurchaseReceiptDetailSheet";
import { PurchaseReceiptFormDialog } from "@/components/purchaseReceipts/PurchaseReceiptFormDialog";
import { PurchaseReceiptTable, type ReceiptSortField } from "@/components/purchaseReceipts/PurchaseReceiptTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useSupplierNames } from "@/hooks/useSupplierNames";
import { useUrlPage, useUrlState } from "@/hooks/useUrlState";
import { LIST_PAGE_SIZE } from "@/lib/pagination";
import { STOCK_IN_STATUS_LABEL } from "@/lib/stockNoteStatus";
import { productApiService } from "@/services/productApiService";
import { stockInService } from "@/services/stockInService";
import type { ApiNoteStatus, ApiProduct, ApiStockInDetail, ApiStockInNote } from "@/types";
import { PurchaseReceiptSummaryCards } from "./PurchaseReceiptSummaryCards";

const STATUS_TAB_VALUES = ["ALL", "PENDING", "COMPLETED", "CANCELLED"] as const satisfies readonly (ApiNoteStatus | "ALL")[];

export default function PurchaseReceiptPage() {
  const [notes, setNotes] = useState<ApiStockInNote[]>([]);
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
  const [error, setError] = useState<string | null>(null);
  const [sortField, setSortField] = useState<ReceiptSortField | null>(null);
  const [sortDir, setSortDir] = useState<SortDir>("asc");

  const [detail, setDetail] = useState<ApiStockInDetail | null>(null);
  /** `key` changes on every open; `editing` is null when creating. */
  const [receiptForm, setReceiptForm] = useState<{ open: boolean; key: number; editing: ApiStockInDetail | null }>({
    open: false,
    key: 0,
    editing: null,
  });
  const [pendingStatusChange, setPendingStatusChange] = useState<{
    stockInNote: ApiStockInNote;
    action: "complete" | "cancel";
  } | null>(null);
  const [isChangingStatus, setIsChangingStatus] = useState(false);
  const [statusChangeError, setStatusChangeError] = useState<string | null>(null);

  const supplierNames = useSupplierNames([...notes.map((note) => note.supplierId), detail?.note.supplierId]);
  const productById = useMemo(
    () => new Map(products.map((product) => [product.productId, product])),
    [products],
  );

  function handleSort(field: ReceiptSortField) {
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

  function openForm(editing: ApiStockInDetail | null) {
    setReceiptForm((current) => ({ open: true, key: current.key + 1, editing }));
  }
  function closeForm() {
    setReceiptForm((current) => ({ ...current, open: false }));
  }

  async function openEdit(stockInNote: ApiStockInNote) {
    setDetail(null);
    setError(null);
    try {
      openForm(await stockInService.get(stockInNote.noteId));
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

  function handleSaved() {
    closeForm();
    setSummaryKey((k) => k + 1);
    void loadNotes();
  }

  function requestStatusChange(stockInNote: ApiStockInNote, action: "complete" | "cancel") {
    setDetail(null);
    setStatusChangeError(null);
    setPendingStatusChange({ stockInNote, action });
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
            setError(null);
            openForm(null);
          }}
          disabled={!products.length}
        >
          <Plus className="size-4" /> Tạo phiếu nhập
        </Button>
      </div>

      <Input aria-label="Tìm theo mã phiếu" placeholder="Tìm theo mã phiếu..." maxLength={100}
        value={keyword} onChange={(event) => { setKeyword(event.target.value); setPage(0); }}
        className="sm:max-w-sm" />

      <PurchaseReceiptTable
        notes={notes}
        isLoading={isLoading}
        supplierNames={supplierNames}
        sortField={sortField}
        sortDir={sortDir}
        onSort={handleSort}
        onView={(note) => void viewDetails(note)}
      />

      <DataPagination
        page={page + 1}
        totalPages={totalPages}
        onPageChange={(p) => setPage(p - 1)}
      />

      <PurchaseReceiptDetailSheet
        detail={detail}
        supplierName={detail ? supplierNames.get(detail.note.supplierId) : undefined}
        productById={productById}
        onClose={() => setDetail(null)}
        onEdit={() => detail && void openEdit(detail.note)}
        onComplete={() => detail && requestStatusChange(detail.note, "complete")}
        onCancel={() => detail && requestStatusChange(detail.note, "cancel")}
      />

      <PurchaseReceiptFormDialog
        open={receiptForm.open}
        formKey={receiptForm.key}
        editing={receiptForm.editing}
        products={products}
        productById={productById}
        onClose={closeForm}
        onSaved={handleSaved}
      />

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
