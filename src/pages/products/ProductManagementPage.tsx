import { formatVnDate, formatVnDateTime } from "@/lib/vnTime";
import { useEffect, useState } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { useDebouncedEffect } from "@/hooks/useDebouncedEffect";
import { useAuth } from "@/hooks/useAuth";
import { Link } from "react-router-dom"
import { LayoutGrid, List, Package } from "lucide-react"
import { ROUTES } from "@/config/routes"
import { getApiErrorMessage } from "@/lib/apiError"
import { PRODUCT_STATUSES, PRODUCT_STATUS_LABEL, PRODUCT_STATUS_TONE } from "@/lib/productStatus"
import { formatNumber, formatVND } from "@/lib/format"
import { productApiService } from "@/services/productApiService"
import { productCategoryService } from "@/services/productCategoryService"
import { ApiProductStatus, type ApiProduct } from "@/types"
import { STATUS_TONE_CLASS } from "@/lib/statusStyles"

import { Badge } from "@/components/ui/badge"
import { PageHeader } from "@/components/common/PageHeader"
import { EmptyState } from "@/components/common/EmptyState";
import { Button } from "@/components/ui/button"
import { DataPagination } from "@/components/common/DataPagination"
import { Card, CardContent } from "@/components/ui/card"
import { ConfirmationDialog } from "@/components/common/ConfirmationDialog"
import { ErrorState } from "@/components/common/ErrorState";
import { SearchInput } from "@/components/common/SearchInput";
import { ProductThumbnail } from "@/components/common/ProductThumbnail";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { ProductCardSkeleton } from "@/components/ui/skeleton-patterns"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

const PRODUCT_PAGE_SIZE = 12

// ─── INTERFACES ───
interface Category { id: string; name: string }
type ProductUnit = "kg" | "gói" | "hộp" | "cái" | "lít" | "chai" | "bộ"
interface Product {
  id: string
  name: string
  sku: string
  category: Category
  price: number
  stockQty: number
  saleableQuantity?: number
  expiryDiscountQuantity: number
  expiryDiscountUnitPrice?: number | null
  nearestSaleableExpiryDate?: string | null
  unit: ProductUnit
  status: ApiProductStatus
  image: string
  createdAt: string
}

const PLACEHOLDER_IMG = "https://placehold.co/400x400/f5e6d3/8b4513?text=SP"

function toProduct(apiProduct: ApiProduct, categoryNames: Map<string, string>): Product {
  const baseUnit = apiProduct.units.find((unit) => unit.base && unit.status === ApiProductStatus.Active) ?? apiProduct.units[0]
  return {
    id: apiProduct.productId,
    name: apiProduct.name,
    sku: apiProduct.sku,
    category: { id: apiProduct.categoryId ?? "", name: categoryNames.get(apiProduct.categoryId ?? "") ?? "" },
    price: baseUnit?.sellingPrice ?? 0,
    stockQty: apiProduct.stockQuantity,
    saleableQuantity: apiProduct.status === ApiProductStatus.Active ? apiProduct.saleableQuantity : 0,
    expiryDiscountQuantity: baseUnit?.expiryDiscountQuantity ?? 0,
    expiryDiscountUnitPrice: baseUnit?.expiryDiscountUnitPrice,
    nearestSaleableExpiryDate: apiProduct.nearestSaleableExpiryDate,
    unit: (baseUnit?.unitName ?? "cái") as ProductUnit,
    status: apiProduct.status,
    image: apiProduct.imgUrl || PLACEHOLDER_IMG,
    createdAt: apiProduct.createdAt,
  }
}

function stockClass(qty: number) {
  if (qty === 0) return "text-destructive"
  if (qty < 10) return "text-warning"
  return "text-success"
}

/** Text so stock status does not rely on color alone (WCAG 1.4.1). `null` = in stock. */
function stockLabel(qty: number): string | null {
  if (qty === 0) return "Hết hàng"
  if (qty < 10) return "Sắp hết"
  return null
}

function ProductExpiryDiscount({ product }: { product: Product }) {
  if (product.expiryDiscountQuantity <= 0 || product.expiryDiscountUnitPrice == null) return null
  return (
    <div className="text-xs">
      <p className="font-medium text-warning">
        Còn {formatNumber(product.expiryDiscountQuantity)} {product.unit} giảm giá · {formatVND(product.expiryDiscountUnitPrice)}/{product.unit}
      </p>
      {product.nearestSaleableExpiryDate && (
        <p className="text-muted-foreground">Hạn gần nhất {formatVnDate(product.nearestSaleableExpiryDate)}</p>
      )}
    </div>
  )
}

type StatusFilter = Product["status"] | "all"
type ViewMode = "grid" | "table"
export default function ProductManagementPage() {
  const { user } = useAuth()
  const canManage = user?.role === "MANAGER"
  const queryClient = useQueryClient()
  const [error, setError] = useState<string | null>(null)

  const [view, setView] = useState<ViewMode>("grid")
  const [search, setSearch] = useState("")
  const [keyword, setKeyword] = useState("")
  const [page, setPage] = useState(0)
  const [categoryFilter, setCategoryFilter] = useState("all")
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all")

  const [statusTarget, setStatusTarget] = useState<Product | null>(null)
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false)

  useDebouncedEffect(() => {
    setKeyword(search.trim())
    setPage(0)
  }, [search], 250)

  const categoryQuery = useQuery({
    queryKey: ["manager-product-categories"],
    queryFn: productCategoryService.list,
  })
  const productQuery = useQuery({
    queryKey: ["manager-products", page, keyword, categoryFilter, statusFilter],
    queryFn: () => productApiService.list({
      page,
      size: PRODUCT_PAGE_SIZE,
      sort: "createdAt,desc",
      keyword: keyword || undefined,
      categoryId: categoryFilter === "all" ? undefined : categoryFilter,
      status: statusFilter === "all" ? undefined : statusFilter,
    }),
  })
  const categories = (categoryQuery.data ?? []).map((category) => ({ id: category.productCategoryId, name: category.categoryName }))
  const categoryNames = new Map(categories.map((category) => [category.id, category.name]))
  const products = (productQuery.data?.content ?? []).map((product) => toProduct(product, categoryNames))
  const totalPages = productQuery.data?.totalPages ?? 0
  const isLoading = productQuery.isPending || categoryQuery.isPending
  const loadError = productQuery.error ?? categoryQuery.error
  const lastPage = Math.max(totalPages - 1, 0)
  const shouldClampPage = Boolean(productQuery.data && !productQuery.isFetching && !productQuery.isError && page > lastPage)

  useEffect(() => {
    if (shouldClampPage) setPage(lastPage)
  }, [lastPage, shouldClampPage])

  function requestStatusChange(product: Product) {
    setError(null)
    setStatusTarget(product)
  }

  async function confirmStatusChange() {
    if (!statusTarget || isUpdatingStatus) return
    setIsUpdatingStatus(true)
    setError(null)
    try {
      await productApiService.deactivate(statusTarget.id)
      setStatusTarget(null)
      setPage(0)
      await queryClient.invalidateQueries({ queryKey: ["manager-products"] })
    } catch (e) {
      setError(getApiErrorMessage(e, "Không cập nhật được trạng thái sản phẩm."))
    } finally {
      setIsUpdatingStatus(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Quản lý sản phẩm"
        actions={
          <>
            <div className="inline-flex rounded-md border p-1" role="group" aria-label="Kiểu hiển thị">
              <Button type="button" size="icon-sm" variant={view === "grid" ? "default" : "ghost"} aria-label="Dạng lưới" title="Dạng lưới" aria-pressed={view === "grid"} onClick={() => setView("grid")}>
                <LayoutGrid className="size-4" />
              </Button>
              <Button type="button" size="icon-sm" variant={view === "table" ? "default" : "ghost"} aria-label="Dạng bảng" title="Dạng bảng" aria-pressed={view === "table"} onClick={() => setView("table")}>
                <List className="size-4" />
              </Button>
            </div>
            {canManage && <Button variant="outline" asChild><Link to={ROUTES.MANAGER.productCategories}>Danh mục</Link></Button>}
            {canManage && <Button asChild><Link to={ROUTES.MANAGER.productCreate}>Thêm sản phẩm</Link></Button>}
          </>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row">
        <SearchInput className="flex-1" aria-label="Tìm sản phẩm" placeholder="Tìm theo tên hoặc SKU..." value={search} maxLength={255} onChange={(e) => setSearch(e.target.value)} />
        <Select value={categoryFilter} onValueChange={(value) => { setCategoryFilter(value); setPage(0) }}>
          <SelectTrigger aria-label="Lọc theo danh mục" className="w-full sm:w-48">
            <SelectValue placeholder="Tất cả danh mục" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả danh mục</SelectItem>
            {categories.map((cat) => (
              <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={(value) => { setStatusFilter(value as StatusFilter); setPage(0) }}>
          <SelectTrigger aria-label="Lọc theo trạng thái" className="w-full sm:w-48">
            <SelectValue placeholder="Tất cả trạng thái" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả trạng thái</SelectItem>
            {PRODUCT_STATUSES.map((status) => (
              <SelectItem key={status} value={status}>{PRODUCT_STATUS_LABEL[status]}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {error && !statusTarget && <p role="alert" className="text-sm text-destructive">{error}</p>}

      {isLoading || shouldClampPage ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <ProductCardSkeleton key={i} />
          ))}
        </div>
      ) : loadError ? (
        <ErrorState
          message={getApiErrorMessage(loadError, "Không tải được danh sách sản phẩm. Vui lòng thử lại.")}
          onRetry={() => { void productQuery.refetch(); void categoryQuery.refetch() }}
        />
      ) : products.length === 0 ? (
        keyword || categoryFilter !== "all" || statusFilter !== "all" ? (
          <EmptyState
            icon={Package}
            title="Không có sản phẩm khớp bộ lọc"
            description="Thử xóa từ khóa hoặc đổi bộ lọc danh mục / trạng thái."
          />
        ) : (
          <EmptyState icon={Package} title="Chưa có sản phẩm nào" />
        )
      ) : view === "grid" ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((product) => (
            <Card key={product.id} className="overflow-hidden py-0">
              <ProductThumbnail src={product.image} alt={product.name} className="aspect-square w-full" />
              <CardContent className="flex flex-col gap-2 p-4">
                <p className="truncate font-semibold">{product.name}</p>
                <p className="text-xs text-muted-foreground">{product.sku}</p>
                <div className="flex items-center gap-2">
                  <Badge variant="outline">{product.category.name}</Badge>
                  <Badge className={STATUS_TONE_CLASS[PRODUCT_STATUS_TONE[product.status]]}>
                    {PRODUCT_STATUS_LABEL[product.status]}
                  </Badge>
                </div>
                <div>
                  <p className="text-lg font-bold">{formatVND(product.price)}</p>
                  <ProductExpiryDiscount product={product} />
                </div>
                <p className={`text-sm font-medium ${stockClass(product.stockQty)}`}>
                  Tồn kho: {product.stockQty} {product.unit}
                  {stockLabel(product.stockQty) && <span> · {stockLabel(product.stockQty)}</span>}
                </p>
                <p className="text-sm text-muted-foreground">Có thể bán: {product.saleableQuantity ?? "—"} {product.unit}</p>
              </CardContent>
              {canManage && <div className="flex items-center justify-between border-t px-4 py-3">
                <Button variant="outline" size="sm" asChild><Link to={ROUTES.MANAGER.productEdit(product.id)}>Sửa</Link></Button>
                {product.status !== ApiProductStatus.Discontinue && <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm">Thao tác</Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onSelect={() => requestStatusChange(product)}>
                      Ngưng bán
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>}
              </div>}
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Ảnh</TableHead>
                  <TableHead>SKU</TableHead>
                  <TableHead>Tên</TableHead>
                  <TableHead>Danh mục</TableHead>
                  <TableHead>Giá bán</TableHead>
                  <TableHead>Tồn kho</TableHead>
                  <TableHead>Có thể bán</TableHead>
                  <TableHead>ĐV</TableHead>
                  <TableHead>TT</TableHead>
                  <TableHead>Ngày</TableHead>
                  {canManage && <TableHead className="text-right">Thao tác</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {products.map((product) => (
                  <TableRow key={product.id}>
                    <TableCell>
                      <ProductThumbnail src={product.image} alt={product.name} className="size-8 rounded" />
                    </TableCell>
                    <TableCell className="text-muted-foreground">{product.sku}</TableCell>
                    <TableCell className="font-medium">{product.name}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{product.category.name}</Badge>
                    </TableCell>
                    <TableCell>
                      {formatVND(product.price)}
                      <ProductExpiryDiscount product={product} />
                    </TableCell>
                    <TableCell className={stockClass(product.stockQty)}>
                      {product.stockQty}
                      {stockLabel(product.stockQty) && (
                        <span className="block text-xs font-medium">{stockLabel(product.stockQty)}</span>
                      )}
                    </TableCell>
                    <TableCell>{product.saleableQuantity ?? "—"}</TableCell>
                    <TableCell>{product.unit}</TableCell>
                    <TableCell>
                      <Badge className={STATUS_TONE_CLASS[PRODUCT_STATUS_TONE[product.status]]}>
                        {PRODUCT_STATUS_LABEL[product.status]}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{formatVnDateTime(product.createdAt)}</TableCell>
                    {canManage && <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm">Thao tác</Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem asChild><Link to={ROUTES.MANAGER.productEdit(product.id)}>Sửa</Link></DropdownMenuItem>
                          {product.status !== ApiProductStatus.Discontinue && (
                            <DropdownMenuItem onSelect={() => requestStatusChange(product)}>
                              Ngưng bán
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {!isLoading && !shouldClampPage && !loadError && (
        <DataPagination page={page + 1} totalPages={totalPages} onPageChange={(p) => setPage(p - 1)} />
      )}

      <ConfirmationDialog
        open={!!statusTarget}
        onOpenChange={(open) => !open && setStatusTarget(null)}
        title="Ngưng bán sản phẩm?"
        description={`${statusTarget?.name ?? ""} sẽ ngừng nhận đơn mới. Tồn kho và lịch sử giao dịch vẫn được lưu.`}
        confirmLabel="Ngưng bán"
        isLoading={isUpdatingStatus}
        error={error}
        onConfirm={() => void confirmStatusChange()}
      />
    </div>
  )
}
