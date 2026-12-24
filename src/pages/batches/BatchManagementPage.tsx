import { useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Boxes } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

import { LotDetailSheet } from "@/components/batches/LotDetailSheet";
import { LotProductFilter } from "@/components/batches/LotProductFilter";
import { Banner } from "@/components/common/Banner";
import { ConfirmationDialog } from "@/components/common/ConfirmationDialog";
import { DataPagination } from "@/components/common/DataPagination";
import { TableEmptyRow } from "@/components/common/EmptyState";
import { ErrorState } from "@/components/common/ErrorState";
import { PageHeader } from "@/components/common/PageHeader";
import { SearchInput } from "@/components/common/SearchInput";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TableRowsSkeleton } from "@/components/ui/skeleton-patterns";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ROUTES } from "@/config/routes";
import { useAuth } from "@/hooks/useAuth";
import { useDebouncedEffect } from "@/hooks/useDebouncedEffect";
import { inventoryProductsQuery, productCategoriesQuery } from "@/hooks/useInventoryProducts";
import {
  EXPIRING_WITHIN_DAYS,
  expiredLotsQuery,
  expiringLotsQuery,
  INVENTORY_LOTS_KEY,
  LOT_EXPIRY_FILTERS,
  LOT_URL_KEYS,
  type LotExpiryFilter,
} from "@/hooks/useInventoryLots";
import { useUrlPage, useUrlState } from "@/hooks/useUrlState";
import { getApiErrorMessage, getApiErrorStatus } from "@/lib/apiError";
import { formatDate, formatVND } from "@/lib/format";
import { LOT_STATUS_CLASS, LOT_STATUS_LABEL, lotViewStatus } from "@/lib/lotStatus";
import { LIST_PAGE_SIZE } from "@/lib/pagination";
import { STATUS_TONE_CLASS } from "@/lib/statusStyles";
import { inventoryService } from "@/services/inventoryService";
import { stockOutService } from "@/services/stockOutService";
import type { ApiStockLot } from "@/types";

const PENDING_DISPOSALS_QUERY_KEY = ["pending-expired-lot-disposals"] as const;

const dateLabel = (value: string | null) =>
  value ? formatDate(value) : "Không có hạn";

interface BatchManagementPageProps {
  /** False when the parent page (manager "Kho hàng") already shows the page header and its button. */
  showHeader?: boolean;
}

export default function BatchManagementPage({ showHeader = true }: BatchManagementPageProps) {
  const { user } = useAuth();
  const canDispose = user?.role === "STAFF";
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Filters and page live in the URL (survive reload/Back, shareable; links can set `?expiry=`).
  // The box keeps the typed text; only the debounced keyword goes to the URL and the request.
  const [selectedProductId, setSelectedProductId] = useUrlState(LOT_URL_KEYS.product, "");
  const [lotKeyword, setLotKeyword] = useUrlState(LOT_URL_KEYS.keyword, "");
  const [expiryFilter, setExpiryFilter] = useUrlState<LotExpiryFilter>(LOT_URL_KEYS.expiry, "ALL", LOT_EXPIRY_FILTERS);
  const [lotPage, setLotPage] = useUrlPage(LOT_URL_KEYS.page);
  const [lotSearch, setLotSearch] = useState(lotKeyword);
  const [selectedLot, setSelectedLot] = useState<ApiStockLot | null>(null);
  const [pendingDisposalLot, setPendingDisposalLot] = useState<ApiStockLot | null>(null);
  const [isDisposing, setIsDisposing] = useState(false);
  const [disposalError, setDisposalError] = useState<string | null>(null);
  const filtersRef = useRef<HTMLDivElement>(null);

  // Cached and shared with the manager overview tab, so switching tabs does not reload them.
  const productsQuery = useQuery(inventoryProductsQuery);
  const categoriesQuery = useQuery(productCategoriesQuery);
  const expiredQuery = useQuery(expiredLotsQuery);
  const expiringQuery = useQuery(expiringLotsQuery);
  const lotsQuery = useQuery({
    queryKey: [...INVENTORY_LOTS_KEY, "search", selectedProductId, lotKeyword, expiryFilter, lotPage],
    queryFn: () => inventoryService.searchLots({
      productId: selectedProductId || undefined,
      keyword: lotKeyword,
      expiry: expiryFilter,
      page: lotPage,
      size: LIST_PAGE_SIZE,
    }),
  });

  const products = useMemo(
    () => (productsQuery.data ?? []).filter((product) => !product.combo),
    [productsQuery.data],
  );
  const productMap = useMemo(
    () => new Map(products.map((product) => [product.productId, product])),
    [products],
  );
  const stockedProducts = useMemo(
    () => products.filter((product) => product.stockQuantity > 0),
    [products],
  );
  const categoryNames = useMemo(
    () => new Map((categoriesQuery.data ?? []).map((category) => [category.productCategoryId, category.categoryName])),
    [categoriesQuery.data],
  );
  const selectedProduct = productMap.get(selectedProductId);
  const expiredLots = expiredQuery.data ?? [];
  const expiringCount = expiringQuery.data?.length ?? 0;
  const lots = lotsQuery.data?.content ?? [];

  const pendingDisposals = useQuery({
    queryKey: PENDING_DISPOSALS_QUERY_KEY,
    queryFn: stockOutService.pendingExpiredLotDisposals,
    enabled: expiredLots.length > 0,
    refetchInterval: 15_000,
  });
  const pendingCodesByLot = new Map(
    pendingDisposals.data?.map(({ lotId, code }) => [lotId, code]),
  );

  // Failed side loads are listed in one banner with one retry; the lot list shows its own error.
  const sideQueries = [
    { query: productsQuery, label: "danh sách sản phẩm" },
    { query: categoriesQuery, label: "danh mục sản phẩm" },
    { query: expiredQuery, label: "lô đã hết hạn" },
    { query: expiringQuery, label: "cảnh báo sắp hết hạn" },
  ];
  const failedSideQueries = sideQueries.filter(({ query }) => query.isError);

  /** BE sends `productName` on every lot; the product list only covers a BE that does not yet. */
  function lotProductName(lot: ApiStockLot) {
    return lot.productName ?? productMap.get(lot.productId)?.name ?? "Không rõ sản phẩm";
  }

  useDebouncedEffect(() => {
    const next = lotSearch.trim();
    if (next === lotKeyword) return;
    setLotKeyword(next);
    setLotPage(0);
  }, [lotSearch, lotKeyword], 250);

  /** From a banner: filter the lot list by expiry and scroll to it. */
  function showLotsByExpiry(value: LotExpiryFilter) {
    setExpiryFilter(value);
    setLotPage(0);
    filtersRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function disposeExpiredLot() {
    if (!canDispose || !pendingDisposalLot || isDisposing) return;
    const lot = pendingDisposalLot;
    if (lot.currentQuantity <= 0) {
      setDisposalError("Lô này không còn số lượng để hủy.");
      return;
    }

    setIsDisposing(true);
    setDisposalError(null);
    try {
      const stockOutNote = await stockOutService.disposeExpiredLot(lot.lotId);
      await queryClient.cancelQueries({ queryKey: PENDING_DISPOSALS_QUERY_KEY });
      queryClient.setQueryData<typeof pendingDisposals.data>(PENDING_DISPOSALS_QUERY_KEY, (current) => [
        ...(current ?? []).filter((entry) => entry.lotId !== lot.lotId),
        { lotId: lot.lotId, code: stockOutNote.code },
      ]);
      void queryClient.invalidateQueries({ queryKey: PENDING_DISPOSALS_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: INVENTORY_LOTS_KEY });
      setPendingDisposalLot(null);
      toast.success(`Đã gửi quản lý duyệt phiếu hủy ${stockOutNote.code} cho lô ${lot.lotCode}.`);
    } catch (error) {
      if (getApiErrorStatus(error) === 409) void pendingDisposals.refetch();
      setDisposalError(getApiErrorMessage(
        error,
        "Không thể hủy lô. Lô có thể đang được dùng trong phiên kiểm kê hoặc đã thay đổi trạng thái.",
      ));
    } finally {
      setIsDisposing(false);
    }
  }

  // Manager cannot dispose: the column only exists to show lots already waiting for approval.
  const showExpiredActions =
    canDispose || expiredLots.some((lot) => pendingCodesByLot.has(lot.lotId));
  const expiredColumns = showExpiredActions ? 5 : 4;
  // Wait for the product list only when a lot came without `productName` (older BE), so names
  // never flash as "Không rõ sản phẩm"; with the current BE the tables show as soon as lots arrive.
  const needsProductNames = (rows: ApiStockLot[]) =>
    productsQuery.isPending && rows.some((lot) => lot.productName === undefined);
  const expiredLoading = expiredQuery.isPending || needsProductNames(expiredLots);
  const lotsLoading = lotsQuery.isPending || needsProductNames(lots);

  return (
    <div className="flex flex-col gap-6">
      {showHeader && (
        <PageHeader
          title="Quản lý lô hàng"
          description="Theo dõi các lô tồn kho và hạn sử dụng."
          actions={
            <Button
              variant="outline"
              onClick={() => navigate(canDispose ? ROUTES.STAFF.damagedGoods : ROUTES.MANAGER.damagedGoods)}
            >
              {canDispose ? "Tạo phiếu xuất hủy" : "Xem phiếu xuất hủy"}
            </Button>
          }
        />
      )}
      {failedSideQueries.length > 0 && (
        <Banner
          tone="danger"
          action={
            <Button
              size="sm"
              variant="ghost"
              className="text-current hover:bg-current/10 hover:text-current"
              onClick={() => failedSideQueries.forEach(({ query }) => void query.refetch())}
            >
              Thử lại
            </Button>
          }
        >
          Không thể tải: {failedSideQueries.map(({ label }) => label).join(", ")}.
        </Banner>
      )}
      {expiredLots.length > 0 && (
        <Banner
          tone="danger"
          action={
            <Button size="sm" variant="ghost" className="text-current hover:bg-current/10 hover:text-current" onClick={() => showLotsByExpiry("EXPIRED")}>
              Lọc danh sách lô
            </Button>
          }
        >
          {expiredLots.length} lô hàng đã hết hạn
        </Banner>
      )}
      {expiringCount > 0 && (
        <Banner
          tone="warning"
          action={
            <Button size="sm" variant="ghost" className="text-current hover:bg-current/10 hover:text-current" onClick={() => showLotsByExpiry("EXPIRING")}>
              Lọc danh sách lô
            </Button>
          }
        >
          {expiringCount} lô hàng sắp hết hạn trong {EXPIRING_WITHIN_DAYS} ngày
        </Banner>
      )}
      <Card>
        <CardContent className="p-0">
          <div className="border-b p-4 font-medium">Lô hàng đã hết hạn</div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Sản phẩm</TableHead>
                <TableHead>Mã lô</TableHead>
                <TableHead className="text-right">Còn lại</TableHead>
                <TableHead>Hạn sử dụng</TableHead>
                {showExpiredActions && (
                  <TableHead className="text-right">{canDispose ? "Thao tác" : "Phiếu hủy"}</TableHead>
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {expiredLoading ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={expiredColumns} className="p-0">
                    <TableRowsSkeleton columns={["text", "text", "text", "text", ...(showExpiredActions ? ["actions" as const] : [])]} />
                  </TableCell>
                </TableRow>
              ) : expiredQuery.isError ? (
                <TableEmptyRow colSpan={expiredColumns} compact title="Chưa tải được danh sách lô đã hết hạn." />
              ) : expiredLots.length === 0 ? (
                <TableEmptyRow colSpan={expiredColumns} compact title="Không có lô hàng đã hết hạn còn tồn." />
              ) : (
                expiredLots.map((lot) => (
                  <TableRow key={lot.lotId}>
                    <TableCell>{lotProductName(lot)}</TableCell>
                    <TableCell>{lot.lotCode}</TableCell>
                    <TableCell className="text-right">{lot.currentQuantity}</TableCell>
                    <TableCell>{dateLabel(lot.expiryDate)}</TableCell>
                    {showExpiredActions && (
                      <TableCell className="text-right">
                        {pendingCodesByLot.has(lot.lotId) ? (
                          <Badge className={STATUS_TONE_CLASS.warning}>Đang chờ duyệt · {pendingCodesByLot.get(lot.lotId)}</Badge>
                        ) : canDispose ? (
                          <Button
                            size="sm"
                            variant="destructive"
                            disabled={pendingDisposals.isPending}
                            onClick={() => {
                              setDisposalError(null);
                              setPendingDisposalLot(lot);
                            }}
                          >
                            Hủy toàn bộ lô
                          </Button>
                        ) : "—"}
                      </TableCell>
                    )}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      <div ref={filtersRef} className="flex scroll-mt-4 flex-col gap-3 sm:flex-row">
        <LotProductFilter
          products={stockedProducts}
          value={selectedProductId}
          onChange={(productId) => { setSelectedProductId(productId); setLotPage(0); }}
          disabled={productsQuery.isPending}
          className="w-full sm:w-72"
        />
        <SearchInput aria-label="Tìm mã lô" placeholder="Tìm theo mã lô..." maxLength={100} className="flex-1"
          value={lotSearch} onChange={(event) => setLotSearch(event.target.value)} />
        <Select value={expiryFilter} onValueChange={(value) => { setExpiryFilter(value as LotExpiryFilter); setLotPage(0); }}>
          <SelectTrigger aria-label="Lọc theo hạn sử dụng" className="w-full sm:w-52"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Tất cả hạn sử dụng</SelectItem>
            <SelectItem value="EXPIRED">Đã hết hạn</SelectItem>
            <SelectItem value="EXPIRING">Hết hạn trong {EXPIRING_WITHIN_DAYS} ngày</SelectItem>
          </SelectContent>
        </Select>
      </div>
      {selectedProduct && (
        <p className="text-sm text-muted-foreground">
          Danh mục:{" "}
          {categoryNames.get(selectedProduct.categoryId ?? "") ??
            "Chưa phân loại"}{" "}
          · Đơn vị cơ sở:{" "}
          {selectedProduct.units.find((unit) => unit.base)?.unitName ?? "—"}
        </p>
      )}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Sản phẩm</TableHead>
                <TableHead>Mã lô</TableHead>
                <TableHead className="text-right">Số lượng ban đầu</TableHead>
                <TableHead className="text-right">Còn lại</TableHead>
                <TableHead className="text-right">Giá vốn/đv</TableHead>
                <TableHead>Hạn sử dụng</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead className="text-right">Chi tiết</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {lotsLoading ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={8} className="p-0">
                    <TableRowsSkeleton columns={["text", "text", "text", "text", "text", "text", "badge", "actions"]} />
                  </TableCell>
                </TableRow>
              ) : lotsQuery.isError ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={8}>
                    <ErrorState
                      compact
                      message={getApiErrorMessage(lotsQuery.error, "Không thể tải danh sách lô.")}
                      onRetry={() => void lotsQuery.refetch()}
                      isRetrying={lotsQuery.isFetching}
                    />
                  </TableCell>
                </TableRow>
              ) : lots.length === 0 ? (
                <TableEmptyRow colSpan={8} icon={Boxes} title="Không có lô phù hợp" />
              ) : (
                lots.map((lot) => {
                  const status = lotViewStatus(lot);
                  return (
                    <TableRow key={lot.lotId}>
                      <TableCell>{lotProductName(lot)}</TableCell>
                      <TableCell className="font-medium">{lot.lotCode}</TableCell>
                      <TableCell className="text-right">{lot.initialQuantity}</TableCell>
                      <TableCell className="text-right">{lot.currentQuantity}</TableCell>
                      <TableCell className="text-right">{formatVND(lot.unitCost)}</TableCell>
                      <TableCell>{dateLabel(lot.expiryDate)}</TableCell>
                      <TableCell>
                        <Badge className={LOT_STATUS_CLASS[status]}>{LOT_STATUS_LABEL[status]}</Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm" onClick={() => setSelectedLot(lot)}>
                          Xem
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      {!lotsQuery.isError && (
        <DataPagination page={lotPage + 1} totalPages={lotsQuery.data?.totalPages ?? 0} onPageChange={(p) => setLotPage(p - 1)} />
      )}
      <LotDetailSheet
        lot={selectedLot}
        productName={selectedLot ? lotProductName(selectedLot) : ""}
        product={selectedLot ? productMap.get(selectedLot.productId) : undefined}
        purchaseReceiptsPath={canDispose ? ROUTES.STAFF.purchaseReceipts : ROUTES.MANAGER.purchaseReceipts}
        onClose={() => setSelectedLot(null)}
      />
      <ConfirmationDialog
        open={!!pendingDisposalLot}
        title="Hủy toàn bộ lô hàng đã hết hạn?"
        description={
          pendingDisposalLot
            ? `Thao tác sẽ tạo phiếu xuất hủy với lý do EXPIRED để quản lý duyệt xuất ${pendingDisposalLot.currentQuantity} đơn vị còn lại của lô ${pendingDisposalLot.lotCode}.`
            : ""
        }
        confirmLabel="Tạo phiếu chờ duyệt"
        destructive
        isLoading={isDisposing}
        error={disposalError}
        onOpenChange={(open) => {
          if (!open) setPendingDisposalLot(null);
        }}
        onConfirm={() => void disposeExpiredLot()}
      />
    </div>
  );
}
