import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { inventoryService } from "@/services/inventoryService";
import { productApiService } from "@/services/productApiService";
import { stockTransactionService, type ListStockTransactionsParams } from "@/services/stockTransactionService";
import type { ApiProduct, ApiStockLot, ApiStockTransaction, ApiStockTransactionRefType, ApiStockTransactionType, SpringPage } from "@/types";

const PAGE_SIZE = 20;
const TYPE_LABEL: Record<ApiStockTransactionType, string> = {
  STOCK_IN: "Nhập kho",
  SALE: "Bán hàng",
  DISPOSAL: "Xuất hủy",
  STOCKTAKE_INCREASE: "Kiểm kê tăng",
  STOCKTAKE_DECREASE: "Kiểm kê giảm",
  SALE_REVERSAL: "Hoàn kho đơn hủy",
};
const REF_LABEL: Record<ApiStockTransactionRefType, string> = {
  STOCK_IN_NOTE: "Phiếu nhập",
  STOCK_OUT_NOTE: "Phiếu xuất",
  STOCKTAKE_NOTE: "Phiếu kiểm kê",
};
const TYPE_BADGE_CLASS: Record<ApiStockTransactionType, string> = {
  STOCK_IN: "border-green-500/30 bg-green-500/10 text-green-700",
  SALE: "border-blue-500/30 bg-blue-500/10 text-blue-700",
  DISPOSAL: "border-red-500/30 bg-red-500/10 text-red-700",
  STOCKTAKE_INCREASE: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700",
  STOCKTAKE_DECREASE: "border-orange-500/30 bg-orange-500/10 text-orange-700",
  SALE_REVERSAL: "border-violet-500/30 bg-violet-500/10 text-violet-700",
};
const TRANSACTION_TYPES = Object.keys(TYPE_LABEL) as ApiStockTransactionType[];
const REFERENCE_TYPES = Object.keys(REF_LABEL) as ApiStockTransactionRefType[];
const EMPTY_TRANSACTIONS: ApiStockTransaction[] = [];
const formatQuantity = (value: number) => `${value > 0 ? "+" : ""}${value.toLocaleString("vi-VN", { maximumFractionDigits: 2 })}`;
const formatDateTime = (value: string) => new Date(value).toLocaleString("vi-VN");

interface FilterState {
  productId: string;
  stockLotId: string;
  transactionType: string;
  refType: string;
  refId: string;
  from: string;
  to: string;
}

const EMPTY_FILTERS: FilterState = {
  productId: "ALL",
  stockLotId: "ALL",
  transactionType: "ALL",
  refType: "ALL",
  refId: "",
  from: "",
  to: "",
};

export default function StockTransactionHistoryPage() {
  const [products, setProducts] = useState<ApiProduct[]>([]);
  const [lots, setLots] = useState<ApiStockLot[]>([]);
  const [filters, setFilters] = useState<FilterState>(EMPTY_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState<FilterState>(EMPTY_FILTERS);
  const [transactionsPage, setTransactionsPage] = useState<SpringPage<ApiStockTransaction> | null>(null);
  const [lotCodes, setLotCodes] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingProducts, setIsLoadingProducts] = useState(true);
  const [isLoadingLots, setIsLoadingLots] = useState(false);
  const [page, setPage] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const productNames = useMemo(() => new Map(products.map((product) => [product.productId, product.name])), [products]);
  const transactions = transactionsPage?.content ?? EMPTY_TRANSACTIONS;

  useEffect(() => {
    let isMounted = true;
    productApiService.listAll({ sort: "name,asc" })
      .then((result) => { if (isMounted) setProducts(result); })
      .catch(() => { if (isMounted) setError("Không thể tải danh sách sản phẩm cho bộ lọc."); })
      .finally(() => { if (isMounted) setIsLoadingProducts(false); });
    return () => { isMounted = false; };
  }, []);

  useEffect(() => {
    let isMounted = true;
    if (filters.productId === "ALL") {
      setLots([]);
      setFilters((current) => current.stockLotId === "ALL" ? current : { ...current, stockLotId: "ALL" });
      return;
    }
    setIsLoadingLots(true);
    inventoryService.lots(filters.productId)
      .then((result) => { if (isMounted) setLots(result); })
      .catch(() => { if (isMounted) setError("Không thể tải danh sách lô của sản phẩm đã chọn."); })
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
      refId: appliedFilters.refId.trim() || undefined,
      from: appliedFilters.from || undefined,
      to: appliedFilters.to || undefined,
      page,
      size: PAGE_SIZE,
      sort: "createdAt,desc",
    };
    stockTransactionService.list(params)
      .then((result) => { if (isMounted) setTransactionsPage(result); })
      .catch(() => { if (isMounted) setError("Không thể tải lịch sử giao dịch kho."); })
      .finally(() => { if (isMounted) setIsLoading(false); });
    return () => { isMounted = false; };
  }, [appliedFilters, page]);

  useEffect(() => {
    let isMounted = true;
    const productIds = [...new Set(transactions.map((transaction) => transaction.productId))];
    if (productIds.length === 0) {
      setLotCodes({});
      return;
    }
    Promise.all(productIds.map((productId) => inventoryService.lots(productId).catch(() => [])))
      .then((lotsByProduct) => {
        if (!isMounted) return;
        const nextLotCodes: Record<string, string> = {};
        lotsByProduct.flat().forEach((lot) => { nextLotCodes[lot.lotId] = lot.lotCode; });
        setLotCodes(nextLotCodes);
      });
    return () => { isMounted = false; };
  }, [transactions]);

  function updateFilter<K extends keyof FilterState>(key: K, value: FilterState[K]) {
    setFilters((current) => ({ ...current, [key]: value }));
  }

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (filters.from && filters.to && new Date(filters.from) > new Date(filters.to)) {
      setError("Thời điểm bắt đầu không được sau thời điểm kết thúc.");
      return;
    }
    setError(null);
    setPage(0);
    setAppliedFilters({ ...filters, refId: filters.refId.trim() });
  }

  function clearFilters() {
    setFilters(EMPTY_FILTERS);
    setAppliedFilters(EMPTY_FILTERS);
    setPage(0);
    setError(null);
  }

  return <div className="flex flex-col gap-6">
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">Lịch sử giao dịch kho</h1>
      <p className="text-sm text-muted-foreground">Tra cứu các lần nhập, xuất và điều chỉnh tồn theo từng lô.</p>
    </div>

    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

    <Card><CardContent className="p-4">
      <form className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" onSubmit={applyFilters}>
        <div className="grid gap-2"><Label>Sản phẩm</Label>
          <Select value={filters.productId} onValueChange={(value) => { updateFilter("productId", value); updateFilter("stockLotId", "ALL"); }} disabled={isLoadingProducts}>
            <SelectTrigger><SelectValue placeholder={isLoadingProducts ? "Đang tải sản phẩm…" : "Tất cả sản phẩm"} /></SelectTrigger>
            <SelectContent><SelectItem value="ALL">Tất cả sản phẩm</SelectItem>{products.map((product) => <SelectItem key={product.productId} value={product.productId}>{product.name} · {product.sku}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="grid gap-2"><Label>Lô hàng</Label>
          <Select value={filters.stockLotId} onValueChange={(value) => updateFilter("stockLotId", value)} disabled={filters.productId === "ALL" || isLoadingLots}>
            <SelectTrigger><SelectValue placeholder={filters.productId === "ALL" ? "Chọn sản phẩm trước" : isLoadingLots ? "Đang tải lô…" : "Tất cả lô"} /></SelectTrigger>
            <SelectContent><SelectItem value="ALL">Tất cả lô</SelectItem>{lots.map((lot) => <SelectItem key={lot.lotId} value={lot.lotId}>{lot.lotCode}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="grid gap-2"><Label>Loại giao dịch</Label>
          <Select value={filters.transactionType} onValueChange={(value) => updateFilter("transactionType", value)}>
            <SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="ALL">Tất cả loại</SelectItem>{TRANSACTION_TYPES.map((type) => <SelectItem key={type} value={type}>{TYPE_LABEL[type]}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="grid gap-2"><Label>Loại phiếu tham chiếu</Label>
          <Select value={filters.refType} onValueChange={(value) => updateFilter("refType", value)}>
            <SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="ALL">Tất cả loại phiếu</SelectItem>{REFERENCE_TYPES.map((type) => <SelectItem key={type} value={type}>{REF_LABEL[type]}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="grid gap-2"><Label>Từ thời điểm</Label><Input type="datetime-local" value={filters.from} onChange={(event) => updateFilter("from", event.target.value)} /></div>
        <div className="grid gap-2"><Label>Đến thời điểm</Label><Input type="datetime-local" value={filters.to} onChange={(event) => updateFilter("to", event.target.value)} /></div>
        <div className="grid gap-2 sm:col-span-2"><Label>Mã phiếu tham chiếu (UUID)</Label><Input value={filters.refId} onChange={(event) => updateFilter("refId", event.target.value)} placeholder="Nhập UUID phiếu nhập/xuất/kiểm kê" /></div>
        <div className="flex flex-wrap items-end justify-end gap-2 sm:col-span-2 xl:col-span-4">
          <Button type="button" variant="outline" onClick={clearFilters}>Xóa bộ lọc</Button>
          <Button type="submit">Tìm giao dịch</Button>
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
          {isLoading ? <TableRow><TableCell colSpan={8} className="py-12 text-center text-muted-foreground">Đang tải lịch sử giao dịch…</TableCell></TableRow>
            : transactions.length === 0 ? <TableRow><TableCell colSpan={8} className="py-12 text-center text-muted-foreground">Không tìm thấy giao dịch phù hợp.</TableCell></TableRow>
              : transactions.map((transaction) => <TableRow key={transaction.id}>
                <TableCell className="whitespace-nowrap">{formatDateTime(transaction.createdAt)}</TableCell>
                <TableCell className="min-w-40 font-medium">{productNames.get(transaction.productId) ?? transaction.productId}</TableCell>
                <TableCell className="font-mono text-xs">{lotCodes[transaction.stockLotId] ?? transaction.stockLotId}</TableCell>
                <TableCell><Badge variant="outline" className={TYPE_BADGE_CLASS[transaction.transactionType]}>{TYPE_LABEL[transaction.transactionType]}</Badge></TableCell>
                <TableCell className={transaction.quantityChange > 0 ? "font-medium text-green-700" : transaction.quantityChange < 0 ? "font-medium text-red-700" : ""}>{formatQuantity(transaction.quantityChange)}</TableCell>
                <TableCell>{transaction.balanceAfter.toLocaleString("vi-VN", { maximumFractionDigits: 2 })}</TableCell>
                <TableCell><div>{REF_LABEL[transaction.refType]}</div><div className="max-w-48 truncate font-mono text-xs text-muted-foreground" title={transaction.refId}>{transaction.refId}</div></TableCell>
                <TableCell className="max-w-40 truncate font-mono text-xs" title={transaction.createdBy ?? ""}>{transaction.createdBy ?? "Hệ thống"}</TableCell>
              </TableRow>)}
        </TableBody>
      </Table>
    </CardContent></Card>

    {transactionsPage && transactionsPage.totalPages > 1 && <div className="flex flex-wrap items-center justify-end gap-3">
      <span className="text-sm text-muted-foreground">Trang {page + 1}/{transactionsPage.totalPages} · {transactionsPage.totalElements} giao dịch</span>
      <Button size="sm" variant="outline" disabled={page === 0 || isLoading} onClick={() => setPage((current) => current - 1)}>Trước</Button>
      <Button size="sm" variant="outline" disabled={page + 1 >= transactionsPage.totalPages || isLoading} onClick={() => setPage((current) => current + 1)}>Sau</Button>
    </div>}
  </div>;
}
