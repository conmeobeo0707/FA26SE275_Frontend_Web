import { formatVnDateTime } from "@/lib/vnTime"
import { useState } from "react"
import { Package, X } from "lucide-react"
import { useQuery } from "@tanstack/react-query"

import { Banner } from "@/components/common/Banner"
import { DataPagination } from "@/components/common/DataPagination"
import { EmptyState } from "@/components/common/EmptyState"
import { ErrorState } from "@/components/common/ErrorState"
import { ProductThumbnail } from "@/components/common/ProductThumbnail"
import { SearchInput } from "@/components/common/SearchInput"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { TableRowsSkeleton } from "@/components/ui/skeleton-patterns"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useDebouncedEffect } from "@/hooks/useDebouncedEffect"
import { EXPIRING_WITHIN_DAYS, expiredLotsQuery, expiringLotsQuery } from "@/hooks/useInventoryLots"
import { useInventoryProducts, type InventoryProductRow } from "@/hooks/useInventoryProducts"
import { useResetPage } from "@/hooks/useResetPage"
import { useUrlPage, useUrlState } from "@/hooks/useUrlState"
import { PRODUCT_STATUS_LABEL, PRODUCT_STATUS_TONE } from "@/lib/productStatus"
import { STATUS_TONE_CLASS } from "@/lib/statusStyles"
import { cn } from "@/lib/utils"

type StockStatus = InventoryProductRow["stockStatus"]
type StatusFilter = StockStatus | "all"
const STOCK_FILTER_VALUES: StatusFilter[] = ["all", "normal", "low", "out"]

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
const STOCK_DOT_CLASS: Record<StockStatus, string> = {
  normal: "bg-success",
  low: "bg-warning",
  out: "bg-destructive",
}
const STOCK_CHIP_ORDER: StockStatus[] = ["out", "low", "normal"]

function stockTextClass(item: InventoryProductRow) {
  if (item.currentStock === 0) return "text-destructive font-medium"
  if (item.currentStock <= item.minStock) return "text-warning font-medium"
  return "text-success font-medium"
}

const INVENTORY_PAGE_SIZE = 12

interface InventoryOverviewTabProps {
  /** Opens the "Lô hàng" tab filtered by expiry (from the expiry banner). */
  onShowLots?: (expiry: "EXPIRED" | "EXPIRING") => void
}

/**
 * Manager "Kho hàng" > "Tổng quan tồn kho": stock level of every product against its minimum.
 * The page header (and its low-stock alert button) belongs to the parent page.
 */
export function InventoryOverviewTab({ onShowLots }: InventoryOverviewTabProps) {
  // Filters and page live in the URL (survive reload/Back, shareable). The search box filters
  // as you type; the debounced text is copied to `?q=`.
  const [categoryFilter, setCategoryFilter] = useUrlState("category", "all")
  const [statusFilter, setStatusFilter] = useUrlState<StatusFilter>("stock", "all", STOCK_FILTER_VALUES)
  const [keyword, setKeyword] = useUrlState("q", "")
  const [search, setSearch] = useState(keyword)
  // `?product=<id>` (from a low-stock notification): narrows the list to that one product.
  const [productId, setProductId] = useUrlState("product", "")
  const [page, setPage] = useUrlPage()
  // BE-FALLBACK(#5): every product is loaded, then filtered, counted and paged here.
  const { items, categories, isLoading, error, reload } = useInventoryProducts()
  // Only the counts are shown here (one banner); the lot tables live in the "Lô hàng" tab.
  const expiredQuery = useQuery(expiredLotsQuery)
  const expiringQuery = useQuery(expiringLotsQuery)
  const expiredCount = expiredQuery.data?.length ?? 0
  const expiringCount = expiringQuery.data?.length ?? 0

  const stockCounts: Record<StockStatus, number> = { normal: 0, low: 0, out: 0 }
  for (const item of items) stockCounts[item.stockStatus] += 1

  useDebouncedEffect(() => {
    if (search.trim() !== keyword) setKeyword(search.trim())
  }, [search, keyword], 250)

  const term = search.trim().toLowerCase()
  const filteredItems = items.filter((item) => {
    const matchesTerm = !term || item.productName.toLowerCase().includes(term) || item.sku.toLowerCase().includes(term)
    const matchesCategory = categoryFilter === "all" || item.categoryId === categoryFilter
    const matchesStatus = statusFilter === "all" || item.stockStatus === statusFilter
    const matchesProduct = !productId || item.id === productId
    return matchesTerm && matchesCategory && matchesStatus && matchesProduct
  })

  useResetPage([term, categoryFilter, statusFilter, productId].join("|"), setPage)
  const totalPages = Math.ceil(filteredItems.length / INVENTORY_PAGE_SIZE)
  const shownPage = Math.max(0, Math.min(page, totalPages - 1))
  const pageItems = filteredItems.slice(shownPage * INVENTORY_PAGE_SIZE, (shownPage + 1) * INVENTORY_PAGE_SIZE)

  return (
    <div className="flex flex-col gap-6">
      {error && <ErrorState inline message={error} onRetry={reload} />}

      {(expiredCount > 0 || expiringCount > 0) && (
        <Banner
          tone={expiredCount > 0 ? "danger" : "warning"}
          action={onShowLots && (
            <Button
              size="sm"
              variant="ghost"
              className="text-current hover:bg-current/10 hover:text-current"
              onClick={() => onShowLots(expiredCount > 0 ? "EXPIRED" : "EXPIRING")}
            >
              Xem lô hàng
            </Button>
          )}
        >
          {[
            expiredCount > 0 && `${expiredCount} lô đã hết hạn`,
            expiringCount > 0 && `${expiringCount} lô sắp hết hạn trong ${EXPIRING_WITHIN_DAYS} ngày`,
          ].filter(Boolean).join(" · ")}
        </Banner>
      )}

      {productId && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <Badge variant="secondary">
            Đang lọc theo sản phẩm: {items.find((item) => item.id === productId)?.productName ?? (isLoading ? "…" : "Không rõ sản phẩm")}
          </Badge>
          <Button size="sm" variant="ghost" onClick={() => setProductId("")}>
            <X className="size-4" /> Bỏ lọc
          </Button>
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row">
        <SearchInput className="flex-1" aria-label="Tìm sản phẩm" placeholder="Tìm theo tên hoặc SKU..." value={search} maxLength={255} onChange={(e) => setSearch(e.target.value)} />
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger aria-label="Lọc theo danh mục" className="w-full sm:w-48"><SelectValue placeholder="Danh mục" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả danh mục</SelectItem>
            {categories.map((cat) => (
              <SelectItem key={cat.productCategoryId} value={cat.productCategoryId}>{cat.categoryName}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as StatusFilter)}>
          <SelectTrigger aria-label="Lọc theo trạng thái" className="w-full sm:w-48"><SelectValue placeholder="Trạng thái" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả trạng thái</SelectItem>
            <SelectItem value="normal">Bình thường</SelectItem>
            <SelectItem value="low">Sắp hết</SelectItem>
            <SelectItem value="out">Hết hàng</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="flex flex-wrap items-center gap-2" aria-hidden="true">
          <Skeleton className="h-8 w-28 rounded-md" />
          <Skeleton className="h-8 w-28 rounded-md" />
          <Skeleton className="h-8 w-32 rounded-md" />
        </div>
      ) : !error && (
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Lọc nhanh theo tình trạng tồn">
          {STOCK_CHIP_ORDER.map((status) => {
            const active = statusFilter === status
            return (
              <Button
                key={status}
                size="sm"
                variant={active ? "secondary" : "outline"}
                aria-pressed={active}
                className={cn(active && "ring-1 ring-border")}
                onClick={() => setStatusFilter(active ? "all" : status)}
              >
                <span className={cn("size-2 rounded-full", STOCK_DOT_CLASS[status])} aria-hidden="true" />
                {stockCounts[status]} {STOCK_LABEL[status].toLowerCase()}
              </Button>
            )
          })}
        </div>
      )}

      <Card>
        <CardContent className="p-0">
          {!isLoading && !error && filteredItems.length === 0 ? (
            term || categoryFilter !== "all" || statusFilter !== "all" || productId ? (
              <EmptyState
                icon={Package}
                title="Không có sản phẩm khớp bộ lọc"
                description="Thử xóa từ khóa hoặc đổi bộ lọc danh mục / tồn kho."
              />
            ) : (
              <EmptyState icon={Package} title="Chưa có sản phẩm nào trong kho" />
            )
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Ảnh</TableHead>
                  <TableHead>Tên</TableHead>
                  <TableHead>SKU</TableHead>
                  <TableHead>Danh mục</TableHead>
                  <TableHead className="text-right">Tồn kho</TableHead>
                  <TableHead className="text-right">Có thể bán</TableHead>
                  <TableHead className="text-right">Tối thiểu</TableHead>
                  <TableHead>ĐV</TableHead>
                  <TableHead>Tình trạng tồn vật lý</TableHead>
                  <TableHead>Trạng thái bán</TableHead>
                  <TableHead>Cập nhật</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={11} className="p-0">
                      <TableRowsSkeleton columns={["avatar", "text", "text", "text", "text", "text", "text", "text", "badge", "badge", "text"]} />
                    </TableCell>
                  </TableRow>
                ) : pageItems.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <ProductThumbnail src={item.productImage} alt={item.productName} className="size-8 rounded" />
                    </TableCell>
                    <TableCell className="font-medium">{item.productName}</TableCell>
                    <TableCell className="text-muted-foreground">{item.sku}</TableCell>
                    <TableCell>{item.category}</TableCell>
                    <TableCell className={cn("text-right", stockTextClass(item))}>{item.currentStock}</TableCell>
                    <TableCell className="text-right">{item.saleableQuantity ?? "—"}</TableCell>
                    <TableCell className="text-right text-muted-foreground">{item.minStock}</TableCell>
                    <TableCell>{item.unit}</TableCell>
                    <TableCell>
                      <Badge className={STOCK_BADGE_CLASS[item.stockStatus]}>{STOCK_LABEL[item.stockStatus]}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge className={STATUS_TONE_CLASS[PRODUCT_STATUS_TONE[item.productStatus]]}>{PRODUCT_STATUS_LABEL[item.productStatus]}</Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{formatVnDateTime(item.lastUpdated)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
      {!isLoading && !error && (
        <DataPagination page={shownPage + 1} totalPages={totalPages} onPageChange={(p) => setPage(p - 1)} />
      )}
    </div>
  )
}
