import { useCallback, useEffect, useMemo, useState } from "react"
import { Link } from "react-router-dom"
import { LayoutGrid, List, Package, Search } from "lucide-react"
import { ROUTES } from "@/config/routes"
import { getApiErrorMessage } from "@/lib/apiError"
import { formatDate } from "@/lib/format"
import { productApiService } from "@/services/productApiService"
import { productCategoryService } from "@/services/productCategoryService"
import { ApiProductStatus, type ApiProduct } from "@/types"
import { STATUS_TONE_CLASS } from "@/lib/statusStyles"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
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
  unit: ProductUnit
  status: "active" | "inactive"
  image: string
  createdAt: string
}

const PLACEHOLDER_IMG = "https://placehold.co/400x400/f5e6d3/8b4513?text=SP"
const formatVND = (n: number) => n.toLocaleString("vi-VN") + " ₫"

function toProduct(apiProduct: ApiProduct, categoryNames: Map<string, string>): Product {
  const baseUnit = apiProduct.units.find((unit) => unit.base && unit.status === ApiProductStatus.Active) ?? apiProduct.units[0]
  return {
    id: apiProduct.productId,
    name: apiProduct.name,
    sku: apiProduct.sku,
    category: { id: apiProduct.categoryId ?? "", name: categoryNames.get(apiProduct.categoryId ?? "") ?? "" },
    price: baseUnit?.sellingPrice ?? 0,
    stockQty: apiProduct.stockQuantity,
    unit: (baseUnit?.unitName ?? "cái") as ProductUnit,
    status: apiProduct.status === "ACTIVE" ? "active" : "inactive",
    image: apiProduct.imgUrl || PLACEHOLDER_IMG,
    createdAt: apiProduct.createdAt,
  }
}

function stockClass(qty: number) {
  if (qty === 0) return "text-destructive"
  if (qty < 10) return "text-warning"
  return "text-success"
}

type CategoryFilter = string | "all"
type StatusFilter = Product["status"] | "all"
type ViewMode = "grid" | "table"

export default function ProductManagementPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)

  const [view, setView] = useState<ViewMode>("grid")
  const [search, setSearch] = useState("")
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("all")
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all")

  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null)

  const loadProducts = useCallback(async () => {
    setIsLoading(true)
    setLoadError(null)
    try {
      // The backend rejects page sizes above 100 (ProductServiceImpl), so fetch all pages of 100.
      const fetchAllProducts = async () => {
        const all: ApiProduct[] = []
        for (let page = 0; page < 20; page++) {
          const result = await productApiService.list({ page, size: 100 })
          all.push(...result.content)
          if (result.last) break
        }
        return all
      }
      const [apiProducts, categoryPage] = await Promise.all([fetchAllProducts(), productCategoryService.list()])
      const categoryList: Category[] = categoryPage.map((c) => ({ id: c.productCategoryId, name: c.categoryName }))
      const categoryNames = new Map(categoryList.map((c) => [c.id, c.name]))
      setCategories(categoryList)
      setProducts(apiProducts.map((p) => toProduct(p, categoryNames)))
    } catch (e) {
      setLoadError(getApiErrorMessage(e, "Không tải được danh sách sản phẩm. Vui lòng thử lại."))
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => { void loadProducts() }, [loadProducts])

  const filteredProducts = useMemo(() => {
    const term = search.trim().toLowerCase()
    return products.filter((product) => {
      const matchesTerm = !term || product.name.toLowerCase().includes(term) || product.sku.toLowerCase().includes(term)
      const matchesCategory = categoryFilter === "all" || product.category.id === categoryFilter
      const matchesStatus = statusFilter === "all" || product.status === statusFilter
      return matchesTerm && matchesCategory && matchesStatus
    })
  }, [products, search, categoryFilter, statusFilter])

  async function handleToggleActive(product: Product) {
    setError(null)
    try {
      const full = await productApiService.get(product.id)
      await productApiService.update(product.id, {
        sku: full.sku,
        name: full.name,
        description: full.description,
        categoryId: full.categoryId,
        imgUrl: full.imgUrl,
        discountPercent: full.discountPercent,
        storageGuide: full.storageGuide,
        minStock: full.minStock,
        maxStock: full.maxStock,
        status: full.status === "ACTIVE" ? ApiProductStatus.Inactive : ApiProductStatus.Active,
        brand: full.brand,
        combo: full.combo,
        units: full.units.map((unit) => ({
          unitId: unit.unitId,
          unitName: unit.unitName,
          conversionFactor: unit.conversionFactor,
          base: unit.base,
          sale: unit.sale,
          sellingPrice: unit.sellingPrice,
          status: unit.status,
          weightGram: unit.weightGram,
        })),
      })
      await loadProducts()
    } catch (e) {
      setError(getApiErrorMessage(e, "Không cập nhật được trạng thái sản phẩm."))
    }
  }

  async function handleDeleteProduct() {
    if (!deleteTarget) return
    setError(null)
    try {
      await productApiService.deactivate(deleteTarget.id)
      setDeleteTarget(null)
      await loadProducts()
    } catch (e) {
      setError(getApiErrorMessage(e, "Không vô hiệu hóa được sản phẩm.", { 409: "Không thể vô hiệu hóa sản phẩm này do ràng buộc nghiệp vụ." }))
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight">Quản lý sản phẩm</h1>
          <Badge variant="secondary">{filteredProducts.length}</Badge>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-md border p-1">
            <Button type="button" size="icon-sm" variant={view === "grid" ? "default" : "ghost"} onClick={() => setView("grid")}>
              <LayoutGrid className="size-4" />
            </Button>
            <Button type="button" size="icon-sm" variant={view === "table" ? "default" : "ghost"} onClick={() => setView("table")}>
              <List className="size-4" />
            </Button>
          </div>
          <Button variant="outline" asChild><Link to={ROUTES.MANAGER.productCategories}>Danh mục</Link></Button>
          <Button asChild><Link to={ROUTES.MANAGER.productCreate}>Thêm sản phẩm</Link></Button>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Tìm theo tên hoặc SKU..." className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Select value={categoryFilter} onValueChange={(value) => setCategoryFilter(value)}>
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue placeholder="Tất cả danh mục" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả danh mục</SelectItem>
            {categories.map((cat) => (
              <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={(value) => setStatusFilter(value as StatusFilter)}>
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue placeholder="Tất cả trạng thái" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả trạng thái</SelectItem>
            <SelectItem value="active">Đang bán</SelectItem>
            <SelectItem value="inactive">Ngừng bán</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <ProductCardSkeleton key={i} />
          ))}
        </div>
      ) : loadError ? (
        <div className="flex flex-col items-center gap-3 py-16 text-center">
          <p className="text-sm text-destructive">{loadError}</p>
          <Button variant="outline" size="sm" onClick={loadProducts}>Thử lại</Button>
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-16 text-center">
          <Package className="size-8 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">Không tìm thấy sản phẩm</p>
        </div>
      ) : view === "grid" ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {filteredProducts.map((product) => (
            <Card key={product.id} className="overflow-hidden py-0">
              <img src={product.image} alt={product.name} className="aspect-square w-full rounded-none object-cover" />
              <CardContent className="flex flex-col gap-2 p-4">
                <p className="truncate font-semibold">{product.name}</p>
                <p className="text-xs text-muted-foreground">{product.sku}</p>
                <div className="flex items-center gap-2">
                  <Badge variant="outline">{product.category.name}</Badge>
                  <Badge className={product.status === "active" ? STATUS_TONE_CLASS.success : STATUS_TONE_CLASS.danger}>
                    {product.status === "active" ? "Đang bán" : "Ngừng bán"}
                  </Badge>
                </div>
                <div>
                  <p className="text-lg font-bold">{formatVND(product.price)}</p>
                </div>
                <p className={`text-sm font-medium ${stockClass(product.stockQty)}`}>
                  Còn {product.stockQty} {product.unit}
                </p>
              </CardContent>
              <div className="flex items-center justify-between border-t px-4 py-3">
                <Button variant="outline" size="sm" asChild><Link to={ROUTES.MANAGER.productEdit(product.id)}>Sửa</Link></Button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm">Thao tác</Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => handleToggleActive(product)}>
                      {product.status === "active" ? "Ngừng bán" : "Kích hoạt"}
                    </DropdownMenuItem>
                    <DropdownMenuItem variant="destructive" onClick={() => setDeleteTarget(product)}>Xóa</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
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
                  <TableHead>Tồn</TableHead>
                  <TableHead>ĐV</TableHead>
                  <TableHead>TT</TableHead>
                  <TableHead>Ngày</TableHead>
                  <TableHead className="text-right">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredProducts.map((product) => (
                  <TableRow key={product.id}>
                    <TableCell>
                      <img src={product.image} alt={product.name} className="size-8 rounded object-cover" />
                    </TableCell>
                    <TableCell className="text-muted-foreground">{product.sku}</TableCell>
                    <TableCell className="font-medium">{product.name}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{product.category.name}</Badge>
                    </TableCell>
                    <TableCell>{formatVND(product.price)}</TableCell>
                    <TableCell className={stockClass(product.stockQty)}>{product.stockQty}</TableCell>
                    <TableCell>{product.unit}</TableCell>
                    <TableCell>
                      <Badge className={product.status === "active" ? STATUS_TONE_CLASS.success : STATUS_TONE_CLASS.danger}>
                        {product.status === "active" ? "Đang bán" : "Ngừng bán"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{formatDate(product.createdAt)}</TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm">Thao tác</Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem asChild><Link to={ROUTES.MANAGER.productEdit(product.id)}>Sửa</Link></DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleToggleActive(product)}>
                            {product.status === "active" ? "Ngừng bán" : "Kích hoạt"}
                          </DropdownMenuItem>
                          <DropdownMenuItem variant="destructive" onClick={() => setDeleteTarget(product)}>Xóa</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xóa {deleteTarget?.name}?</AlertDialogTitle>
            <AlertDialogDescription>Không thể hoàn tác.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteProduct}>Xóa</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
