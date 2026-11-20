import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from "react"
import { Link } from "react-router-dom"
import { LayoutGrid, List, Package, Search } from "lucide-react"
import { ROUTES } from "@/config/routes"
import { getApiErrorMessage } from "@/lib/apiError"
import { formatDate } from "@/lib/format"
import { mediaService } from "@/services/mediaService"
import { productApiService } from "@/services/productApiService"
import { productCategoryService } from "@/services/productCategoryService"
import { ApiProductStatus, type ApiProduct } from "@/types"
import { STATUS_TONE_CLASS } from "@/lib/statusStyles"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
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
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { ProductCardSkeleton } from "@/components/ui/skeleton-patterns"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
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
  // No backend field for cost/import price on this DTO — stays local-only,
  // see the dialog's note.
  costPrice: number
  /** Weight of the base unit in grams - required by the backend for any unit that is for sale. */
  weightGram: number | null
  stockQty: number
  unit: ProductUnit
  status: "active" | "inactive"
  image: string
  description: string
  createdAt: string
  units: ApiProduct["units"]
}

const PLACEHOLDER_IMG = "https://placehold.co/400x400/f5e6d3/8b4513?text=SP"
const formatVND = (n: number) => n.toLocaleString("vi-VN") + " ₫"

function toProduct(apiProduct: ApiProduct, categoryNames: Map<string, string>): Product {
  const baseUnit = apiProduct.units.find((unit) => unit.base) ?? apiProduct.units[0]
  return {
    id: apiProduct.productId,
    name: apiProduct.name,
    sku: apiProduct.sku,
    category: { id: apiProduct.categoryId ?? "", name: categoryNames.get(apiProduct.categoryId ?? "") ?? "" },
    price: baseUnit?.sellingPrice ?? 0,
    costPrice: 0,
    weightGram: baseUnit?.weightGram ?? null,
    stockQty: apiProduct.stockQuantity,
    unit: (baseUnit?.unitName ?? "cái") as ProductUnit,
    status: apiProduct.status === "ACTIVE" ? "active" : "inactive",
    image: apiProduct.imgUrl || PLACEHOLDER_IMG,
    description: apiProduct.description ?? "",
    createdAt: apiProduct.createdAt,
    units: apiProduct.units,
  }
}

interface ProductUnitDraft {
  unitId?: string
  unitName: string
  conversionFactor: string
  base: boolean
  sellingPrice: string
  sale: boolean
  status?: ApiProduct["units"][number]["status"]
}

function stockClass(qty: number) {
  if (qty === 0) return "text-destructive"
  if (qty < 10) return "text-warning"
  return "text-success"
}

type CategoryFilter = string | "all"
type StatusFilter = Product["status"] | "all"
type ViewMode = "grid" | "table"

interface ProductFormState {
  name: string
  sku: string
  categoryId: string
  units: ProductUnitDraft[]
  // No backend field for cost price or a directly-settable stock quantity on
  // this DTO (stock comes from inventory/goods-receipt flows elsewhere) —
  // both stay local-only; see the dialog's note.
  costPrice: string
  weightGram: string
  description: string
  active: boolean
  imgUrl: string
}

const EMPTY_FORM: ProductFormState = {
  name: "",
  sku: "",
  categoryId: "",
  units: [{ unitName: "kg", conversionFactor: "1", base: true, sellingPrice: "", sale: true, status: "ACTIVE" }],
  costPrice: "",
  weightGram: "",
  description: "",
  active: true,
  imgUrl: "",
}

export default function ProductManagementPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  // Separate from `error` (which is shown inside the create/edit dialog) so a failed load is visible on the page itself.
  const [loadError, setLoadError] = useState<string | null>(null)

  const [view, setView] = useState<ViewMode>("grid")
  const [search, setSearch] = useState("")
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("all")
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all")

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM)
  const [isSaving, setIsSaving] = useState(false)
  const imageInputRef = useRef<HTMLInputElement>(null)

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

  function openCreateDialog() {
    setEditingProduct(null)
    setForm({ ...EMPTY_FORM, categoryId: categories[0]?.id ?? "" })
    setDialogOpen(true)
  }

  function openEditDialog(product: Product) {
    setEditingProduct(product)
    setForm({
      name: product.name,
      sku: product.sku,
      categoryId: product.category.id,
      units: product.units.map((unit) => ({
        unitId: unit.unitId,
        unitName: unit.unitName,
        conversionFactor: String(unit.conversionFactor),
        base: unit.base,
        sellingPrice: String(unit.sellingPrice),
        sale: unit.sale ?? true,
        status: unit.status,
      })),
      costPrice: String(product.costPrice),
      weightGram: product.weightGram === null ? "" : String(product.weightGram),
      description: product.description,
      active: product.status === "active",
      imgUrl: product.image === PLACEHOLDER_IMG ? "" : product.image,
    })
    setDialogOpen(true)
  }

  async function handleImageChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ""
    if (!file) return
    try {
      const media = await mediaService.uploadImage(file)
      setForm((f) => ({ ...f, imgUrl: media.url }))
    } catch (e) {
      setError(getApiErrorMessage(e, "Không tải được ảnh lên. Vui lòng thử lại."))
    }
  }

  async function handleSaveProduct() {
    const weight = Number(form.weightGram)
    if (!form.name.trim() || !form.sku.trim()) return setError("Tên và SKU là bắt buộc.")
    if (!Number.isInteger(weight) || weight < 1 || weight > 1_000_000) {
      return setError("Cân nặng phải là số nguyên gram từ 1 đến 1.000.000 (BE bắt buộc cho đơn vị bán).")
    }
    if (form.units.some((unit) => !unit.unitName.trim() || !Number.isFinite(Number(unit.sellingPrice)) || Number(unit.sellingPrice) < 0)) {
      setIsSaving(false)
      return setError("Mỗi đơn vị cần có tên và giá bán hợp lệ.")
    }
    setIsSaving(true)
    setError(null)
    try {
      // Weight is only required (and meaningful) for units that are for sale.
      const formUnits = form.units.map((unit) => ({
        unitId: unit.unitId,
        unitName: unit.unitName.trim(),
        conversionFactor: Number(unit.conversionFactor) || 1,
        base: unit.base,
        sale: unit.sale,
        sellingPrice: Number(unit.sellingPrice) || 0,
        status: unit.status ?? ApiProductStatus.Active,
        weightGram: unit.sale ? weight : undefined,
      }))
      if (editingProduct) {
        // Update replaces the whole unit list and every product field, so start from the stored
        // product and only overwrite what this form edits - otherwise other fields (brand, stock
        // thresholds, etc.) would be dropped. Units removed from the form are marked INACTIVE
        // rather than deleted, since existing stock/lot history may reference them.
        const full = await productApiService.get(editingProduct.id)
        const formUnitIds = new Set(formUnits.map((unit) => unit.unitId).filter(Boolean))
        const removedUnits = full.units
          .filter((unit) => !formUnitIds.has(unit.unitId) && unit.status !== "INACTIVE")
          .map((unit) => ({ ...unit, status: ApiProductStatus.Inactive }))
        await productApiService.update(editingProduct.id, {
          sku: form.sku.trim(),
          name: form.name.trim(),
          description: form.description || undefined,
          categoryId: form.categoryId || undefined,
          imgUrl: form.imgUrl || undefined,
          discountPercent: full.discountPercent,
          storageGuide: full.storageGuide,
          minStock: full.minStock,
          maxStock: full.maxStock,
          status: form.active ? ApiProductStatus.Active : ApiProductStatus.Inactive,
          brand: full.brand,
          combo: full.combo,
          units: [...formUnits, ...removedUnits],
        })
      } else {
        await productApiService.create({
          sku: form.sku.trim(),
          name: form.name.trim(),
          description: form.description || undefined,
          categoryId: form.categoryId || undefined,
          imgUrl: form.imgUrl || undefined,
          status: form.active ? ApiProductStatus.Active : ApiProductStatus.Inactive,
          units: formUnits,
        })
      }
      setDialogOpen(false)
      await loadProducts()
    } catch (e) {
      setError(getApiErrorMessage(e, "Không lưu được sản phẩm. Vui lòng thử lại.", { 409: "SKU đã tồn tại." }))
    } finally {
      setIsSaving(false)
    }
  }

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
          <Button onClick={openCreateDialog}>Thêm sản phẩm</Button>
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
                <Button variant="outline" size="sm" onClick={() => openEditDialog(product)}>Sửa</Button>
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
                  <TableHead className="text-right">Giá bán</TableHead>
                  <TableHead className="text-right">Tồn</TableHead>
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
                    <TableCell className="text-right">{formatVND(product.price)}</TableCell>
                    <TableCell className={`text-right ${stockClass(product.stockQty)}`}>{product.stockQty}</TableCell>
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
                          <DropdownMenuItem onClick={() => openEditDialog(product)}>Sửa</DropdownMenuItem>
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

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="flex max-h-[85vh] flex-col sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingProduct ? "Sửa sản phẩm" : "Thêm sản phẩm"}</DialogTitle>
            <DialogDescription>
              {editingProduct ? "Cập nhật thông tin sản phẩm." : "Nhập thông tin để tạo sản phẩm mới."}
            </DialogDescription>
          </DialogHeader>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <div className="grid min-h-0 flex-1 gap-4 overflow-y-auto pr-1 sm:grid-cols-[35%_1fr]">
            <div className="group relative aspect-square overflow-hidden rounded-md border">
              <img src={form.imgUrl || PLACEHOLDER_IMG} alt="Preview" className="size-full object-cover" />
              <div className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition-opacity group-hover:opacity-100">
                <Button type="button" size="sm" variant="secondary" onClick={() => imageInputRef.current?.click()}>Chọn ảnh</Button>
              </div>
              <input ref={imageInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
            </div>
            <div className="grid gap-3">
              <div className="grid gap-2">
                <Label htmlFor="p-name">Tên*</Label>
                <Input id="p-name" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="p-sku">SKU*</Label>
                <Input id="p-sku" value={form.sku} onChange={(e) => setForm((f) => ({ ...f, sku: e.target.value }))} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-2">
                  <Label>Danh mục*</Label>
                  <Select value={form.categoryId} onValueChange={(value) => setForm((f) => ({ ...f, categoryId: value }))}>
                    <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {categories.map((cat) => (
                        <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid gap-2">
                <div className="flex items-center justify-between">
                  <Label>Đơn vị bán*</Label>
                  <Button type="button" size="sm" variant="outline" onClick={() => setForm((current) => ({ ...current, units: [...current.units, { unitName: "", conversionFactor: "1", base: current.units.length === 0, sellingPrice: "", sale: true, status: "ACTIVE" }] }))}>Thêm đơn vị</Button>
                </div>
                {form.units.map((unit, index) => <div key={unit.unitId ?? `unit-${index}`} className="grid gap-2 rounded-md border p-3 sm:grid-cols-[1fr_120px_140px_auto]">
                  <div className="grid gap-1"><Label>Tên đơn vị</Label><Input value={unit.unitName} onChange={(event) => setForm((current) => ({ ...current, units: current.units.map((item, unitIndex) => unitIndex === index ? { ...item, unitName: event.target.value } : item) }))} /></div>
                  <div className="grid gap-1"><Label>Quy đổi cơ sở</Label><Input type="number" min="0.01" step="0.01" value={unit.conversionFactor} disabled={unit.base} onChange={(event) => setForm((current) => ({ ...current, units: current.units.map((item, unitIndex) => unitIndex === index ? { ...item, conversionFactor: event.target.value } : item) }))} /></div>
                  <div className="grid gap-1"><Label>Giá bán</Label><Input type="number" min="0" step="0.01" value={unit.sellingPrice} onChange={(event) => setForm((current) => ({ ...current, units: current.units.map((item, unitIndex) => unitIndex === index ? { ...item, sellingPrice: event.target.value } : item) }))} /></div>
                  <div className="flex flex-wrap items-center gap-3 sm:justify-end">
                    <label className="flex items-center gap-2 text-sm"><input type="radio" name="product-base-unit" checked={unit.base} onChange={() => setForm((current) => ({ ...current, units: current.units.map((item, unitIndex) => ({ ...item, base: unitIndex === index, conversionFactor: unitIndex === index ? "1" : item.conversionFactor })) }))} /> Cơ sở</label>
                    <label className="flex items-center gap-2 text-sm"><Switch checked={unit.sale} onCheckedChange={(checked) => setForm((current) => ({ ...current, units: current.units.map((item, unitIndex) => unitIndex === index ? { ...item, sale: checked } : item) }))} /> Bán</label>
                    <Button type="button" size="sm" variant="ghost" disabled={form.units.length === 1} onClick={() => setForm((current) => ({ ...current, units: current.units.filter((_, unitIndex) => unitIndex !== index) }))}>Xóa</Button>
                  </div>
                </div>)}
                <p className="text-xs text-muted-foreground">Hệ số quy đổi tính theo đơn vị cơ sở. Khi cập nhật, đơn vị bỏ khỏi danh sách sẽ được chuyển sang INACTIVE.</p>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="p-cost">Giá nhập</Label>
                <Input id="p-cost" type="number" value={form.costPrice} onChange={(e) => setForm((f) => ({ ...f, costPrice: e.target.value }))} />
              </div>
              <p className="text-xs text-muted-foreground">
                Giá nhập chưa được lưu — API sản phẩm hiện không có trường này.
              </p>
              <div className="grid gap-2">
                <Label htmlFor="p-weight">Cân nặng đơn vị (gram)*</Label>
                <Input
                  id="p-weight"
                  type="number"
                  min={1}
                  max={1000000}
                  step={1}
                  value={form.weightGram}
                  onChange={(e) => setForm((f) => ({ ...f, weightGram: e.target.value }))}
                />
                <p className="text-xs text-muted-foreground">Dùng để tính phí vận chuyển; BE bắt buộc cho đơn vị bán.</p>
              </div>
              {editingProduct && (
                <p className="text-sm text-muted-foreground">Tồn kho hiện tại: {editingProduct.stockQty} {editingProduct.unit}</p>
              )}
              <div className="grid gap-2">
                <Label htmlFor="p-desc">Mô tả</Label>
                <Textarea id="p-desc" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="flex items-center justify-between">
                <Label htmlFor="p-active">Trạng thái</Label>
                <Switch id="p-active" checked={form.active} onCheckedChange={(checked) => setForm((f) => ({ ...f, active: checked }))} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Hủy</Button>
            <Button onClick={handleSaveProduct} disabled={isSaving}>{isSaving ? "Đang lưu…" : "Lưu"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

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
