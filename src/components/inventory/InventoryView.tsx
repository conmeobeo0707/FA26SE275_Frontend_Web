import { useEffect, useMemo, useState } from "react"
import { AlertTriangle, ClipboardList, Search } from "lucide-react"
import { useNavigate } from "react-router-dom"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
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
import { inventoryService } from "@/services/inventoryService"
import { productApiService } from "@/services/productApiService"
import { formatDate, formatDateTime } from "@/lib/format"
import { STATUS_TONE_CLASS } from "@/lib/statusStyles"
import type { ApiStockLot } from "@/types"

type StockStatus = "normal" | "low" | "out"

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

interface InventoryViewProps {
  /** Manager can send low-stock alerts and sees the expiring-lots table; Staff gets a shortcut to create a stocktake session instead. */
  canManage: boolean
}

/** Product inventory list with stock-status filters, backed by `useInventoryProducts`. Shared by the Manager and Staff inventory pages. */
export function InventoryView({ canManage }: InventoryViewProps) {
  const navigate = useNavigate()
  const { items, isLoading, error } = useInventoryProducts()
  const [search, setSearch] = useState("")
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("all")
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all")
  const [isSendingAlert, setIsSendingAlert] = useState(false)
  const [alertMessage, setAlertMessage] = useState<string | null>(null)
  const [expiringLots, setExpiringLots] = useState<ApiStockLot[]>([])
  const [expiringError, setExpiringError] = useState<string | null>(null)

  useEffect(() => {
    if (!canManage) return
    inventoryService.expiringLots(30).then(setExpiringLots).catch(() => setExpiringError("Không thể tải cảnh báo hạn sử dụng."))
  }, [canManage])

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
        <h1 className="text-2xl font-semibold tracking-tight">{canManage ? "Quản lý tồn kho" : "Tồn kho"}</h1>
        {canManage ? (
          <Button variant="outline" onClick={sendLowStockAlerts} disabled={isSendingAlert || lowCount === 0}>
            {isSendingAlert ? "Đang gửi…" : "Gửi cảnh báo hết hàng"}
          </Button>
        ) : (
          <Button onClick={() => navigate(ROUTES.STAFF.inventoryCheck)}>
            <ClipboardList className="size-4" /> Xem phiếu kiểm kê
          </Button>
        )}
      </div>

      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {canManage && alertMessage && <p role="status" className="text-sm text-muted-foreground">{alertMessage}</p>}

      {outCount > 0 && (
        canManage ? (
          <button
            type="button"
            onClick={() => setStatusFilter("out")}
            className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-left text-sm text-destructive"
          >
            <AlertTriangle className="size-4" />
            {outCount} sản phẩm đã hết hàng
          </button>
        ) : (
          <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
            <AlertTriangle className="size-4" />
            {outCount} sản phẩm đã hết hàng
          </div>
        )
      )}
      {lowCount > 0 && (
        canManage ? (
          <button
            type="button"
            onClick={() => setStatusFilter("low")}
            className="flex items-center gap-2 rounded-lg border border-warning/30 bg-warning/10 p-3 text-left text-sm text-warning"
          >
            <AlertTriangle className="size-4" />
            {lowCount} sản phẩm sắp hết
          </button>
        ) : (
          <div className="flex items-center gap-2 rounded-lg border border-warning/30 bg-warning/10 p-3 text-sm text-warning">
            <AlertTriangle className="size-4" />
            {lowCount} sản phẩm sắp hết
          </div>
        )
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
        <span className="text-success">{normalCount} bình thường</span>
        <span className="text-warning">{lowCount} sắp hết</span>
        <span className="text-destructive">{outCount} hết hàng</span>
      </div>

      {canManage && expiringError && <p role="alert" className="text-sm text-destructive">{expiringError}</p>}
      {canManage && expiringLots.length > 0 && <Card><CardContent className="p-0"><div className="border-b p-4 font-medium">Lô hàng sắp hết hạn trong 30 ngày</div><Table>
        <TableHeader><TableRow><TableHead>Sản phẩm</TableHead><TableHead>Mã lô</TableHead><TableHead>Số lượng còn</TableHead><TableHead>Hạn sử dụng</TableHead></TableRow></TableHeader>
        <TableBody>{expiringLots.map((lot) => <TableRow key={lot.lotId}><TableCell>{items.find((item) => item.id === lot.productId)?.productName ?? "Không rõ sản phẩm"}</TableCell><TableCell>{lot.lotCode}</TableCell><TableCell>{lot.currentQuantity}</TableCell><TableCell className="text-warning">{lot.expiryDate ? formatDate(lot.expiryDate) : "—"}</TableCell></TableRow>)}</TableBody>
      </Table></CardContent></Card>}

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <TableRowsSkeleton columns={["avatar", "text", "text", "text", "text", "text", "text", "badge", "text"]} />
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
                  <TableHead className="text-right">Tồn</TableHead>
                  <TableHead className="text-right">Tối thiểu</TableHead>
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
                    <TableCell className={`text-right ${stockTextClass(item)}`}>{item.currentStock}</TableCell>
                    <TableCell className="text-right text-muted-foreground">{item.minStock}</TableCell>
                    <TableCell>{item.unit}</TableCell>
                    <TableCell>
                      <Badge className={STOCK_BADGE_CLASS[item.stockStatus]}>{STOCK_LABEL[item.stockStatus]}</Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{formatDateTime(item.lastUpdated)}</TableCell>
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
