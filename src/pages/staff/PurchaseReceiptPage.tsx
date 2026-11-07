import { useEffect, useMemo, useState } from "react"
import { Plus, Trash2 } from "lucide-react"

import { getApiErrorMessage } from "@/lib/apiError"
import { STATUS_TONE_CLASS } from "@/lib/statusStyles"
import { supplierApiService } from "@/services/supplierApiService"
import type { ApiSupplier } from "@/types"
import { DatePicker } from "@/components/common/DatePicker"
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
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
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
interface ReceiptItem {
  productId: string
  productName: string
  qty: number
  unit: string
  unitPrice: number
  totalPrice: number
  expiryDate: string | null
  batchNumber: string
}
type ReceiptStatus = "draft" | "received" | "cancelled"
interface PurchaseReceipt {
  id: string
  receiptCode: string
  supplierId: string
  supplierName: string
  items: ReceiptItem[]
  totalAmount: number
  status: ReceiptStatus
  note: string
  createdBy: string
  createdAt: string
  receivedAt: string | null
}

const formatVND = (n: number) => n.toLocaleString("vi-VN") + " ₫"
const formatDate = (s: string) => new Date(s).toLocaleDateString("vi-VN")

// ─── MOCK DATA ───
// Receipts below are still mock (stock-in wiring is out of scope); their supplierId/supplierName are
// placeholders. The supplier picker itself uses real suppliers from `/api/suppliers`.
const MOCK_RECEIPTS: PurchaseReceipt[] = [
  {
    id: "1", receiptCode: "PN-001", supplierId: "1", supplierName: "Cty TNHH Predma",
    items: [{ productId: "1", productName: "Bột mì số 8", qty: 50, unit: "kg", unitPrice: 38000, totalPrice: 1900000, expiryDate: "2027-06-30", batchNumber: "LOT-BM-001" }],
    totalAmount: 1900000, status: "received", note: "", createdBy: "Staff A", createdAt: "2026-10-01", receivedAt: "2026-10-01",
  },
  {
    id: "2", receiptCode: "PN-002", supplierId: "2", supplierName: "Cty CP Anchor VN",
    items: [{ productId: "3", productName: "Bơ Anchor 1kg", qty: 20, unit: "hộp", unitPrice: 150000, totalPrice: 3000000, expiryDate: "2026-12-31", batchNumber: "LOT-BO-001" }],
    totalAmount: 3000000, status: "draft", note: "Kiểm tra trước khi nhận", createdBy: "Staff B", createdAt: "2026-10-07", receivedAt: null,
  },
]
// TODO: useQuery(['purchase-receipts', status], ...)

const STATUS_TABS: { value: ReceiptStatus | "all"; label: string }[] = [
  { value: "all", label: "Tất cả" },
  { value: "draft", label: "Nháp" },
  { value: "received", label: "Đã nhận" },
  { value: "cancelled", label: "Đã hủy" },
]
const STATUS_BADGE_CLASS: Record<ReceiptStatus, string> = {
  draft: STATUS_TONE_CLASS.warning,
  received: STATUS_TONE_CLASS.success,
  cancelled: STATUS_TONE_CLASS.danger,
}
const STATUS_LABEL: Record<ReceiptStatus, string> = { draft: "Nháp", received: "Đã nhận", cancelled: "Đã hủy" }

interface DraftRow { productName: string; qty: string; unit: string; unitPrice: string; expiryDate: string; batchNumber: string }
const EMPTY_ROW: DraftRow = { productName: "", qty: "", unit: "", unitPrice: "", expiryDate: "", batchNumber: "" }

export default function PurchaseReceiptPage() {
  const [statusTab, setStatusTab] = useState<ReceiptStatus | "all">("all")
  const [viewTarget, setViewTarget] = useState<PurchaseReceipt | null>(null)
  const [receiveTarget, setReceiveTarget] = useState<PurchaseReceipt | null>(null)
  const [cancelTarget, setCancelTarget] = useState<PurchaseReceipt | null>(null)

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingReceipt, setEditingReceipt] = useState<PurchaseReceipt | null>(null)
  const [suppliers, setSuppliers] = useState<ApiSupplier[]>([])
  const [suppliersError, setSuppliersError] = useState<string | null>(null)
  const [supplierId, setSupplierId] = useState("")

  useEffect(() => {
    // Backend page size is unbounded for this lookup in practice; 200 covers a dropdown.
    supplierApiService
      .list({ page: 0, size: 200, sort: "supplierName,asc" })
      .then((page) => setSuppliers(page.content))
      .catch((e) => setSuppliersError(getApiErrorMessage(e, "Không tải được danh sách nhà cung cấp.")))
  }, [])
  const [note, setNote] = useState("")
  const [rows, setRows] = useState<DraftRow[]>([EMPTY_ROW])

  const filteredReceipts = useMemo(
    () => (statusTab === "all" ? MOCK_RECEIPTS : MOCK_RECEIPTS.filter((r) => r.status === statusTab)),
    [statusTab]
  )

  const draftTotal = rows.reduce((sum, row) => sum + (Number(row.qty) || 0) * (Number(row.unitPrice) || 0), 0)

  function updateRow(index: number, patch: Partial<DraftRow>) {
    setRows((current) => current.map((row, i) => (i === index ? { ...row, ...patch } : row)))
  }
  function addRow() {
    setRows((current) => [...current, EMPTY_ROW])
  }
  function removeRow(index: number) {
    setRows((current) => current.filter((_, i) => i !== index))
  }

  function openCreateDialog() {
    setEditingReceipt(null)
    setSupplierId(suppliers[0]?.supplierId ?? "")
    setNote("")
    setRows([EMPTY_ROW])
    setDialogOpen(true)
  }

  function openEditDialog(receipt: PurchaseReceipt) {
    setEditingReceipt(receipt)
    // Mock receipts carry placeholder ids, so fall back to matching the supplier by name.
    const match =
      suppliers.find((s) => s.supplierId === receipt.supplierId) ??
      suppliers.find((s) => s.supplierName === receipt.supplierName)
    setSupplierId(match?.supplierId ?? "")
    setNote(receipt.note)
    setRows(
      receipt.items.map((item) => ({
        productName: item.productName,
        qty: String(item.qty),
        unit: item.unit,
        unitPrice: String(item.unitPrice),
        expiryDate: item.expiryDate ?? "",
        batchNumber: item.batchNumber,
      }))
    )
    setDialogOpen(true)
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Phiếu nhập hàng</h1>
        <Button onClick={openCreateDialog}>Tạo phiếu nhập</Button>
      </div>

      <Tabs value={statusTab} onValueChange={(v) => setStatusTab(v as ReceiptStatus | "all")}>
        <TabsList>
          {STATUS_TABS.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value}>{tab.label}</TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mã phiếu</TableHead>
                <TableHead>Nhà cung cấp</TableHead>
                <TableHead>Tổng tiền</TableHead>
                <TableHead>Số MH</TableHead>
                <TableHead>TT</TableHead>
                <TableHead>Người tạo</TableHead>
                <TableHead>Ngày</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredReceipts.map((receipt) => (
                <TableRow key={receipt.id}>
                  <TableCell className="font-medium">{receipt.receiptCode}</TableCell>
                  <TableCell>{receipt.supplierName}</TableCell>
                  <TableCell>{formatVND(receipt.totalAmount)}</TableCell>
                  <TableCell>{receipt.items.length}</TableCell>
                  <TableCell>
                    <Badge className={STATUS_BADGE_CLASS[receipt.status]}>{STATUS_LABEL[receipt.status]}</Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{receipt.createdBy}</TableCell>
                  <TableCell className="text-muted-foreground">{formatDate(receipt.createdAt)}</TableCell>
                  <TableCell className="text-right">
                    {receipt.status === "draft" ? (
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => openEditDialog(receipt)}>Sửa</Button>
                        <Button variant="ghost" size="sm" onClick={() => setReceiveTarget(receipt)}>Đã nhận hàng</Button>
                        <Button variant="ghost" size="sm" onClick={() => setCancelTarget(receipt)}>Hủy</Button>
                      </div>
                    ) : (
                      <Button variant="ghost" size="sm" onClick={() => setViewTarget(receipt)}>Xem</Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Sheet open={!!viewTarget} onOpenChange={(open) => !open && setViewTarget(null)}>
        <SheetContent className="sm:max-w-[520px]">
          {viewTarget && (
            <>
              <SheetHeader>
                <SheetTitle>{viewTarget.receiptCode}</SheetTitle>
                <SheetDescription>{viewTarget.supplierName} · {formatDate(viewTarget.createdAt)}</SheetDescription>
              </SheetHeader>
              <div className="flex flex-col gap-3 px-4">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Tên</TableHead>
                      <TableHead>SL</TableHead>
                      <TableHead>ĐV</TableHead>
                      <TableHead>Đơn giá</TableHead>
                      <TableHead>Thành tiền</TableHead>
                      <TableHead>HSD</TableHead>
                      <TableHead>Số lô</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {viewTarget.items.map((item, i) => (
                      <TableRow key={i}>
                        <TableCell className="font-medium">{item.productName}</TableCell>
                        <TableCell>{item.qty}</TableCell>
                        <TableCell>{item.unit}</TableCell>
                        <TableCell>{formatVND(item.unitPrice)}</TableCell>
                        <TableCell>{formatVND(item.totalPrice)}</TableCell>
                        <TableCell className="text-muted-foreground">{item.expiryDate ? formatDate(item.expiryDate) : "—"}</TableCell>
                        <TableCell className="text-muted-foreground">{item.batchNumber}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                <div className="flex justify-between border-t pt-3 text-base font-bold">
                  <span>Tổng cộng</span>
                  <span>{formatVND(viewTarget.totalAmount)}</span>
                </div>
                {viewTarget.note && <p className="text-sm text-muted-foreground italic">{viewTarget.note}</p>}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      <AlertDialog open={!!receiveTarget} onOpenChange={(open) => !open && setReceiveTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xác nhận đã nhận hàng cho {receiveTarget?.receiptCode}?</AlertDialogTitle>
            <AlertDialogDescription>Tồn kho sẽ được cập nhật theo các mặt hàng trong phiếu.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction onClick={() => setReceiveTarget(null)}>Xác nhận</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!cancelTarget} onOpenChange={(open) => !open && setCancelTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hủy phiếu {cancelTarget?.receiptCode}?</AlertDialogTitle>
            <AlertDialogDescription>Phiếu sẽ chuyển sang trạng thái đã hủy.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Đóng</AlertDialogCancel>
            <AlertDialogAction onClick={() => setCancelTarget(null)}>Xác nhận hủy</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="flex max-h-[85vh] w-auto max-w-[95vw] flex-col sm:max-w-5xl">
          <DialogHeader>
            <DialogTitle>{editingReceipt ? "Sửa phiếu nhập" : "Tạo phiếu nhập"}</DialogTitle>
            <DialogDescription>Nhập thông tin phiếu nhập hàng từ nhà cung cấp.</DialogDescription>
          </DialogHeader>
          <div className="grid min-h-0 flex-1 gap-4 overflow-y-auto pr-1">
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-2">
                <Label>Nhà cung cấp*</Label>
                <Select value={supplierId} onValueChange={setSupplierId}>
                  <SelectTrigger className="w-full"><SelectValue placeholder="Chọn nhà cung cấp" /></SelectTrigger>
                  <SelectContent>
                    {suppliers.map((s) => (
                      <SelectItem key={s.supplierId} value={s.supplierId}>{s.supplierName}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {suppliersError && <p className="text-xs text-destructive">{suppliersError}</p>}
              </div>
              <div className="grid gap-2">
                <Label htmlFor="pr-note">Ghi chú</Label>
                <Textarea id="pr-note" className="min-h-9" value={note} onChange={(e) => setNote(e.target.value)} />
              </div>
            </div>

            <div className="rounded-md border">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="min-w-[160px]">Tên SP*</TableHead>
                      <TableHead className="min-w-[90px]">SL*</TableHead>
                      <TableHead className="min-w-[90px]">ĐV*</TableHead>
                      <TableHead className="min-w-[120px]">Đơn giá*</TableHead>
                      <TableHead className="min-w-[150px]">Ngày HSD</TableHead>
                      <TableHead className="min-w-[120px]">Số lô</TableHead>
                      <TableHead className="min-w-[120px]">Thành tiền</TableHead>
                      <TableHead />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map((row, index) => (
                      <TableRow key={index}>
                        <TableCell><Input value={row.productName} onChange={(e) => updateRow(index, { productName: e.target.value })} /></TableCell>
                        <TableCell><Input type="number" className="w-20" value={row.qty} onChange={(e) => updateRow(index, { qty: e.target.value })} /></TableCell>
                        <TableCell><Input className="w-20" value={row.unit} onChange={(e) => updateRow(index, { unit: e.target.value })} /></TableCell>
                        <TableCell><Input type="number" className="w-28" value={row.unitPrice} onChange={(e) => updateRow(index, { unitPrice: e.target.value })} /></TableCell>
                        <TableCell><DatePicker className="w-36" value={row.expiryDate} onChange={(v) => updateRow(index, { expiryDate: v })} /></TableCell>
                        <TableCell><Input className="w-28" value={row.batchNumber} onChange={(e) => updateRow(index, { batchNumber: e.target.value })} /></TableCell>
                        <TableCell className="whitespace-nowrap text-muted-foreground">{formatVND((Number(row.qty) || 0) * (Number(row.unitPrice) || 0))}</TableCell>
                        <TableCell>
                          <Button type="button" variant="ghost" size="icon-sm" onClick={() => removeRow(index)} disabled={rows.length === 1}>
                            <Trash2 className="size-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <div className="flex items-center justify-between border-t p-3">
                <Button type="button" variant="outline" size="sm" onClick={addRow}>
                  <Plus className="size-4" /> Thêm dòng
                </Button>
                <p className="text-sm font-semibold">Tổng cộng: {formatVND(draftTotal)}</p>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Hủy</Button>
            <Button onClick={() => setDialogOpen(false)}>Lưu nháp</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
