import { useMemo, useState } from "react"
import { LayoutGrid, List, Package, Search } from "lucide-react"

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
import { Skeleton } from "@/components/ui/skeleton"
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
  costPrice: number
  stockQty: number
  unit: ProductUnit
  status: "active" | "inactive"
  image: string
  description: string
  createdAt: string
}

const PLACEHOLDER_IMG = "https://placehold.co/400x400/f5e6d3/8b4513?text=SP"
const formatVND = (n: number) => n.toLocaleString("vi-VN") + " ₫"
const formatDate = (s: string) => new Date(s).toLocaleDateString("vi-VN")

// ─── MOCK DATA ───
const MOCK_CATS: Category[] = [
  { id: "1", name: "Bột" }, { id: "2", name: "Đường" }, { id: "3", name: "Phụ gia" },
  { id: "4", name: "Dụng cụ" }, { id: "5", name: "Bơ & Sữa" },
]
const MOCK_PRODUCTS: Product[] = [
  { id: "1", name: "Bột mì số 8", sku: "BOT-001", category: { id: "1", name: "Bột" }, price: 50000, costPrice: 38000, stockQty: 145, unit: "kg", status: "active", image: PLACEHOLDER_IMG, description: "Bột mì đa dụng cao cấp", createdAt: "2026-01-10" },
  { id: "2", name: "Đường cát trắng", sku: "DUO-001", category: { id: "2", name: "Đường" }, price: 28000, costPrice: 20000, stockQty: 3, unit: "kg", status: "active", image: PLACEHOLDER_IMG, description: "Đường mía tinh luyện", createdAt: "2026-01-15" },
  { id: "3", name: "Bơ Anchor 1kg", sku: "BO-001", category: { id: "5", name: "Bơ & Sữa" }, price: 180000, costPrice: 150000, stockQty: 0, unit: "hộp", status: "active", image: PLACEHOLDER_IMG, description: "Bơ Anchor nhập khẩu New Zealand", createdAt: "2026-02-01" },
  { id: "4", name: "Vani liquid 30ml", sku: "VAN-001", category: { id: "3", name: "Phụ gia" }, price: 35000, costPrice: 25000, stockQty: 78, unit: "chai", status: "active", image: PLACEHOLDER_IMG, description: "Vani lỏng nguyên chất", createdAt: "2026-02-10" },
  { id: "5", name: "Khuôn tròn 20cm", sku: "KHUON-001", category: { id: "4", name: "Dụng cụ" }, price: 120000, costPrice: 85000, stockQty: 25, unit: "cái", status: "active", image: PLACEHOLDER_IMG, description: "Khuôn không dính cao cấp", createdAt: "2026-02-15" },
  { id: "6", name: "Bột hạnh nhân", sku: "BOT-002", category: { id: "1", name: "Bột" }, price: 145000, costPrice: 110000, stockQty: 32, unit: "kg", status: "active", image: PLACEHOLDER_IMG, description: "Bột hạnh nhân mịn nhập khẩu", createdAt: "2026-03-01" },
  { id: "7", name: "Màu thực phẩm set", sku: "MAU-001", category: { id: "3", name: "Phụ gia" }, price: 65000, costPrice: 42000, stockQty: 8, unit: "bộ", status: "inactive", image: PLACEHOLDER_IMG, description: "Màu gel đậm đặc an toàn", createdAt: "2026-03-20" },
]
// TODO: const { data: { products = [], total = 0 } = {} } = useQuery({ queryKey: ['products', filters], queryFn: () => api.get('/manager/products', { params: filters }) })

const UNITS: ProductUnit[] = ["kg", "gói", "hộp", "cái", "lít", "chai", "bộ"]

function stockClass(qty: number) {
  if (qty === 0) return "text-red-600"
  if (qty < 10) return "text-amber-600"
  return "text-green-600"
}

type CategoryFilter = string | "all"
type StatusFilter = Product["status"] | "all"
type ViewMode = "grid" | "table"

interface ProductFormState {
  name: string
  sku: string
  categoryId: string
  unit: ProductUnit
  price: string
  costPrice: string
  stockQty: string
  description: string
  active: boolean
}

const EMPTY_FORM: ProductFormState = {
  name: "",
  sku: "",
  categoryId: MOCK_CATS[0].id,
  unit: "kg",
  price: "",
  costPrice: "",
  stockQty: "",
  description: "",
  active: true,
}

export default function ProductManagementPage() {
  const isLoading = false

  const [view, setView] = useState<ViewMode>("grid")
  const [search, setSearch] = useState("")
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("all")
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all")

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM)

  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null)

  const filteredProducts = useMemo(() => {
    const term = search.trim().toLowerCase()
    return MOCK_PRODUCTS.filter((product) => {
      const matchesTerm =
        !term || product.name.toLowerCase().includes(term) || product.sku.toLowerCase().includes(term)
      const matchesCategory = categoryFilter === "all" || product.category.id === categoryFilter
      const matchesStatus = statusFilter === "all" || product.status === statusFilter
      return matchesTerm && matchesCategory && matchesStatus
    })
  }, [search, categoryFilter, statusFilter])

  function openCreateDialog() {
    setEditingProduct(null)
    setForm(EMPTY_FORM)
    setDialogOpen(true)
  }

  function openEditDialog(product: Product) {
    setEditingProduct(product)
    setForm({
      name: product.name,
      sku: product.sku,
      categoryId: product.category.id,
      unit: product.unit,
      price: String(product.price),
      costPrice: String(product.costPrice),
      stockQty: String(product.stockQty),
      description: product.description,
      active: product.status === "active",
    })
    setDialogOpen(true)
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
            {MOCK_CATS.map((cat) => (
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
            <Skeleton key={i} className="h-64 w-full" />
          ))}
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
                  <Badge className={product.status === "active" ? "bg-green-500/10 text-green-600 border border-green-500/30" : "bg-red-500/10 text-red-600 border border-red-500/30"}>
                    {product.status === "active" ? "Đang bán" : "Ngừng bán"}
                  </Badge>
                </div>
                <div>
                  <p className="text-lg font-bold">{formatVND(product.price)}</p>
                  <p className="text-xs text-muted-foreground">Giá nhập: {formatVND(product.costPrice)}</p>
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
                    <DropdownMenuItem onClick={() => openEditDialog(product)}>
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
                  <TableHead>Giá nhập</TableHead>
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
                    <TableCell className="text-muted-foreground">{formatVND(product.costPrice)}</TableCell>
                    <TableCell className={stockClass(product.stockQty)}>{product.stockQty}</TableCell>
                    <TableCell>{product.unit}</TableCell>
                    <TableCell>
                      <Badge className={product.status === "active" ? "bg-green-500/10 text-green-600 border border-green-500/30" : "bg-red-500/10 text-red-600 border border-red-500/30"}>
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
                          <DropdownMenuItem onClick={() => openEditDialog(product)}>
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
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingProduct ? "Sửa sản phẩm" : "Thêm sản phẩm"}</DialogTitle>
            <DialogDescription>
              {editingProduct ? "Cập nhật thông tin sản phẩm." : "Nhập thông tin để tạo sản phẩm mới."}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 sm:grid-cols-[35%_1fr]">
            <div className="group relative aspect-square overflow-hidden rounded-md border">
              <img src={PLACEHOLDER_IMG} alt="Preview" className="size-full object-cover" />
              <div className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition-opacity group-hover:opacity-100">
                <Button type="button" size="sm" variant="secondary">Chọn ảnh</Button>
              </div>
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
                      {MOCK_CATS.map((cat) => (
                        <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label>Đơn vị*</Label>
                  <Select value={form.unit} onValueChange={(value) => setForm((f) => ({ ...f, unit: value as ProductUnit }))}>
                    <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {UNITS.map((unit) => (
                        <SelectItem key={unit} value={unit}>{unit}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-2">
                  <Label htmlFor="p-price">Giá bán*</Label>
                  <Input id="p-price" type="number" value={form.price} onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))} />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="p-cost">Giá nhập*</Label>
                  <Input id="p-cost" type="number" value={form.costPrice} onChange={(e) => setForm((f) => ({ ...f, costPrice: e.target.value }))} />
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="p-stock">Tồn kho</Label>
                <Input id="p-stock" type="number" value={form.stockQty} onChange={(e) => setForm((f) => ({ ...f, stockQty: e.target.value }))} />
              </div>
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
            <Button onClick={() => setDialogOpen(false)}>Lưu</Button>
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
            <AlertDialogAction onClick={() => setDeleteTarget(null)}>Xóa</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
