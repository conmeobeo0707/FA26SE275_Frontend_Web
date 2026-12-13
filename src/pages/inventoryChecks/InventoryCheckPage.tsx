import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { DataPagination } from "@/components/common/DataPagination";
import { PageHeader } from "@/components/common/PageHeader";
import { CreateStocktakeDialog } from "@/components/inventoryChecks/CreateStocktakeDialog";
import { StocktakeActionDialog } from "@/components/inventoryChecks/StocktakeActionDialog";
import { StocktakeDetailSheet } from "@/components/inventoryChecks/StocktakeDetailSheet";
import { StocktakeTable } from "@/components/inventoryChecks/StocktakeTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/useAuth";
import { useStocktakeDetail } from "@/hooks/useStocktakeDetail";
import { useUrlPage, useUrlState } from "@/hooks/useUrlState";
import { LIST_PAGE_SIZE } from "@/lib/pagination";
import { STOCKTAKE_STATUS_LABEL } from "@/lib/stockNoteStatus";
import { productApiService } from "@/services/productApiService";
import { stocktakeService, type StocktakeAssignee } from "@/services/stocktakeService";
import type { ApiProduct, ApiStocktakeDetail, ApiStocktakeNote, ApiStocktakeStatus } from "@/types";

const STATUS_TAB_VALUES = [
  "ALL",
  "DRAFT",
  "ASSIGNED",
  "PENDING_REVIEW",
  "PENDING_DISPOSAL",
  "COMPLETED",
  "CANCELLED",
] as const satisfies readonly (ApiStocktakeStatus | "ALL")[];

/** Stocktakes. Manager creates, assigns and reviews them; Staff count the lots and create the disposal note. */
export default function InventoryCheckPage() {
  const { user } = useAuth();
  const isManager = user?.role === "MANAGER";
  const [assignees, setAssignees] = useState<StocktakeAssignee[]>([]);
  const [notes, setNotes] = useState<ApiStocktakeNote[]>([]);
  const [products, setProducts] = useState<ApiProduct[]>([]);
  const [status, setStatus] = useUrlState<(typeof STATUS_TAB_VALUES)[number]>("status", "ALL", STATUS_TAB_VALUES);
  const [keyword, setKeyword] = useState("");
  const latestNotesRequest = useRef(0);
  const [page, setPage] = useUrlPage();
  const [totalPages, setTotalPages] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  /** `key` changes on every open so the dialog starts empty. */
  const [createDialog, setCreateDialog] = useState({ open: false, key: 0 });
  const productsById = useMemo(
    () => new Map(products.map((product) => [product.productId, product])),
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

  const stocktake = useStocktakeDetail({ reloadNotes: loadNotes, onError: setError });

  function setCreateOpen(open: boolean) {
    setCreateDialog((current) => ({ open, key: open ? current.key + 1 : current.key }));
  }

  async function handleCreated(created: ApiStocktakeDetail) {
    setCreateOpen(false);
    await loadNotes();
    stocktake.show(created);
  }

  function staffName(userId: string) {
    return (
      assignees.find((staff) => staff.userId === userId)?.fullName ??
      (user?.id === userId ? user.name : "Không rõ nhân viên")
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Kiểm kê kho"
        actions={isManager && <Button onClick={() => setCreateOpen(true)}>Tạo phiếu kiểm kê</Button>}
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
          {STATUS_TAB_VALUES.map((tab) => (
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

      <StocktakeTable
        notes={notes}
        isLoading={isLoading}
        emptyMessage={keyword.trim() ? "Không tìm thấy phiếu kiểm kê phù hợp." : "Chưa có phiếu kiểm kê"}
        staffName={staffName}
        onView={stocktake.open}
      />

      <DataPagination
        page={page + 1}
        totalPages={totalPages}
        onPageChange={(p) => setPage(p - 1)}
      />

      <CreateStocktakeDialog
        key={createDialog.key}
        open={createDialog.open}
        products={products}
        onOpenChange={setCreateOpen}
        onCreated={handleCreated}
      />
      <StocktakeDetailSheet
        stocktake={stocktake}
        isManager={isManager}
        productsById={productsById}
        assignees={assignees}
        error={error}
      />
      <StocktakeActionDialog stocktake={stocktake} />
    </div>
  );
}
