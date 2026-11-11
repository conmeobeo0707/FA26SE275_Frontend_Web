import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ConfirmationDialog } from "@/components/common/ConfirmationDialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ROUTES } from "@/config/routes";
import { inventoryService } from "@/services/inventoryService";
import { productApiService } from "@/services/productApiService";
import { productCategoryService } from "@/services/productCategoryService";
import { stockOutService } from "@/services/stockOutService";
import type { ApiProduct, ApiStockLot } from "@/types";

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Sheet,
  SheetContent,
  SheetDescription,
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
import { ROUTES } from "@/config/routes"
import { STATUS_TONE_CLASS } from "@/lib/statusStyles"

// ─── INTERFACES ───
type BatchStatus = "normal" | "expiring_soon" | "expired"
interface Batch {
  id: string
  batchNumber: string
  productName: string
  productImage: string
  category: string
  quantity: number
  unit: string
  manufacturingDate: string
  expiryDate: string
  daysUntilExpiry: number
  batchStatus: BatchStatus
  supplierName: string
  receiptCode: string
}

const PLACEHOLDER_IMG = "https://placehold.co/40x40/f5e6d3/8b4513?text=P"
const formatDate = (s: string) => new Date(s).toLocaleDateString("vi-VN")

// ─── MOCK DATA ───
const MOCK_BATCHES: Batch[] = [
  { id: "1", batchNumber: "LOT-BM-001", productName: "Bột mì số 8", productImage: PLACEHOLDER_IMG, category: "Bột", quantity: 50, unit: "kg", manufacturingDate: "2026-07-01", expiryDate: "2027-06-30", daysUntilExpiry: 265, batchStatus: "normal", supplierName: "Predma", receiptCode: "PN-001" },
  { id: "2", batchNumber: "LOT-BO-001", productName: "Bơ Anchor 1kg", productImage: PLACEHOLDER_IMG, category: "Bơ & Sữa", quantity: 5, unit: "hộp", manufacturingDate: "2026-04-01", expiryDate: "2026-10-20", daysUntilExpiry: 12, batchStatus: "expiring_soon", supplierName: "Anchor VN", receiptCode: "PN-002" },
  { id: "3", batchNumber: "LOT-DUO-001", productName: "Đường cát trắng", productImage: PLACEHOLDER_IMG, category: "Đường", quantity: 3, unit: "kg", manufacturingDate: "2025-10-01", expiryDate: "2026-09-30", daysUntilExpiry: -8, batchStatus: "expired", supplierName: "Đại lý Bơ", receiptCode: "PN-003" },
]
// TODO: useQuery(['batches', batchStatus], ...)

const STATUS_LABEL: Record<BatchStatus, string> = { normal: "Bình thường", expiring_soon: "Sắp hết hạn", expired: "Hết hạn" }
const STATUS_BADGE_CLASS: Record<BatchStatus, string> = {
  normal: STATUS_TONE_CLASS.success,
  expiring_soon: STATUS_TONE_CLASS.warning,
  expired: STATUS_TONE_CLASS.danger,
}

function remainingClass(status: BatchStatus) {
  if (status === "expired") return "text-destructive font-medium"
  if (status === "expiring_soon") return "text-warning font-medium"
  return "text-success font-medium"
}

type FilterTab = "all" | "expiring_soon" | "expired"

export default function BatchManagementPage() {
  const navigate = useNavigate();
  const [products, setProducts] = useState<ApiProduct[]>([]);
  const [categoryNames, setCategoryNames] = useState<Map<string, string>>(new Map());
  const [selectedProductId, setSelectedProductId] = useState("");
  const [lots, setLots] = useState<ApiStockLot[]>([]);
  const [expiringLots, setExpiringLots] = useState<ApiStockLot[]>([]);
  const [expiredLots, setExpiredLots] = useState<ApiStockLot[]>([]);
  const [selectedLot, setSelectedLot] = useState<ApiStockLot | null>(null);
  const [pendingDisposalLot, setPendingDisposalLot] = useState<ApiStockLot | null>(null);
  const [isDisposing, setIsDisposing] = useState(false);
  const [disposalError, setDisposalError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const productMap = useMemo(() => new Map(products.map((product) => [product.productId, product])), [products]);
  const selectedProduct = productMap.get(selectedProductId);

  useEffect(() => {
    Promise.all([
      productApiService.listAll({ sort: "name,asc" }),
      productCategoryService.list(),
      inventoryService.expiringLots(30),
      inventoryService.expiredLots(),
    ]).then(([productPage, categories, expiring, expired]) => {
      const inventoryProducts = productPage.filter((product) => !product.combo);
      setProducts(inventoryProducts);
      setCategoryNames(new Map(categories.map((category) => [category.productCategoryId, category.categoryName])));
      setExpiringLots(expiring);
      setExpiredLots(expired);
      const firstActiveProduct = inventoryProducts.find((product) => product.status === "ACTIVE");
      if (firstActiveProduct) setSelectedProductId(firstActiveProduct.productId);
    }).catch(() => setError("Không thể tải danh sách sản phẩm hoặc cảnh báo hạn sử dụng."))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedProductId) { setLots([]); return; }
    setLoading(true); setError(null);
    inventoryService.lots(selectedProductId).then(setLots).catch(() => setError("Không thể tải lô của sản phẩm."))
      .finally(() => setLoading(false));
  }, [selectedProductId]);

  function lotStatus(lot: ApiStockLot): LotViewStatus {
    if (lot.status === "CANCELED") return "CANCELED";
    if (lot.currentQuantity <= 0 || lot.status === "EMPTY") return "EMPTY";
    if (lot.status === "EXPIRED" || (lot.expiryDate && new Date(lot.expiryDate).getTime() < Date.now())) return "EXPIRED";
    return "STORAGE";
  }

      {expiredCount > 0 && (
        <button
          type="button"
          onClick={() => setTab("expired")}
          className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-left text-sm text-destructive"
        >
          <AlertTriangle className="size-4" />
          {expiredCount} lô hàng đã hết hạn
        </button>
      )}
      {expiringCount > 0 && (
        <button
          type="button"
          onClick={() => setTab("expiring_soon")}
          className="flex items-center gap-2 rounded-lg border border-warning/30 bg-warning/10 p-3 text-left text-sm text-warning"
        >
          <AlertTriangle className="size-4" />
          {expiringCount} lô hàng sắp hết hạn
        </button>
      )}

    setIsDisposing(true);
    setDisposalError(null);
    try {
      const stockOutNote = await stockOutService.disposeExpiredLot(lot.lotId);
      setPendingDisposalLot(null);
      setSuccessMessage(`Đã tạo và hoàn tất phiếu hủy ${stockOutNote.code} cho lô ${lot.lotCode}.`);
      try {
        const [updatedExpiredLots, updatedExpiringLots] = await Promise.all([
          inventoryService.expiredLots(),
          inventoryService.expiringLots(30),
        ]);
        setExpiredLots(updatedExpiredLots);
        setExpiringLots(updatedExpiringLots);
        if (selectedProductId === lot.productId) {
          setLots(await inventoryService.lots(lot.productId));
        }
      } catch {
        setError("Phiếu hủy đã hoàn tất, nhưng không thể tải lại danh sách lô. Hãy làm mới trang.");
      }
    } catch {
      setDisposalError("Không thể hủy lô. Lô có thể đang được dùng trong phiên kiểm kê hoặc đã thay đổi trạng thái.");
    } finally {
      setIsDisposing(false);
    }
  }

  const expiredCount = lots.filter((lot) => lotStatus(lot) === "EXPIRED").length;
  const expiringCount = lots.filter((lot) => lotStatus(lot) === "STORAGE" && lot.expiryDate && new Date(lot.expiryDate).getTime() <= Date.now() + 30 * 86400000).length;

  return <div className="flex flex-col gap-6">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-2xl font-semibold tracking-tight">Quản lý lô hàng</h1><p className="text-sm text-muted-foreground">Chọn sản phẩm để xem các lô tồn kho.</p></div><Button variant="outline" onClick={() => navigate(ROUTES.STAFF.damagedGoods)}>Tạo phiếu xuất hủy</Button></div>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    {successMessage && <p role="status" className="text-sm text-green-700">{successMessage}</p>}
    <Card><CardContent className="p-0"><div className="border-b p-4 font-medium">Lô hàng đã hết hạn</div><Table><TableHeader><TableRow><TableHead>Sản phẩm</TableHead><TableHead>Mã lô</TableHead><TableHead>Còn lại</TableHead><TableHead>Hạn sử dụng</TableHead><TableHead className="text-right">Thao tác</TableHead></TableRow></TableHeader><TableBody>{expiredLots.length === 0 ? <TableRow><TableCell colSpan={5} className="py-8 text-center text-muted-foreground">Không có lô hàng đã hết hạn còn tồn.</TableCell></TableRow> : expiredLots.map((lot) => <TableRow key={lot.lotId}><TableCell>{productMap.get(lot.productId)?.name ?? lot.productId}</TableCell><TableCell>{lot.lotCode}</TableCell><TableCell>{lot.currentQuantity}</TableCell><TableCell>{dateLabel(lot.expiryDate)}</TableCell><TableCell className="text-right"><Button size="sm" variant="destructive" onClick={() => { setDisposalError(null); setPendingDisposalLot(lot); }}>Hủy toàn bộ lô</Button></TableCell></TableRow>)}</TableBody></Table></CardContent></Card>
    {expiringLots.length > 0 && <Card><CardContent className="p-0"><div className="border-b p-4 font-medium">Lô hàng sắp hết hạn trong 30 ngày</div><Table><TableHeader><TableRow><TableHead>Sản phẩm</TableHead><TableHead>Mã lô</TableHead><TableHead>Còn lại</TableHead><TableHead>Hạn sử dụng</TableHead></TableRow></TableHeader><TableBody>{expiringLots.map((lot) => <TableRow key={lot.lotId}><TableCell>{productMap.get(lot.productId)?.name ?? lot.productId}</TableCell><TableCell>{lot.lotCode}</TableCell><TableCell>{lot.currentQuantity}</TableCell><TableCell>{dateLabel(lot.expiryDate)}</TableCell></TableRow>)}</TableBody></Table></CardContent></Card>}
    <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]"><Select value={selectedProductId} onValueChange={setSelectedProductId}><SelectTrigger><SelectValue placeholder="Chọn sản phẩm" /></SelectTrigger><SelectContent>{products.filter((product) => product.status === "ACTIVE").map((product) => <SelectItem key={product.productId} value={product.productId}>{product.name} · {product.sku}</SelectItem>)}</SelectContent></Select><div className="flex items-center gap-3 text-sm"><span className="text-red-600">{expiredLots.length} lô hết hạn</span><span className="text-amber-600">{expiringCount} sắp hết hạn</span></div></div>
    {selectedProduct && <p className="text-sm text-muted-foreground">Danh mục: {categoryNames.get(selectedProduct.categoryId ?? "") ?? "Chưa phân loại"} · Đơn vị cơ sở: {selectedProduct.units.find((unit) => unit.base)?.unitName ?? "—"}</p>}
    <Card><CardContent className="p-0"><Table><TableHeader><TableRow><TableHead>Mã lô</TableHead><TableHead>Số lượng ban đầu</TableHead><TableHead>Còn lại</TableHead><TableHead>Giá vốn/đv</TableHead><TableHead>Hạn sử dụng</TableHead><TableHead>Trạng thái</TableHead><TableHead className="text-right">Chi tiết</TableHead></TableRow></TableHeader><TableBody>
      {loading ? <TableRow><TableCell colSpan={7} className="py-12 text-center text-muted-foreground">Đang tải lô hàng…</TableCell></TableRow> : lots.length === 0 ? <TableRow><TableCell colSpan={7} className="py-12 text-center text-muted-foreground">Sản phẩm chưa có lô tồn kho</TableCell></TableRow> : lots.map((lot) => { const status = lotStatus(lot); return <TableRow key={lot.lotId}><TableCell className="font-medium">{lot.lotCode}</TableCell><TableCell>{lot.initialQuantity}</TableCell><TableCell>{lot.currentQuantity}</TableCell><TableCell>{lot.unitCost.toLocaleString("vi-VN")} ₫</TableCell><TableCell>{dateLabel(lot.expiryDate)}</TableCell><TableCell><Badge className={STATUS_CLASS[status]}>{STATUS_LABEL[status]}</Badge></TableCell><TableCell className="text-right"><Button variant="ghost" size="sm" onClick={() => setSelectedLot(lot)}>Xem</Button></TableCell></TableRow>; })}
    </TableBody></Table></CardContent></Card>
    <Sheet open={!!selectedLot} onOpenChange={(open) => !open && setSelectedLot(null)}><SheetContent>{selectedLot && <><SheetHeader><SheetTitle>{selectedLot.lotCode}</SheetTitle><SheetDescription>{selectedProduct?.name ?? selectedLot.productId}</SheetDescription></SheetHeader><div className="grid gap-2 px-4 text-sm"><p>Mã lô: {selectedLot.lotId}</p><p>Phiếu nhập: {selectedLot.stockInNoteId}</p><p>Số lượng ban đầu: {selectedLot.initialQuantity}</p><p>Số lượng còn lại: {selectedLot.currentQuantity}</p><p>Giá vốn đơn vị: {selectedLot.unitCost.toLocaleString("vi-VN")} ₫</p><p>Hạn sử dụng: {dateLabel(selectedLot.expiryDate)}</p><p>Ngày tạo lô: {dateLabel(selectedLot.createdAt)}</p></div></>}</SheetContent></Sheet>
    <ConfirmationDialog
      open={!!pendingDisposalLot}
      title="Hủy toàn bộ lô hàng đã hết hạn?"
      description={pendingDisposalLot ? `Thao tác sẽ tạo phiếu xuất hủy với lý do EXPIRED và xuất toàn bộ ${pendingDisposalLot.currentQuantity} đơn vị còn lại của lô ${pendingDisposalLot.lotCode}.` : ""}
      confirmLabel="Tạo phiếu và hủy lô"
      destructive
      isLoading={isDisposing}
      error={disposalError}
      onOpenChange={(open) => { if (!open) setPendingDisposalLot(null); }}
      onConfirm={() => void disposeExpiredLot()}
    />
  </div>;
}
