import { useMemo, useState } from "react"
import { AlertTriangle } from "lucide-react"
import { useNavigate } from "react-router-dom"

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
  normal: "bg-green-500/10 text-green-600 border border-green-500/30",
  expiring_soon: "bg-amber-500/10 text-amber-600 border border-amber-500/30",
  expired: "bg-red-500/10 text-red-600 border border-red-500/30",
}

function remainingClass(status: BatchStatus) {
  if (status === "expired") return "text-red-600 font-medium"
  if (status === "expiring_soon") return "text-amber-600 font-medium"
  return "text-green-600 font-medium"
}

type FilterTab = "all" | "expiring_soon" | "expired"

export default function BatchManagementPage() {
  const navigate = useNavigate()
  const [tab, setTab] = useState<FilterTab>("all")
  const [viewTarget, setViewTarget] = useState<Batch | null>(null)

  const expiredCount = MOCK_BATCHES.filter((b) => b.batchStatus === "expired").length
  const expiringCount = MOCK_BATCHES.filter((b) => b.batchStatus === "expiring_soon").length

  const filteredBatches = useMemo(
    () => (tab === "all" ? MOCK_BATCHES : MOCK_BATCHES.filter((b) => b.batchStatus === tab)),
    [tab]
  )

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold tracking-tight">Quản lý lô hàng</h1>

      {expiredCount > 0 && (
        <button
          type="button"
          onClick={() => setTab("expired")}
          className="flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-left text-sm text-red-700"
        >
          <AlertTriangle className="size-4" />
          {expiredCount} lô hàng đã hết hạn
        </button>
      )}
      {expiringCount > 0 && (
        <button
          type="button"
          onClick={() => setTab("expiring_soon")}
          className="flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-left text-sm text-amber-700"
        >
          <AlertTriangle className="size-4" />
          {expiringCount} lô hàng sắp hết hạn
        </button>
      )}

      <div className="inline-flex w-fit rounded-md border p-1">
        {([
          { value: "all", label: "Tất cả" },
          { value: "expiring_soon", label: "Sắp hết hạn" },
          { value: "expired", label: "Đã hết hạn" },
        ] as { value: FilterTab; label: string }[]).map((opt) => (
          <Button key={opt.value} type="button" size="sm" variant={tab === opt.value ? "default" : "ghost"} onClick={() => setTab(opt.value)}>
            {opt.label}
          </Button>
        ))}
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Số lô</TableHead>
                <TableHead>Ảnh</TableHead>
                <TableHead>Tên SP</TableHead>
                <TableHead>Danh mục</TableHead>
                <TableHead>SL</TableHead>
                <TableHead>ĐV</TableHead>
                <TableHead>Ngày SX</TableHead>
                <TableHead>Ngày HSD</TableHead>
                <TableHead>Còn lại</TableHead>
                <TableHead>NCC</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredBatches.map((batch) => (
                <TableRow key={batch.id}>
                  <TableCell className="font-medium">{batch.batchNumber}</TableCell>
                  <TableCell><img src={batch.productImage} alt={batch.productName} className="size-8 rounded object-cover" /></TableCell>
                  <TableCell>{batch.productName}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{batch.category}</Badge>
                  </TableCell>
                  <TableCell>{batch.quantity}</TableCell>
                  <TableCell>{batch.unit}</TableCell>
                  <TableCell className="text-muted-foreground">{formatDate(batch.manufacturingDate)}</TableCell>
                  <TableCell className="text-muted-foreground">{formatDate(batch.expiryDate)}</TableCell>
                  <TableCell className={remainingClass(batch.batchStatus)}>
                    {batch.daysUntilExpiry < 0 ? `${batch.daysUntilExpiry} ngày` : `${batch.daysUntilExpiry} ngày`}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{batch.supplierName}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="sm" onClick={() => setViewTarget(batch)}>Xem</Button>
                      {batch.batchStatus === "expired" && (
                        <Button variant="ghost" size="sm" onClick={() => navigate(ROUTES.STAFF.damagedGoods)}>Tạo phiếu hủy</Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Sheet open={!!viewTarget} onOpenChange={(open) => !open && setViewTarget(null)}>
        <SheetContent>
          {viewTarget && (
            <>
              <SheetHeader>
                <SheetTitle>{viewTarget.batchNumber}</SheetTitle>
                <SheetDescription>{viewTarget.productName}</SheetDescription>
              </SheetHeader>
              <div className="flex flex-col gap-2 px-4 text-sm">
                <div className="flex justify-between"><span className="text-muted-foreground">Danh mục</span><span>{viewTarget.category}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Số lượng</span><span>{viewTarget.quantity} {viewTarget.unit}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Ngày sản xuất</span><span>{formatDate(viewTarget.manufacturingDate)}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Ngày hết hạn</span><span>{formatDate(viewTarget.expiryDate)}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Trạng thái</span><Badge className={STATUS_BADGE_CLASS[viewTarget.batchStatus]}>{STATUS_LABEL[viewTarget.batchStatus]}</Badge></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Nhà cung cấp</span><span>{viewTarget.supplierName}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Phiếu nhập</span><span>{viewTarget.receiptCode}</span></div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  )
}
