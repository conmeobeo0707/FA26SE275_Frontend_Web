import { formatVnDateTime } from "@/lib/vnTime";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeftRight } from "lucide-react";
import { Banner } from "@/components/common/Banner";
import { PageHeader } from "@/components/common/PageHeader";
import { TableEmptyRow } from "@/components/common/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataPagination } from "@/components/common/DataPagination";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TableRowsSkeleton } from "@/components/ui/skeleton-patterns";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { inventoryProductsQuery } from "@/hooks/useInventoryProducts";
import { useUrlPage, useUrlState } from "@/hooks/useUrlState";
import { getApiErrorMessage } from "@/lib/apiError";
import { formatNumber } from "@/lib/format";
import { STATUS_TONE_CLASS, TREND_TONE_CLASS } from "@/lib/statusStyles";
import { STOCK_TRANSACTION_REF_LABEL, STOCK_TRANSACTION_REF_TYPES, STOCK_TRANSACTION_TYPES, STOCK_TRANSACTION_TYPE_LABEL, STOCK_TRANSACTION_TYPE_TONE } from "@/lib/stockTransactionType";
import { inventoryService } from "@/services/inventoryService";
import { stockTransactionService, type ListStockTransactionsParams } from "@/services/stockTransactionService";
import { ApiProductStatus, type ApiProduct, type ApiStockLot, type ApiStockTransaction, type ApiStockTransactionRefType, type ApiStockTransactionType, type SpringPage } from "@/types";
import { LIST_PAGE_SIZE } from "@/lib/pagination";

const EMPTY_TRANSACTIONS: ApiStockTransaction[] = [];
const EMPTY_PRODUCTS: ApiProduct[] = [];
const formatQuantity = (value: number) => `${value > 0 ? "+" : ""}${formatNumber(value)}`;
/** `datetime-local` has no seconds: make the upper bound cover the whole chosen minute. */
const endOfMinute = (value: string) => (value.length === 16 ? `${value}:59.999999` : value);

interface FilterState {
  productId: string;
  stockLotId: string;
  transactionType: string;
  refType: string;
  refCode: string;
  from: string;
  to: string;
}

const EMPTY_FILTERS: FilterState = {
  productId: "ALL",
  stockLotId: "ALL",
  transactionType: "ALL",
  refType: "ALL",
  refCode: "",
  from: "",
  to: "",
};

const EMPTY_FILTERS_KEY = JSON.stringify(EMPTY_FILTERS);

const TYPE_OPTIONS: readonly string[] = ["ALL", ...STOCK_TRANSACTION_TYPES];
const REF_TYPE_OPTIONS: readonly string[] = ["ALL", ...STOCK_TRANSACTION_REF_TYPES];
/** `datetime-local` value (`YYYY-MM-DDTHH:mm`); anything else in the URL is ignored. */
const isDateTimeLocal = (value: string) => /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value);

export default function StockTransactionHistoryPage() {
  // Same cache as the inventory overview and lots pages: switching between them does not reload it.
  const productQuery = useQuery(inventoryProductsQuery);
  const products = productQuery.data ?? EMPTY_PRODUCTS;
  const [lots, setLots] = useState<ApiStockLot[]>([]);
  // Applied filters and page live in the URL (survive reload, Back/Forward, shared links);
  // the form edits a draft copy that is written to the URL on "Tìm giao dịch".
  const [urlProductId, setUrlProductId] = useUrlState("product", "ALL");
  const [urlLotId, setUrlLotId] = useUrlState("lot", "ALL");
  const [urlType, setUrlType] = useUrlState("type", "ALL", TYPE_OPTIONS);
  const [urlRefType, setUrlRefType] = useUrlState("refType", "ALL", REF_TYPE_OPTIONS);
  const [urlRefCode, setUrlRefCode] = useUrlState("refCode", "");
  const [urlFrom, setUrlFrom] = useUrlState("from", "");
  const [urlTo, setUrlTo] = useUrlState("to", "");
  const [page, setPage] = useUrlPage();
  const appliedFilters = useMemo<FilterState>(() => ({
    productId: urlProductId,
    // A lot only makes sense inside its product.
    stockLotId: urlProductId === "ALL" ? "ALL" : urlLotId,
    transactionType: urlType,
    refType: urlRefType,
    refCode: urlRefCode.trim(),
    from: isDateTimeLocal(urlFrom) ? urlFrom : "",
    to: isDateTimeLocal(urlTo) ? urlTo : "",
  }), [urlProductId, urlLotId, urlType, urlRefType, urlRefCode, urlFrom, urlTo]);
  const [filters, setFilters] = useState<FilterState>(appliedFilters);
  // Back/Forward or a pasted link changes the URL: reset the draft form to match it.
  const appliedKey = JSON.stringify(appliedFilters);
  const [syncedKey, setSyncedKey] = useState(appliedKey);
  if (syncedKey !== appliedKey) {
    setSyncedKey(appliedKey);
    setFilters(appliedFilters);
  }
  const [transactionsPage, setTransactionsPage] = useState<SpringPage<ApiStockTransaction> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingLots, setIsLoadingLots] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Combos have no lots, so they never have stock transactions.
  const filterProducts = useMemo(() => products.filter((product) => !product.combo), [products]);
  const transactions = transactionsPage?.content ?? EMPTY_TRANSACTIONS;

  useEffect(() => {
    let isMounted = true;
    if (filters.productId === "ALL") {
      setLots([]);
      setIsLoadingLots(false);
      setFilters((current) => current.stockLotId === "ALL" ? current : { ...current, stockLotId: "ALL" });
      return;
    }
    setIsLoadingLots(true);
    inventoryService.lots(filters.productId, true)
      .then((result) => { if (isMounted) setLots(result); })
      .catch((err) => { if (isMounted) setError(getApiErrorMessage(err, "Không thể tải danh sách lô của sản phẩm đã chọn.")); })
      .finally(() => { if (isMounted) setIsLoadingLots(false); });
    return () => { isMounted = false; };
  }, [filters.productId]);

  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);
    setError(null);
    const params: ListStockTransactionsParams = {
      productId: appliedFilters.productId === "ALL" ? undefined : appliedFilters.productId,
      stockLotId: appliedFilters.stockLotId === "ALL" ? undefined : appliedFilters.stockLotId,
      transactionType: appliedFilters.transactionType === "ALL" ? undefined : appliedFilters.transactionType as ApiStockTransactionType,
      refType: appliedFilters.refType === "ALL" ? undefined : appliedFilters.refType as ApiStockTransactionRefType,
      refCode: appliedFilters.refCode.trim() || undefined,
      from: appliedFilters.from || undefined,
      to: appliedFilters.to ? endOfMinute(appliedFilters.to) : undefined,
      page,
      size: LIST_PAGE_SIZE,
      sort: "createdAt,desc",
    };
    stockTransactionService.list(params)
      .then((result) => { if (isMounted) setTransactionsPage(result); })
      .catch((err) => { if (isMounted) setError(getApiErrorMessage(err, "Không thể tải lịch sử giao dịch kho.")); })
      .finally(() => { if (isMounted) setIsLoading(false); });
    return () => { isMounted = false; };
  }, [appliedFilters, page]);

  function updateFilter<K extends keyof FilterState>(key: K, value: FilterState[K]) {
    setFilters((current) => ({ ...current, [key]: value }));
  }

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (filters.from && filters.to && filters.from > filters.to) {
      setError("Thời điểm bắt đầu không được sau thời điểm kết thúc.");
      return;
    }
    setError(null);
    writeFilters({ ...filters, refCode: filters.refCode.trim() });
  }

  function writeFilters(next: FilterState) {
    setUrlProductId(next.productId);
    setUrlLotId(next.productId === "ALL" ? "ALL" : next.stockLotId);
    setUrlType(next.transactionType);
    setUrlRefType(next.refType);
    setUrlRefCode(next.refCode);
    setUrlFrom(next.from);
    setUrlTo(next.to);
    setPage(0);
  }

  function clearFilters() {
    setFilters(EMPTY_FILTERS);
    writeFilters(EMPTY_FILTERS);
    setError(null);
  }

  return <div className="flex flex-col gap-6">
    <PageHeader
      title="Lịch sử giao dịch kho"
      description="Tra cứu các lần nhập, xuất và điều chỉnh tồn theo từng lô."
    />

    {productQuery.isError && (
      <Banner
        tone="danger"
        action={<Button size="sm" variant="outline" onClick={() => void productQuery.refetch()} disabled={productQuery.isFetching}>{productQuery.isFetching ? "Đang thử lại…" : "Thử lại"}</Button>}
      >
        Không thể tải danh sách sản phẩm nên chưa hiện được tên sản phẩm và bộ lọc theo sản phẩm.
      </Banner>
    )}
    {error && <Banner tone="danger">{error}</Banner>}

    <Card><CardContent className="p-4">
      <form className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" onSubmit={applyFilters}>
        <div className="grid gap-2"><Label htmlFor="stx-product">Sản phẩm</Label>
          <Select value={filters.productId} onValueChange={(value) => { updateFilter("productId", value); updateFilter("stockLotId", "ALL"); }} disabled={productQuery.isPending}>
            <SelectTrigger id="stx-product" className="w-full">{productQuery.isPending ? <span className="text-muted-foreground">Đang tải sản phẩm…</span> : <SelectValue placeholder="Tất cả sản phẩm" />}</SelectTrigger>
            <SelectContent><SelectItem value="ALL">Tất cả sản phẩm</SelectItem>{filterProducts.map((product) => <SelectItem key={product.productId} value={product.productId}>{product.name} · {product.sku}{product.status === ApiProductStatus.Discontinue ? " (Ngưng bán)" : ""}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="grid gap-2"><Label htmlFor="stx-lot">Lô hàng</Label>
          <Select value={filters.stockLotId} onValueChange={(value) => updateFilter("stockLotId", value)} disabled={filters.productId === "ALL" || isLoadingLots}>
            <SelectTrigger id="stx-lot" className="w-full"><SelectValue placeholder={filters.productId === "ALL" ? "Chọn sản phẩm trước" : isLoadingLots ? "Đang tải lô…" : "Tất cả lô"} /></SelectTrigger>
            <SelectContent><SelectItem value="ALL">Tất cả lô</SelectItem>{lots.map((lot) => <SelectItem key={lot.lotId} value={lot.lotId}>{lot.lotCode}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="grid gap-2"><Label htmlFor="stx-type">Loại giao dịch</Label>
          <Select value={filters.transactionType} onValueChange={(value) => updateFilter("transactionType", value)}>
            <SelectTrigger id="stx-type" className="w-full"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="ALL">Tất cả loại</SelectItem>{STOCK_TRANSACTION_TYPES.map((type) => <SelectItem key={type} value={type}>{STOCK_TRANSACTION_TYPE_LABEL[type]}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="grid gap-2"><Label htmlFor="stx-ref-type">Loại phiếu tham chiếu</Label>
          <Select value={filters.refType} onValueChange={(value) => updateFilter("refType", value)}>
            <SelectTrigger id="stx-ref-type" className="w-full"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="ALL">Tất cả loại phiếu</SelectItem>{STOCK_TRANSACTION_REF_TYPES.map((type) => <SelectItem key={type} value={type}>{STOCK_TRANSACTION_REF_LABEL[type]}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="grid gap-2"><Label htmlFor="stx-from">Từ thời điểm (giờ VN)</Label><Input id="stx-from" type="datetime-local" value={filters.from} onChange={(event) => updateFilter("from", event.target.value)} /></div>
        <div className="grid gap-2"><Label htmlFor="stx-to">Đến thời điểm (giờ VN)</Label><Input id="stx-to" type="datetime-local" value={filters.to} onChange={(event) => updateFilter("to", event.target.value)} /></div>
        <div className="grid gap-2 sm:col-span-2"><Label htmlFor="stx-ref-code">Mã phiếu tham chiếu</Label><Input id="stx-ref-code" value={filters.refCode} onChange={(event) => updateFilter("refCode", event.target.value)} placeholder="Ví dụ STK-A1B2C3D4" /></div>
        <div className="flex flex-wrap items-end justify-end gap-2 sm:col-span-2 xl:col-span-4">
          <Button type="button" variant="outline" onClick={clearFilters}>Xóa bộ lọc</Button>
          <Button type="submit" disabled={isLoading}>{isLoading ? "Đang tìm…" : "Tìm giao dịch"}</Button>
        </div>
      </form>
    </CardContent></Card>

    <Card><CardContent className="p-0">
      <Table>
        <TableHeader><TableRow>
          <TableHead>Thời điểm</TableHead><TableHead>Sản phẩm</TableHead><TableHead>Lô</TableHead><TableHead>Loại giao dịch</TableHead>
          <TableHead>Thay đổi</TableHead><TableHead>Số dư lô</TableHead><TableHead>Phiếu tham chiếu</TableHead><TableHead>Người thực hiện</TableHead>
        </TableRow></TableHeader>
        <TableBody>
          {isLoading ? <TableRow className="hover:bg-transparent"><TableCell colSpan={8} className="p-0"><TableRowsSkeleton columns={["text", "text", "text", "badge", "text", "text", "text", "text"]} /></TableCell></TableRow>
            : transactions.length === 0 ? (appliedKey !== EMPTY_FILTERS_KEY
              ? <TableEmptyRow colSpan={8} icon={ArrowLeftRight} title="Không có giao dịch khớp bộ lọc" description="Thử nới khoảng thời gian hoặc xóa bớt điều kiện lọc." />
              : <TableEmptyRow colSpan={8} icon={ArrowLeftRight} title="Chưa có giao dịch kho nào" />)
              : transactions.map((transaction) => <TableRow key={transaction.id}>
                <TableCell className="whitespace-nowrap">{formatVnDateTime(transaction.createdAt)}</TableCell>
                <TableCell className="min-w-40 font-medium">{transaction.productName ?? "Không rõ sản phẩm"}</TableCell>
                <TableCell className="font-mono text-xs">{transaction.lotCode ?? "—"}</TableCell>
                <TableCell><Badge variant="outline" className={STATUS_TONE_CLASS[STOCK_TRANSACTION_TYPE_TONE[transaction.transactionType]]}>{STOCK_TRANSACTION_TYPE_LABEL[transaction.transactionType]}</Badge></TableCell>
                <TableCell className={transaction.quantityChange > 0 ? `font-medium ${TREND_TONE_CLASS.up}` : transaction.quantityChange < 0 ? `font-medium ${TREND_TONE_CLASS.down}` : ""}>{formatQuantity(transaction.quantityChange)}</TableCell>
                <TableCell>{formatNumber(transaction.balanceAfter)}</TableCell>
                <TableCell><div>{STOCK_TRANSACTION_REF_LABEL[transaction.refType]}</div><div className="max-w-48 truncate font-mono text-xs text-muted-foreground" title={transaction.refCode ?? ""}>{transaction.refCode ?? "—"}</div></TableCell>
                <TableCell className="max-w-40 truncate" title={transaction.createdByName ?? ""}>{transaction.createdByName ?? (transaction.createdBy ? "Không rõ người thực hiện" : "Hệ thống")}</TableCell>
              </TableRow>)}
        </TableBody>
      </Table>
    </CardContent></Card>

    {transactionsPage && (
      <DataPagination page={page + 1} totalPages={transactionsPage.totalPages} onPageChange={(p) => setPage(p - 1)} />
    )}
  </div>;
}
