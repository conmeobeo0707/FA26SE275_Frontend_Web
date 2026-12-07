import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/useAuth";
import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { DataPagination } from "@/components/common/DataPagination";
import { PageHeader } from "@/components/common/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ConfirmationDialog } from "@/components/common/ConfirmationDialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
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
import { ROUTES } from "@/config/routes";
import { inventoryService } from "@/services/inventoryService";
import { productApiService } from "@/services/productApiService";
import { productCategoryService } from "@/services/productCategoryService";
import { getApiErrorMessage, getApiErrorStatus } from "@/lib/apiError";
import { stockOutService } from "@/services/stockOutService";
import { formatDate, formatVND } from "@/lib/format";
import { STATUS_TONE_CLASS, TREND_TONE_CLASS } from "@/lib/statusStyles";
import type { ApiProduct, ApiStockLot } from "@/types";
import { LIST_PAGE_SIZE } from "@/lib/pagination";

const PENDING_DISPOSALS_QUERY_KEY = ["pending-expired-lot-disposals"] as const;

type LotViewStatus = "STORAGE" | "EXPIRED" | "EMPTY" | "CANCELED";
const STATUS_LABEL: Record<LotViewStatus, string> = {
  STORAGE: "Đang lưu kho",
  EXPIRED: "Đã hết hạn",
  EMPTY: "Đã hết hàng",
  CANCELED: "Đã hủy",
};
const STATUS_CLASS: Record<LotViewStatus, string> = {
  STORAGE: STATUS_TONE_CLASS.success,
  EXPIRED: STATUS_TONE_CLASS.danger,
  EMPTY: STATUS_TONE_CLASS.neutral,
  CANCELED: STATUS_TONE_CLASS.neutral,
};
const dateLabel = (value: string | null) =>
  value ? formatDate(value) : "Không có hạn";

export default function BatchManagementPage() {
  const { user } = useAuth();
  const canDispose = user?.role === "STAFF";
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [products, setProducts] = useState<ApiProduct[]>([]);
  const [categoryNames, setCategoryNames] = useState<Map<string, string>>(
    new Map(),
  );
  const [selectedProductId, setSelectedProductId] = useState("");
  const [lotPage, setLotPage] = useState(0);
  const [lotPages, setLotPages] = useState(0);
  const [lotKeyword, setLotKeyword] = useState("");
  const [expiryFilter, setExpiryFilter] = useState("ALL");
  const [lots, setLots] = useState<ApiStockLot[]>([]);
  const [lotRefresh, setLotRefresh] = useState(0);
  const [expiringLots, setExpiringLots] = useState<ApiStockLot[]>([]);
  const [expiredLots, setExpiredLots] = useState<ApiStockLot[]>([]);
  const [selectedLot, setSelectedLot] = useState<ApiStockLot | null>(null);
  const [pendingDisposalLot, setPendingDisposalLot] =
    useState<ApiStockLot | null>(null);
  const [isDisposing, setIsDisposing] = useState(false);
  const [disposalError, setDisposalError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  // First load of expired/expiring lots (separate from `loading`, which also flips on every lot filter change).
  const [warningsReady, setWarningsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const productMap = useMemo(
    () => new Map(products.map((product) => [product.productId, product])),
    [products],
  );
  const selectedProduct = productMap.get(selectedProductId);
  const pendingDisposals = useQuery({
    queryKey: PENDING_DISPOSALS_QUERY_KEY,
    queryFn: stockOutService.pendingExpiredLotDisposals,
    enabled: expiredLots.length > 0,
    refetchInterval: 15_000,
  });
  const pendingCodesByLot = new Map(
    pendingDisposals.data?.map(({ lotId, code }) => [lotId, code]),
  );

  useEffect(() => {
    Promise.allSettled([
      productApiService.listAll({ sort: "name,asc" }),
      productCategoryService.list(),
      inventoryService.expiringLots(30),
      inventoryService.expiredLots(),
    ])
      .then(
        ([productsResult, categoriesResult, expiringResult, expiredResult]) => {
          const failedLabels: string[] = [];

          if (productsResult.status === "fulfilled") {
            const inventoryProducts = productsResult.value.filter(
              (product) => !product.combo,
            );
            setProducts(inventoryProducts);
            const firstStockedProduct = inventoryProducts.find(
              (product) => product.stockQuantity > 0,
            );
            if (firstStockedProduct)
              setSelectedProductId(firstStockedProduct.productId);
          } else {
            console.error("Failed to load products", productsResult.reason);
            failedLabels.push("danh sách sản phẩm");
          }

          if (categoriesResult.status === "fulfilled") {
            setCategoryNames(
              new Map(
                categoriesResult.value.map((category) => [
                  category.productCategoryId,
                  category.categoryName,
                ]),
              ),
            );
          } else {
            console.error(
              "Failed to load product categories",
              categoriesResult.reason,
            );
            failedLabels.push("danh mục sản phẩm");
          }

          if (expiringResult.status === "fulfilled") {
            setExpiringLots(expiringResult.value);
          } else {
            console.error(
              "Failed to load expiring lots",
              expiringResult.reason,
            );
            failedLabels.push("cảnh báo sắp hết hạn");
          }

          if (expiredResult.status === "fulfilled") {
            setExpiredLots(expiredResult.value);
          } else {
            console.error("Failed to load expired lots", expiredResult.reason);
            failedLabels.push("cảnh báo đã hết hạn");
          }

          if (failedLabels.length > 0)
            setError(`Không thể tải: ${failedLabels.join(", ")}.`);
        },
      )
      .finally(() => {
        setLoading(false);
        setWarningsReady(true);
      });
  }, []);

  useEffect(() => {
    let active = true;
    setLots([]);
    setLoading(true);
    setError(null);
    inventoryService
      .searchLots({ productId: selectedProductId || undefined, keyword: lotKeyword, expiry: expiryFilter, page: lotPage, size: LIST_PAGE_SIZE })
      .then((result) => { if (active) { setLots(result.content); setLotPages(result.totalPages); } })
      .catch((err) => {
        if (!active) return;
        console.error(
          "Failed to load lots for product",
          selectedProductId,
          err,
        );
        setError("Không thể tải lô của sản phẩm.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [selectedProductId, lotRefresh, lotPage, lotKeyword, expiryFilter]);

  function lotStatus(lot: ApiStockLot): LotViewStatus {
    if (lot.status === "CANCELED") return "CANCELED";
    if (lot.currentQuantity <= 0 || lot.status === "EMPTY") return "EMPTY";
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (
      lot.status === "EXPIRED" ||
      (lot.expiryDate && new Date(lot.expiryDate + "T00:00:00") < today)
    )
      return "EXPIRED";
    return "STORAGE";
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
      setPendingDisposalLot(null);
      setSuccessMessage(
        `Đã gửi quản lý duyệt phiếu hủy ${stockOutNote.code} cho lô ${lot.lotCode}.`,
      );
      try {
        const [updatedExpiredLots, updatedExpiringLots] = await Promise.all([
          inventoryService.expiredLots(),
          inventoryService.expiringLots(30),
        ]);
        setExpiredLots(updatedExpiredLots);
        setExpiringLots(updatedExpiringLots);
        setLotRefresh((version) => version + 1);
      } catch {
        setError(
          "Đã gửi phiếu hủy nhưng không thể tải lại danh sách lô. Hãy làm mới trang.",
        );
      }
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

  const expiringCount = lots.filter(
    (lot) =>
      lotStatus(lot) === "STORAGE" &&
      lot.expiryDate &&
      new Date(lot.expiryDate).getTime() <= Date.now() + 30 * 86400000,
  ).length;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Quản lý lô hàng"
        description="Chọn sản phẩm để xem các lô tồn kho."
        actions={
          <Button
            variant="outline"
            onClick={() => navigate(canDispose ? ROUTES.STAFF.damagedGoods : ROUTES.MANAGER.damagedGoods)}
          >
            {canDispose ? "Tạo phiếu xuất hủy" : "Xem phiếu xuất hủy"}
          </Button>
        }
      />
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {successMessage && (
        <p role="status" className="text-sm text-success">
          {successMessage}
        </p>
      )}
      {expiredLots.length > 0 && (
        <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          <AlertTriangle className="size-4" />
          {expiredLots.length} lô hàng đã hết hạn
        </div>
      )}
      {expiringLots.length > 0 && (
        <div className="flex items-center gap-2 rounded-lg border border-warning/30 bg-warning/10 p-3 text-sm text-warning">
          <AlertTriangle className="size-4" />
          {expiringLots.length} lô hàng sắp hết hạn trong 30 ngày
        </div>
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
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {!warningsReady ? (
                <TableRow>
                  <TableCell colSpan={5} className="p-0">
                    <TableRowsSkeleton columns={["text", "text", "text", "text", "actions"]} />
                  </TableCell>
                </TableRow>
              ) : expiredLots.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={5}
                    className="py-8 text-center text-muted-foreground"
                  >
                    Không có lô hàng đã hết hạn còn tồn.
                  </TableCell>
                </TableRow>
              ) : (
                expiredLots.map((lot) => (
                  <TableRow key={lot.lotId}>
                    <TableCell>
                      {productMap.get(lot.productId)?.name ?? "Không rõ sản phẩm"}
                    </TableCell>
                    <TableCell>{lot.lotCode}</TableCell>
                    <TableCell className="text-right">{lot.currentQuantity}</TableCell>
                    <TableCell>{dateLabel(lot.expiryDate)}</TableCell>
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
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      {expiringLots.length > 0 && (
        <Card>
          <CardContent className="p-0">
            <div className="border-b p-4 font-medium">
              Lô hàng sắp hết hạn trong 30 ngày
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Sản phẩm</TableHead>
                  <TableHead>Mã lô</TableHead>
                  <TableHead className="text-right">Còn lại</TableHead>
                  <TableHead>Hạn sử dụng</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {expiringLots.map((lot) => (
                  <TableRow key={lot.lotId}>
                    <TableCell>
                      {productMap.get(lot.productId)?.name ?? "Không rõ sản phẩm"}
                    </TableCell>
                    <TableCell>{lot.lotCode}</TableCell>
                    <TableCell className="text-right">{lot.currentQuantity}</TableCell>
                    <TableCell>{dateLabel(lot.expiryDate)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
        <Select value={selectedProductId || "ALL"} onValueChange={(value) => { setSelectedProductId(value === "ALL" ? "" : value); setLotPage(0); }}>
          <SelectTrigger aria-label="Lọc theo sản phẩm" className="w-full">
            <SelectValue placeholder="Chọn sản phẩm" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Tất cả sản phẩm</SelectItem>
            {products
              .filter((product) => product.stockQuantity > 0)
              .map((product) => (
                <SelectItem key={product.productId} value={product.productId}>
                  {product.name} · {product.sku}
                </SelectItem>
              ))}
          </SelectContent>
        </Select>
        <div className="flex items-center gap-3 text-sm">
          <span className={TREND_TONE_CLASS.down}>
            {expiredLots.length} lô hết hạn
          </span>
          <span className="text-warning">{expiringCount} sắp hết hạn</span>
        </div>
      </div>
      <div className="flex flex-wrap gap-3">
        <Input aria-label="Tìm mã lô" placeholder="Tìm theo mã lô..." maxLength={100} className="sm:max-w-sm"
          value={lotKeyword} onChange={(event) => { setLotKeyword(event.target.value); setLotPage(0); }} />
        <Select value={expiryFilter} onValueChange={(value) => { setExpiryFilter(value); setLotPage(0); }}>
          <SelectTrigger aria-label="Lọc theo hạn sử dụng" className="sm:w-52"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Tất cả hạn sử dụng</SelectItem>
            <SelectItem value="EXPIRED">Đã hết hạn</SelectItem>
            <SelectItem value="EXPIRING">Hết hạn trong 30 ngày</SelectItem>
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
          {(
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
                {loading ? (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={8} className="p-0">
                      <TableRowsSkeleton columns={["text", "text", "text", "text", "text", "badge", "actions"]} />
                    </TableCell>
                  </TableRow>
                ) : lots.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={8}
                      className="py-12 text-center text-muted-foreground"
                    >
                      Không có lô phù hợp
                    </TableCell>
                  </TableRow>
                ) : (
                  lots.map((lot) => {
                    const status = lotStatus(lot);
                    return (
                      <TableRow key={lot.lotId}>
                        <TableCell>{productMap.get(lot.productId)?.name ?? "—"}</TableCell>
                        <TableCell className="font-medium">
                          {lot.lotCode}
                        </TableCell>
                        <TableCell className="text-right">{lot.initialQuantity}</TableCell>
                        <TableCell className="text-right">{lot.currentQuantity}</TableCell>
                        <TableCell className="text-right">
                          {formatVND(lot.unitCost)}
                        </TableCell>
                        <TableCell>{dateLabel(lot.expiryDate)}</TableCell>
                        <TableCell>
                          <Badge className={STATUS_CLASS[status]}>
                            {STATUS_LABEL[status]}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setSelectedLot(lot)}
                          >
                            Xem
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
      <DataPagination page={lotPage + 1} totalPages={lotPages} onPageChange={(p) => setLotPage(p - 1)} />
      <Sheet
        open={!!selectedLot}
        onOpenChange={(open) => !open && setSelectedLot(null)}
      >
        <SheetContent>
      {selectedLot && (
            <>
              <SheetHeader>
                <SheetTitle>{selectedLot.lotCode}</SheetTitle>
                <SheetDescription>
                  {selectedProduct?.name ?? "Không rõ sản phẩm"}
                </SheetDescription>
              </SheetHeader>
              <div className="grid gap-2 px-4 text-sm">
                <p>Mã lô: {selectedLot.lotCode}</p>
                <p>Phiếu nhập: {selectedLot.stockInNoteId}</p>
                <p>Số lượng ban đầu: {selectedLot.initialQuantity}</p>
                <p>Số lượng còn lại: {selectedLot.currentQuantity}</p>
                <p>
                  Giá vốn đơn vị: {formatVND(selectedLot.unitCost)}
                </p>
                <p>Hạn sử dụng: {dateLabel(selectedLot.expiryDate)}</p>
                <p>Ngày tạo lô: {dateLabel(selectedLot.createdAt)}</p>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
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
