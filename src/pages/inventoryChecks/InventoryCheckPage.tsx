import { useCallback, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { Banner } from "@/components/common/Banner";
import { DataPagination } from "@/components/common/DataPagination";
import { ErrorState } from "@/components/common/ErrorState";
import { PageHeader } from "@/components/common/PageHeader";
import { SearchInput } from "@/components/common/SearchInput";
import { CreateStocktakeDialog } from "@/components/inventoryChecks/CreateStocktakeDialog";
import { StocktakeActionDialog } from "@/components/inventoryChecks/StocktakeActionDialog";
import { StocktakeDetailSheet } from "@/components/inventoryChecks/StocktakeDetailSheet";
import { StocktakeTable } from "@/components/inventoryChecks/StocktakeTable";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/useAuth";
import { useDebouncedEffect } from "@/hooks/useDebouncedEffect";
import { inventoryProductsQuery } from "@/hooks/useInventoryProducts";
import { useStocktakeDetail } from "@/hooks/useStocktakeDetail";
import { useUrlPage, useUrlState } from "@/hooks/useUrlState";
import { getApiErrorMessage } from "@/lib/apiError";
import { LIST_PAGE_SIZE } from "@/lib/pagination";
import { STOCKTAKE_STATUS_LABEL } from "@/lib/stockNoteStatus";
import { stocktakeService } from "@/services/stocktakeService";
import type { ApiStocktakeDetail, ApiStocktakeStatus } from "@/types";

/** Prefix of the stocktake list and assignee queries: invalidate it after any stocktake change. */
const STOCKTAKES_KEY = ["stocktakes"] as const;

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
  const queryClient = useQueryClient();
  const [status, setStatus] = useUrlState<(typeof STATUS_TAB_VALUES)[number]>("status", "ALL", STATUS_TAB_VALUES);
  // Status, page and the debounced search keyword live in the URL; the box keeps the typed text.
  const [keyword, setKeyword] = useUrlState("q", "");
  const [search, setSearch] = useState(keyword);
  const [page, setPage] = useUrlPage();
  /** Opening a stocktake failed (shown on the page: the sheet closes again). */
  const [openError, setOpenError] = useState<string | null>(null);
  /** `key` changes on every open so the dialog starts empty. */
  const [createDialog, setCreateDialog] = useState({ open: false, key: 0 });

  const notesQuery = useQuery({
    queryKey: [...STOCKTAKES_KEY, "list", status, keyword, page],
    queryFn: () => stocktakeService.list({
      status: status === "ALL" ? undefined : status,
      keyword: keyword || undefined,
      page,
      size: LIST_PAGE_SIZE,
      sort: "createdAt,desc",
    }),
  });
  // Shared cache with the "Kho hàng" page: names and units of the counted products, and the create dialog.
  const productsQuery = useQuery(inventoryProductsQuery);
  const assigneesQuery = useQuery({
    queryKey: [...STOCKTAKES_KEY, "assignees"],
    queryFn: stocktakeService.assignees,
    enabled: isManager,
  });
  const assignees = useMemo(() => assigneesQuery.data ?? [], [assigneesQuery.data]);
  const productsById = useMemo(
    () => new Map((productsQuery.data ?? []).map((product) => [product.productId, product])),
    [productsQuery.data],
  );

  // After an action the list (and each staff's open count) reloads in the background: rows stay
  // on screen instead of flashing back to a skeleton behind the sheet.
  // Not awaited, so a confirm dialog closes as soon as its action is done.
  const reloadNotes = useCallback(async () => {
    void queryClient.invalidateQueries({ queryKey: STOCKTAKES_KEY });
  }, [queryClient]);

  useDebouncedEffect(() => {
    const next = search.trim();
    if (next === keyword) return;
    setKeyword(next);
    setPage(0);
  }, [search, keyword], 250);

  // Page-level errors only; the sheet keeps its own.
  const stocktake = useStocktakeDetail({ reloadNotes, onLoadError: setOpenError });
  const failedSideLoads = [
    { failed: productsQuery.isError, label: "danh sách sản phẩm", retry: () => void productsQuery.refetch() },
    { failed: assigneesQuery.isError, label: "danh sách nhân viên", retry: () => void assigneesQuery.refetch() },
  ].filter(({ failed }) => failed);

  function setCreateOpen(open: boolean) {
    setCreateDialog((current) => ({ open, key: open ? current.key + 1 : current.key }));
  }

  async function handleCreated(created: ApiStocktakeDetail) {
    setCreateOpen(false);
    void reloadNotes();
    stocktake.show(created);
  }

  /** BE name first, then the staff list (active staff only), then the signed-in user. */
  function personName(userId: string | null, name: string | null) {
    if (!userId) return "—";
    return name
      ?? assignees.find((staff) => staff.userId === userId)?.fullName
      ?? (user?.id === userId ? user.name : "Không rõ");
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Kiểm kê kho"
        actions={isManager && <Button onClick={() => setCreateOpen(true)}>Tạo phiếu kiểm kê</Button>}
      />
      {failedSideLoads.length > 0 && (
        <Banner
          tone="danger"
          action={
            <Button
              size="sm"
              variant="ghost"
              className="text-current hover:bg-current/10 hover:text-current"
              onClick={() => failedSideLoads.forEach(({ retry }) => retry())}
            >
              Thử lại
            </Button>
          }
        >
          Không thể tải: {failedSideLoads.map(({ label }) => label).join(", ")}.
        </Banner>
      )}
      {openError && (
        <Banner tone="danger" onDismiss={() => setOpenError(null)}>{openError}</Banner>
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

      <SearchInput
        aria-label="Tìm theo mã phiếu kiểm kê"
        placeholder="Tìm theo mã phiếu..."
        maxLength={100}
        className="sm:max-w-sm"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        onClear={() => setSearch("")}
      />

      {notesQuery.isError ? (
        <Card>
          <ErrorState
            compact
            message={getApiErrorMessage(notesQuery.error, "Không thể tải danh sách phiếu kiểm kê.")}
            onRetry={() => void notesQuery.refetch()}
            isRetrying={notesQuery.isFetching}
          />
        </Card>
      ) : (
        <>
          <StocktakeTable
            notes={notesQuery.data?.content ?? []}
            isLoading={notesQuery.isPending}
            emptyMessage={keyword ? "Không tìm thấy phiếu kiểm kê phù hợp." : "Chưa có phiếu kiểm kê"}
            personName={personName}
            onView={stocktake.open}
          />
          <DataPagination
            page={page + 1}
            totalPages={notesQuery.data?.totalPages ?? 0}
            onPageChange={(p) => setPage(p - 1)}
          />
        </>
      )}

      <CreateStocktakeDialog
        key={createDialog.key}
        open={createDialog.open}
        products={productsQuery.data ?? []}
        productsLoading={productsQuery.isPending}
        productsError={productsQuery.isError ? "Không thể tải danh sách sản phẩm." : null}
        onRetryProducts={() => void productsQuery.refetch()}
        onOpenChange={setCreateOpen}
        onCreated={handleCreated}
      />
      <StocktakeDetailSheet
        stocktake={stocktake}
        isManager={isManager}
        productsById={productsById}
        assignees={assignees}
        assigneesLoading={isManager && assigneesQuery.isPending}
      />
      <StocktakeActionDialog stocktake={stocktake} assignees={assignees} />
    </div>
  );
}
