import { useMemo, useState } from "react"
import { AlertTriangle, ClipboardList, Search } from "lucide-react"
import { useNavigate } from "react-router-dom"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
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

// ─── INTERFACES (identical to Manager InventoryPage) ───
type StockStatus = "normal" | "low" | "out"
interface InventoryItem {
  id: string
  productName: string
  productImage: string
  category: string
  sku: string
  currentStock: number
  minStock: number
  unit: string
  lastUpdated: string
  stockStatus: StockStatus
}

const PLACEHOLDER_IMG = "https://placehold.co/40x40/f5e6d3/8b4513?text=P"
const formatDate = (s: string) => new Date(s).toLocaleDateString("vi-VN")

// ─── MOCK DATA ───
const MOCK_INVENTORY: InventoryItem[] = [
  { id: "1", productName: "Bột mì số 8", productImage: PLACEHOLDER_IMG, category: "Bột", sku: "BOT-001", currentStock: 145, minStock: 20, unit: "kg", lastUpdated: "2026-10-07", stockStatus: "normal" },
  { id: "2", productName: "Đường cát trắng", productImage: PLACEHOLDER_IMG, category: "Đường", sku: "DUO-001", currentStock: 3, minStock: 10, unit: "kg", lastUpdated: "2026-10-08", stockStatus: "low" },
  { id: "3", productName: "Bơ Anchor 1kg", productImage: PLACEHOLDER_IMG, category: "Bơ & Sữa", sku: "BO-001", currentStock: 0, minStock: 5, unit: "hộp", lastUpdated: "2026-10-06", stockStatus: "out" },
  { id: "4", productName: "Vani liquid 30ml", productImage: PLACEHOLDER_IMG, category: "Phụ gia", sku: "VAN-001", currentStock: 78, minStock: 10, unit: "chai", lastUpdated: "2026-10-07", stockStatus: "normal" },
  { id: "5", productName: "Khuôn bánh tròn", productImage: PLACEHOLDER_IMG, category: "Dụng cụ", sku: "KHUON-001", currentStock: 7, minStock: 8, unit: "cái", lastUpdated: "2026-10-05", stockStatus: "low" },
]
// TODO: useQuery(['staff-inventory', filters], ...)

const CATEGORIES = Array.from(new Set(MOCK_INVENTORY.map((item) => item.category)))

const STOCK_BADGE_CLASS: Record<StockStatus, string> = {
  normal: "bg-success/10 text-success border border-success/30",
  low: "bg-warning/10 text-warning border border-warning/30",
  out: "bg-destructive/10 text-destructive border border-destructive/30",
}
const STOCK_LABEL: Record<StockStatus, string> = { normal: "Bình thường", low: "Sắp hết", out: "Hết hàng" }

function stockTextClass(item: InventoryItem) {
  if (item.currentStock === 0) return "text-destructive font-medium"
  if (item.currentStock <= item.minStock) return "text-warning font-medium"
  return "text-success font-medium"
}

type CategoryFilter = string | "all"
type StatusFilter = StockStatus | "all"

export default function StaffInventoryPage() {
  const navigate = useNavigate()
  const [search, setSearch] = useState("")
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("all")
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all")

  const outCount = MOCK_INVENTORY.filter((item) => item.stockStatus === "out").length
  const lowCount = MOCK_INVENTORY.filter((item) => item.stockStatus === "low").length
  const normalCount = MOCK_INVENTORY.filter((item) => item.stockStatus === "normal").length

  const filteredItems = useMemo(() => {
    const term = search.trim().toLowerCase()
    return MOCK_INVENTORY.filter((item) => {
      const matchesTerm =
        !term || item.productName.toLowerCase().includes(term) || item.sku.toLowerCase().includes(term)
      const matchesCategory = categoryFilter === "all" || item.category === categoryFilter
      const matchesStatus = statusFilter === "all" || item.stockStatus === statusFilter
      return matchesTerm && matchesCategory && matchesStatus
    })
  }, [search, categoryFilter, statusFilter])

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Tồn kho</h1>
        <Button onClick={() => navigate(ROUTES.STAFF.inventoryCheck)}>
          <ClipboardList className="size-4" /> Tạo phiên kiểm kê
        </Button>
      </div>

      {outCount > 0 && (
        <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          <AlertTriangle className="size-4" />
          {outCount} sản phẩm đã hết hàng
        </div>
      )}
      {lowCount > 0 && (
        <div className="flex items-center gap-2 rounded-lg border border-warning/30 bg-warning/10 p-3 text-sm text-warning">
          <AlertTriangle className="size-4" />
          {lowCount} sản phẩm sắp hết
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Tìm theo tên hoặc SKU..." className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-full sm:w-48"><SelectValue placeholder="Danh mục" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả danh mục</SelectItem>
            {CATEGORIES.map((cat) => (
              <SelectItem key={cat} value={cat}>{cat}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as StatusFilter)}>
          <SelectTrigger className="w-full sm:w-48"><SelectValue placeholder="Trạng thái" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả trạng thái</SelectItem>
            <SelectItem value="normal">Bình thường</SelectItem>
            <SelectItem value="low">Sắp hết</SelectItem>
            <SelectItem value="out">Hết hàng</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex items-center gap-4 text-sm">
        <span className="text-success">{normalCount} bình thường</span>
        <span className="text-warning">{lowCount} sắp hết</span>
        <span className="text-destructive">{outCount} hết hàng</span>
      </div>

      <Card>
        <CardContent className="p-0">
          {filteredItems.length === 0 ? (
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
                  <TableHead>Tồn</TableHead>
                  <TableHead>Tối thiểu</TableHead>
                  <TableHead>ĐV</TableHead>
                  <TableHead>TT</TableHead>
                  <TableHead>Cập nhật</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredItems.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell><img src={item.productImage} alt={item.productName} className="size-8 rounded object-cover" /></TableCell>
                    <TableCell className="font-medium">{item.productName}</TableCell>
                    <TableCell className="text-muted-foreground">{item.sku}</TableCell>
                    <TableCell>{item.category}</TableCell>
                    <TableCell className={stockTextClass(item)}>{item.currentStock}</TableCell>
                    <TableCell className="text-muted-foreground">{item.minStock}</TableCell>
                    <TableCell>{item.unit}</TableCell>
                    <TableCell>
                      <Badge className={STOCK_BADGE_CLASS[item.stockStatus]}>{STOCK_LABEL[item.stockStatus]}</Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{formatDate(item.lastUpdated)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
