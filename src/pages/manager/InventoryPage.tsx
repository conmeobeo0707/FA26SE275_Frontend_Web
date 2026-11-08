import { useEffect, useMemo, useState } from "react"
import { AlertTriangle, Search } from "lucide-react"
import { useInventoryProducts } from "@/hooks/useInventoryProducts"
import { productApiService } from "@/services/productApiService"
import { inventoryService } from "@/services/inventoryService"
import type { ApiStockLot } from "@/types"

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

type StockStatus = "normal" | "low" | "out"
const formatDate = (s: string) => new Date(s).toLocaleDateString("vi-VN")

const STOCK_BADGE_CLASS: Record<StockStatus, string> = {
  normal: "bg-green-500/10 text-green-600 border border-green-500/30",
  low: "bg-amber-500/10 text-amber-600 border border-amber-500/30",
  out: "bg-red-500/10 text-red-600 border border-red-500/30",
}
const STOCK_LABEL: Record<StockStatus, string> = {
  normal: "Bình thường",
  low: "Sắp hết",
  out: "Hết hàng",
}

function stockTextClass(item: InventoryItem) {
  if (item.currentStock === 0) return "text-red-600 font-medium"
  if (item.currentStock <= item.minStock) return "text-amber-600 font-medium"
  return "text-green-600 font-medium"
}

type CategoryFilter = string | "all"
type StatusFilter = StockStatus | "all"

export default function InventoryPage() {
  const { items, isLoading, error } = useInventoryProducts()
  const [search, setSearch] = useState("")
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("all")
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all")
  const [isSendingAlert, setIsSendingAlert] = useState(false)
  const [alertMessage, setAlertMessage] = useState<string | null>(null)
  const [expiringLots, setExpiringLots] = useState<ApiStockLot[]>([])
  const [expiringError, setExpiringError] = useState<string | null>(null)

  useEffect(() => {
    inventoryService.expiringLots(30).then(setExpiringLots).catch(() => setExpiringError("Không thể tải cảnh báo hạn sử dụng."))
  }, [])

  const outCount = items.filter((item) => item.stockStatus === "out").length
  const lowCount = items.filter((item) => item.stockStatus === "low").length
  const normalCount = items.filter((item) => item.stockStatus === "normal").length
  const categories = Array.from(new Set(items.map((item) => item.category)))

  const filteredItems = useMemo(() => {
    const term = search.trim().toLowerCase()
    return items.filter((item) => {
      const matchesTerm =
        !term || item.productName.toLowerCase().includes(term) || item.sku.toLowerCase().includes(term)
      const matchesCategory = categoryFilter === "all" || item.category === categoryFilter
      const matchesStatus = statusFilter === "all" || item.stockStatus === statusFilter
      return matchesTerm && matchesCategory && matchesStatus
    })
  }, [items, search, categoryFilter, statusFilter])

  async function sendLowStockAlerts() {
    setIsSendingAlert(true)
    setAlertMessage(null)
    try {
      const summary = await productApiService.sendLowStockAlerts()
      setAlertMessage(`Đã gửi ${summary.notificationsSent} thông báo cho ${summary.lowStockProducts} sản phẩm sắp hết.`)
    } catch {
      setAlertMessage("Không thể gửi cảnh báo tồn kho. Vui lòng thử lại.")
    } finally {
      setIsSendingAlert(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Quản lý tồn kho</h1>
        <Button variant="outline" onClick={sendLowStockAlerts} disabled={isSendingAlert || lowCount === 0}>
          {isSendingAlert ? "Đang gửi…" : "Gửi cảnh báo hết hàng"}
        </Button>
      </div>

      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {alertMessage && <p role="status" className="text-sm text-muted-foreground">{alertMessage}</p>}

      {outCount > 0 && (
        <button
          type="button"
          onClick={() => setStatusFilter("out")}
          className="flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-left text-sm text-red-700"
        >
          <AlertTriangle className="size-4" />
          {outCount} sản phẩm đã hết hàng
        </button>
      )}
      {lowCount > 0 && (
        <button
          type="button"
          onClick={() => setStatusFilter("low")}
          className="flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-left text-sm text-amber-700"
        >
          <AlertTriangle className="size-4" />
          {lowCount} sản phẩm sắp hết
        </button>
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
            {categories.map((cat) => (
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
        <span className="text-green-600">{normalCount} bình thường</span>
        <span className="text-amber-600">{lowCount} sắp hết</span>
        <span className="text-red-600">{outCount} hết hàng</span>
      </div>

      {expiringError && <p role="alert" className="text-sm text-destructive">{expiringError}</p>}
      {expiringLots.length > 0 && <Card><CardContent className="p-0"><div className="border-b p-4 font-medium">Lô hàng sắp hết hạn trong 30 ngày</div><Table>
        <TableHeader><TableRow><TableHead>Sản phẩm</TableHead><TableHead>Mã lô</TableHead><TableHead>Số lượng còn</TableHead><TableHead>Hạn sử dụng</TableHead></TableRow></TableHeader>
        <TableBody>{expiringLots.map((lot) => <TableRow key={lot.lotId}><TableCell>{items.find((item) => item.id === lot.productId)?.productName ?? lot.productId}</TableCell><TableCell>{lot.lotCode}</TableCell><TableCell>{lot.currentQuantity}</TableCell><TableCell className="text-amber-600">{lot.expiryDate ? new Date(lot.expiryDate).toLocaleDateString("vi-VN") : "—"}</TableCell></TableRow>)}</TableBody>
      </Table></CardContent></Card>}

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <p className="py-12 text-center text-sm text-muted-foreground">Đang tải tồn kho…</p>
          ) : filteredItems.length === 0 ? (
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
                    <TableCell>
                      <img src={item.productImage} alt={item.productName} className="size-8 rounded object-cover" />
                    </TableCell>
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
