import { useEffect, useState } from "react"
import { AlertTriangle, ClipboardList, Search, X } from "lucide-react"
import { useNavigate } from "react-router-dom"

import { PageHeader } from "@/components/common/PageHeader"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { DataPagination } from "@/components/common/DataPagination"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { TableRowsSkeleton } from "@/components/ui/skeleton-patterns"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ROUTES } from "@/config/routes"
import { useInventoryProducts, type InventoryProductRow } from "@/hooks/useInventoryProducts"
import { useUrlPage, useUrlState } from "@/hooks/useUrlState"
import { inventoryService } from "@/services/inventoryService"
import { productApiService } from "@/services/productApiService"
import { formatDate, formatDateTime } from "@/lib/format"
import { STATUS_TONE_CLASS } from "@/lib/statusStyles"
import { PRODUCT_STATUSES, PRODUCT_STATUS_LABEL, PRODUCT_STATUS_TONE } from "@/lib/productStatus"
import { ApiProductStatus, type ApiStockLot } from "@/types"
import { useResetPage } from "@/hooks/useResetPage"

type StockStatus = "normal" | "low" | "out"
const STOCK_FILTER_VALUES: ("all" | StockStatus)[] = ["all", "normal", "low", "out"]
const PRODUCT_STATUS_FILTER_VALUES: (ApiProductStatus | "all")[] = ["all", ...Object.values(ApiProductStatus)]

const STOCK_BADGE_CLASS: Record<StockStatus, string> = {
  normal: STATUS_TONE_CLASS.success,
  low: STATUS_TONE_CLASS.warning,
  out: STATUS_TONE_CLASS.danger,
}
const STOCK_LABEL: Record<StockStatus, string> = {
  normal: "Bình thường",
  low: "Sắp hết",
  out: "Hết hàng",
}

function stockTextClass(item: InventoryProductRow) {
  if (item.currentStock === 0) return "text-destructive font-medium"
  if (item.currentStock <= item.minStock) return "text-warning font-medium"
  return "text-success font-medium"
}

type CategoryFilter = string | "all"
type StatusFilter = StockStatus | "all"

const INVENTORY_PAGE_SIZE = 12

interface InventoryViewProps {
  /** Manager sees warehouse alerts. Staff sees the product catalog and assigned stocktakes. */
  canManage: boolean
}


export function InventoryView({ canManage }: InventoryViewProps) {
  const navigate = useNavigate()
  // Filters and page live in the URL (survive reload/Back, shareable); the search box keeps
  // its own fast-changing text and only the debounced keyword goes to the URL.
  const [categoryFilter, setCategoryFilter] = useUrlState<CategoryFilter>("category", "all")
  const [statusFilter, setStatusFilter] = useUrlState<StatusFilter>("stock", "all", STOCK_FILTER_VALUES)
  const [productStatus, setProductStatus] = useUrlState<ApiProductStatus | "all">("productStatus", "all", PRODUCT_STATUS_FILTER_VALUES)
  const [keyword, setKeyword] = useUrlState("q", "")
  const [search, setSearch] = useState(keyword)
  // `?product=<id>` (from a low-stock notification): narrows the list to that one product.
  const [productId, setProductId] = useUrlState("product", "")
  const [page, setPage] = useUrlPage()
  // BE-FALLBACK(#5): the BE can't filter by stock level, so the manager view loads every product
  // and filters/pages it here.
  const { items, categories, isLoading, error, totalPages, totalElements, reload } = useInventoryProducts(canManage ? undefined : {
    page,
    size: INVENTORY_PAGE_SIZE,
    sort: "name,asc",
    keyword: keyword || undefined,
    categoryId: categoryFilter === "all" ? undefined : categoryFilter,
    status: productStatus === "all" ? undefined : productStatus,
  }, productId || undefined)
  const [isSendingAlert, setIsSendingAlert] = useState(false)
  const [alertMessage, setAlertMessage] = useState<string | null>(null)
  const [expiringLots, setExpiringLots] = useState<ApiStockLot[]>([])
  const [expiringError, setExpiringError] = useState<string | null>(null)
  const [expiredLots, setExpiredLots] = useState<ApiStockLot[] | null>(null)
  const [expiredError, setExpiredError] = useState<string | null>(null)

  useEffect(() => {
    if (!canManage) return
    inventoryService.expiringLots(30).then(setExpiringLots).catch(() => setExpiringError("Không thể tải cảnh báo hạn sử dụng."))
    inventoryService.expiredLots().then(setExpiredLots).catch(() => setExpiredError("Không thể tải danh sách lô đã hết hạn."))
  }, [canManage])

  const canSendLowStockAlert = items.some((item) => item.canSendLowStockAlert)
  const outCount = items.filter((item) => item.stockStatus === "out").length
  const lowCount = items.filter((item) => item.stockStatus === "low").length
  const normalCount = items.filter((item) => item.stockStatus === "normal").length

  useEffect(() => {
    if (canManage || search.trim() === keyword) return
    const timer = window.setTimeout(() => {
      setKeyword(search.trim())
      setPage(0)
    }, 250)
    return () => window.clearTimeout(timer)
  }, [search, keyword, canManage, setKeyword, setPage])

  const term = search.trim().toLowerCase()
  const filteredItems = canManage ? items.filter((item) => {
    const matchesTerm = !term || item.productName.toLowerCase().includes(term) || item.sku.toLowerCase().includes(term)
    const matchesCategory = categoryFilter === "all" || item.categoryId === categoryFilter
    const matchesStatus = statusFilter === "all" || item.stockStatus === statusFilter
    const matchesProduct = !productId || item.id === productId
    return matchesTerm && matchesCategory && matchesStatus && matchesProduct
  }) : items

  useResetPage(canManage ? [term, categoryFilter, statusFilter, productId].join("|") : "", setPage)
  const clientTotalPages = Math.ceil(filteredItems.length / INVENTORY_PAGE_SIZE)
  const shownPage = canManage ? Math.max(0, Math.min(page, clientTotalPages - 1)) : page
  const pageItems = canManage
    ? filteredItems.slice(shownPage * INVENTORY_PAGE_SIZE, (shownPage + 1) * INVENTORY_PAGE_SIZE)
    : filteredItems

  async function sendLowStockAlerts() {
    setIsSendingAlert(true)
    setAlertMessage(null)
    try {
      const summary = await productApiService.sendLowStockAlerts()
      setAlertMessage(`Đã gửi ${summary.notificationsSent} thông báo cho ${summary.lowStockProducts} sản phẩm có tồn thấp.`)
    } catch {
      setAlertMessage("Không thể gửi cảnh báo tồn kho. Vui lòng thử lại.")
    } finally {
      setIsSendingAlert(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={canManage ? "Quản lý tồn kho" : "Sản phẩm"}
        actions={canManage ? (
          <Button variant="outline" onClick={sendLowStockAlerts} disabled={isSendingAlert || !canSendLowStockAlert}>
            {isSendingAlert ? "Đang gửi…" : "Gửi cảnh báo tồn thấp"}
          </Button>
        ) : (
          <Button onClick={() => navigate(ROUTES.STAFF.inventoryCheck)}>
            <ClipboardList className="size-4" /> Xem phiếu kiểm kê
          </Button>
        )}
      />

      {error && <div className="flex items-center gap-3"><p role="alert" className="text-sm text-destructive">{error}</p><Button size="sm" variant="outline" onClick={reload}>Thử lại</Button></div>}
      {canManage && alertMessage && <p role="status" className="text-sm text-muted-foreground">{alertMessage}</p>}

      {canManage && outCount > 0 && (
        <button
          type="button"
          onClick={() => setStatusFilter("out")}
          className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-left text-sm text-destructive transition-colors hover:bg-destructive/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive/50"
        >
          <AlertTriangle className="size-4" />
          {outCount} sản phẩm đã hết hàng
        </button>
      )}
      {canManage && lowCount > 0 && (
        <button
          type="button"
          onClick={() => setStatusFilter("low")}
          className="flex items-center gap-2 rounded-lg border border-warning/30 bg-warning/10 p-3 text-left text-sm text-warning transition-colors hover:bg-warning/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warning/50"
        >
          <AlertTriangle className="size-4" />
          {lowCount} sản phẩm sắp hết
        </button>
      )}

      {productId && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <Badge variant="secondary">
            Đang lọc theo sản phẩm: {items.find((item) => item.id === productId)?.productName ?? (isLoading ? "…" : "Không rõ sản phẩm")}
          </Badge>
          <Button size="sm" variant="ghost" onClick={() => { setProductId(""); setPage(0) }}>
            <X className="size-4" /> Bỏ lọc
          </Button>
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input aria-label="Tìm sản phẩm" placeholder="Tìm theo tên hoặc SKU..." className="pl-9" value={search} maxLength={255} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Select value={categoryFilter} onValueChange={(value) => { setCategoryFilter(value); setPage(0) }}>
          <SelectTrigger aria-label="Lọc theo danh mục" className="w-full sm:w-48"><SelectValue placeholder="Danh mục" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả danh mục</SelectItem>
            {categories.map((cat) => (
              <SelectItem key={cat.productCategoryId} value={cat.productCategoryId}>{cat.categoryName}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        {canManage ? <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as StatusFilter)}>
          <SelectTrigger aria-label="Lọc theo trạng thái" className="w-full sm:w-48"><SelectValue placeholder="Trạng thái" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả trạng thái</SelectItem>
            <SelectItem value="normal">Bình thường</SelectItem>
            <SelectItem value="low">Sắp hết</SelectItem>
            <SelectItem value="out">Hết hàng</SelectItem>
          </SelectContent>
        </Select> : (
          <Select value={productStatus} onValueChange={(value: ApiProductStatus | "all") => { setProductStatus(value); setPage(0) }}>
            <SelectTrigger className="w-full sm:w-48" aria-label="Trạng thái bán"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tất cả trạng thái bán</SelectItem>
              {PRODUCT_STATUSES.map((status) => (
                <SelectItem key={status} value={status}>{PRODUCT_STATUS_LABEL[status]}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      {canManage ? isLoading ? (
        <div className="flex items-center gap-4" aria-hidden="true">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-24" />
        </div>
      ) : <div className="flex items-center gap-4 text-sm">
        <span className="text-success">{normalCount} bình thường</span>
        <span className="text-warning">{lowCount} sắp hết</span>
        <span className="text-destructive">{outCount} hết hàng</span>
      </div> : !isLoading && !error && <p className="text-sm text-muted-foreground">{totalElements} sản phẩm</p>}

      {canManage && (
        <Card>
          <CardContent className="p-0">
            <h2 className="border-b p-4 font-medium">Lô hàng đã hết hạn</h2>
            {expiredError ? (
              <p role="alert" className="p-4 text-sm text-destructive">{expiredError}</p>
            ) : expiredLots !== null && expiredLots.length === 0 ? (
              <p className="p-4 text-sm text-muted-foreground">Không có lô đã hết hạn còn tồn.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Sản phẩm</TableHead>
                    <TableHead>Mã lô</TableHead>
                    <TableHead>Số lượng còn</TableHead>
                    <TableHead>Hạn sử dụng</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {expiredLots === null ? (
                    <TableRow>
                      <TableCell colSpan={4} className="p-0">
                        <TableRowsSkeleton columns={["text", "text", "text", "text"]} />
                      </TableCell>
                    </TableRow>
                  ) : expiredLots.map((lot) => {
                    const product = items.find((item) => item.id === lot.productId)
                    return (
                      <TableRow key={lot.lotId}>
                        <TableCell>{product?.productName ?? "Không rõ sản phẩm"}</TableCell>
                        <TableCell>{lot.lotCode}</TableCell>
                        <TableCell>{lot.currentQuantity} {product?.unit}</TableCell>
                        <TableCell className="text-destructive">{lot.expiryDate ? formatDate(lot.expiryDate) : "—"}</TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}

      {canManage && expiringError && <p role="alert" className="text-sm text-destructive">{expiringError}</p>}
      {canManage && expiringLots.length > 0 && <Card><CardContent className="p-0"><div className="border-b p-4 font-medium">Lô hàng sắp hết hạn trong 30 ngày</div><Table>
        <TableHeader><TableRow><TableHead>Sản phẩm</TableHead><TableHead>Mã lô</TableHead><TableHead>Số lượng còn</TableHead><TableHead>Hạn sử dụng</TableHead></TableRow></TableHeader>
        <TableBody>{expiringLots.map((lot) => <TableRow key={lot.lotId}><TableCell>{items.find((item) => item.id === lot.productId)?.productName ?? "Không rõ sản phẩm"}</TableCell><TableCell>{lot.lotCode}</TableCell><TableCell>{lot.currentQuantity}</TableCell><TableCell className="text-warning">{lot.expiryDate ? formatDate(lot.expiryDate) : "—"}</TableCell></TableRow>)}</TableBody>
      </Table></CardContent></Card>}

      <Card>
        <CardContent className="p-0">
          {!isLoading && filteredItems.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-16 text-center">
              <p className="text-sm text-muted-foreground">Không tìm thấy sản phẩm nào phù hợp</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Ảnh</TableHead>
                  <TableHead>Tên</TableHead>
                  <TableHead>SKU</TableHead>
                  <TableHead>Danh mục</TableHead>
                  <TableHead>Tồn kho</TableHead>
                  <TableHead>Có thể bán</TableHead>
                  <TableHead>Tối thiểu</TableHead>
                  <TableHead>ĐV</TableHead>
                  {canManage && <TableHead>Tình trạng tồn vật lý</TableHead>}
                  <TableHead>Trạng thái bán</TableHead>
                  <TableHead>Cập nhật</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={canManage ? 11 : 10} className="p-0">
                      <TableRowsSkeleton columns={["avatar", "text", "text", "text", "text", "text", "text", "text", "badge", ...(canManage ? ["badge" as const] : []), "text"]} />
                    </TableCell>
                  </TableRow>
                ) : pageItems.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <img loading="lazy" src={item.productImage} alt={item.productName} className="size-8 rounded object-cover" />
                    </TableCell>
                    <TableCell className="font-medium">{item.productName}</TableCell>
                    <TableCell className="text-muted-foreground">{item.sku}</TableCell>
                    <TableCell>{item.category}</TableCell>
                    <TableCell className={stockTextClass(item)}>{item.currentStock}</TableCell>
                    <TableCell>{item.saleableQuantity ?? "—"}</TableCell>
                    <TableCell className="text-muted-foreground">{item.minStock}</TableCell>
                    <TableCell>{item.unit}</TableCell>
                    {canManage && <TableCell>
                      <Badge className={STOCK_BADGE_CLASS[item.stockStatus]}>{STOCK_LABEL[item.stockStatus]}</Badge>
                    </TableCell>}
                    <TableCell>
                      <Badge className={STATUS_TONE_CLASS[PRODUCT_STATUS_TONE[item.productStatus]]}>{PRODUCT_STATUS_LABEL[item.productStatus]}</Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{formatDateTime(item.lastUpdated)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
      {!isLoading && !error && (
        <DataPagination page={shownPage + 1} totalPages={canManage ? clientTotalPages : totalPages} onPageChange={(p) => setPage(p - 1)} />
      )}
    </div>
  )
}
