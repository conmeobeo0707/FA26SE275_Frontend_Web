import { useMemo, useState } from "react"
import { Plus, Trash2 } from "lucide-react"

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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { STATUS_TONE_CLASS } from "@/lib/statusStyles"

// ─── INTERFACES (same as Manager DamagedGoodsPage) ───
interface DamagedItem { productName: string; productImage: string; qty: number; unit: string; reason: string; estimatedValue: number }
type VoucherType = "expired" | "damaged" | "lost"
type VoucherStatus = "pending" | "approved" | "cancelled"
interface DamagedVoucher {
  id: string
  voucherCode: string
  type: VoucherType
  items: DamagedItem[]
  totalValue: number
  status: VoucherStatus
  createdBy: string
  createdAt: string
  note: string
}

const PLACEHOLDER_IMG = "https://placehold.co/48x48/f5e6d3/8b4513?text=P"
const formatVND = (n: number) => n.toLocaleString("vi-VN") + " ₫"
const formatDate = (s: string) => new Date(s).toLocaleDateString("vi-VN")

// ─── MOCK DATA ───
const MOCK_DAMAGED: DamagedVoucher[] = [
  { id: "1", voucherCode: "HH-001", type: "expired", items: [{ productName: "Bơ Anchor", productImage: PLACEHOLDER_IMG, qty: 2, unit: "hộp", reason: "Hết hạn", estimatedValue: 360000 }], totalValue: 360000, status: "approved", createdBy: "Staff A", createdAt: "2026-10-05", note: "Lô tháng 7" },
  { id: "2", voucherCode: "HH-002", type: "damaged", items: [{ productName: "Khuôn bánh", productImage: PLACEHOLDER_IMG, qty: 3, unit: "cái", reason: "Vỡ khi vận chuyển", estimatedValue: 360000 }], totalValue: 360000, status: "pending", createdBy: "Staff B", createdAt: "2026-10-07", note: "" },
  { id: "3", voucherCode: "HH-003", type: "lost", items: [{ productName: "Vani liquid", productImage: PLACEHOLDER_IMG, qty: 5, unit: "chai", reason: "Không rõ nguyên nhân", estimatedValue: 175000 }], totalValue: 175000, status: "pending", createdBy: "Staff A", createdAt: "2026-10-08", note: "Phát hiện khi kiểm kê" },
  { id: "4", voucherCode: "HH-004", type: "expired", items: [{ productName: "Đường cát trắng", productImage: PLACEHOLDER_IMG, qty: 1, unit: "kg", reason: "Hết hạn", estimatedValue: 28000 }], totalValue: 28000, status: "cancelled", createdBy: "Staff A", createdAt: "2026-09-28", note: "" },
]
// TODO: useQuery(['staff-damaged-goods', { type }], ...)

const TYPE_LABEL: Record<VoucherType, string> = { expired: "Hết hạn", damaged: "Hàng hỏng", lost: "Thất thoát" }
const TYPE_BADGE_CLASS: Record<VoucherType, string> = {
  expired: STATUS_TONE_CLASS.warning,
  damaged: STATUS_TONE_CLASS.danger,
  lost: STATUS_TONE_CLASS.active,
}
const STATUS_LABEL: Record<VoucherStatus, string> = { pending: "Chờ duyệt", approved: "Đã duyệt", cancelled: "Đã từ chối" }
const STATUS_BADGE_CLASS: Record<VoucherStatus, string> = {
  pending: STATUS_TONE_CLASS.warning,
  approved: STATUS_TONE_CLASS.success,
  cancelled: STATUS_TONE_CLASS.danger,
}

type TypeFilter = VoucherType | "all"

interface DraftItemRow { productName: string; qty: string; unit: string; reason: string; estimatedValue: string }
const EMPTY_ROW: DraftItemRow = { productName: "", qty: "", unit: "", reason: "", estimatedValue: "" }

export default function StaffDamagedGoodsPage() {
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all")
  const [viewTarget, setViewTarget] = useState<DamagedVoucher | null>(null)

  const [createOpen, setCreateOpen] = useState(false)
  const [voucherType, setVoucherType] = useState<VoucherType>("expired")
  const [note, setNote] = useState("")
  const [rows, setRows] = useState<DraftItemRow[]>([EMPTY_ROW])

  const filteredVouchers = useMemo(
    () => (typeFilter === "all" ? MOCK_DAMAGED : MOCK_DAMAGED.filter((v) => v.type === typeFilter)),
    [typeFilter]
  )

  const draftTotal = rows.reduce((sum, row) => sum + (Number(row.estimatedValue) || 0), 0)

  function updateRow(index: number, patch: Partial<DraftItemRow>) {
    setRows((current) => current.map((row, i) => (i === index ? { ...row, ...patch } : row)))
  }
  function addRow() {
    setRows((current) => [...current, EMPTY_ROW])
  }
  function removeRow(index: number) {
    setRows((current) => current.filter((_, i) => i !== index))
  }
  function openCreateDialog() {
    setVoucherType("expired")
    setNote("")
    setRows([EMPTY_ROW])
    setCreateOpen(true)
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Hàng hủy / Thất thoát</h1>
        <Button onClick={openCreateDialog}>Tạo phiếu xuất hủy</Button>
      </div>

      <Select value={typeFilter} onValueChange={(v) => setTypeFilter(v as TypeFilter)}>
        <SelectTrigger className="w-full sm:w-44"><SelectValue placeholder="Loại" /></SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Tất cả loại</SelectItem>
          <SelectItem value="expired">Hết hạn</SelectItem>
          <SelectItem value="damaged">Hàng hỏng</SelectItem>
          <SelectItem value="lost">Thất thoát</SelectItem>
        </SelectContent>
      </Select>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mã</TableHead>
                <TableHead>Loại</TableHead>
                <TableHead>Giá trị</TableHead>
                <TableHead>MH</TableHead>
                <TableHead>TT</TableHead>
                <TableHead>Ngày</TableHead>
                <TableHead className="text-right">Xem</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredVouchers.map((voucher) => (
                <TableRow key={voucher.id}>
                  <TableCell className="font-medium">{voucher.voucherCode}</TableCell>
                  <TableCell>
                    <Badge className={TYPE_BADGE_CLASS[voucher.type]}>{TYPE_LABEL[voucher.type]}</Badge>
                  </TableCell>
                  <TableCell>{formatVND(voucher.totalValue)}</TableCell>
                  <TableCell>{voucher.items.length}</TableCell>
                  <TableCell>
                    <Badge className={STATUS_BADGE_CLASS[voucher.status]}>{STATUS_LABEL[voucher.status]}</Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{formatDate(voucher.createdAt)}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="sm" onClick={() => setViewTarget(voucher)}>Xem</Button>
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
                <SheetTitle>{viewTarget.voucherCode}</SheetTitle>
                <SheetDescription>{formatDate(viewTarget.createdAt)}</SheetDescription>
              </SheetHeader>
              <div className="flex flex-col gap-3 px-4">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Ảnh</TableHead>
                      <TableHead>Tên</TableHead>
                      <TableHead>SL</TableHead>
                      <TableHead>Lý do</TableHead>
                      <TableHead className="text-right">Giá trị</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {viewTarget.items.map((item, i) => (
                      <TableRow key={i}>
                        <TableCell><img src={item.productImage} alt={item.productName} className="size-10 rounded object-cover" /></TableCell>
                        <TableCell className="font-medium">{item.productName}</TableCell>
                        <TableCell>{item.qty} {item.unit}</TableCell>
                        <TableCell className="text-muted-foreground">{item.reason}</TableCell>
                        <TableCell className="text-right">{formatVND(item.estimatedValue)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                {viewTarget.note && <p className="text-sm text-muted-foreground italic">{viewTarget.note}</p>}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="flex max-h-[85vh] w-auto max-w-[95vw] flex-col sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle>Tạo phiếu xuất hủy</DialogTitle>
            <DialogDescription>Khai báo hàng hết hạn, hư hỏng hoặc thất thoát.</DialogDescription>
          </DialogHeader>
          <div className="grid min-h-0 flex-1 gap-4 overflow-y-auto pr-1">
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-2">
                <Label>Loại*</Label>
                <Select value={voucherType} onValueChange={(v) => setVoucherType(v as VoucherType)}>
                  <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="expired">Hết hạn</SelectItem>
                    <SelectItem value="damaged">Hàng hỏng</SelectItem>
                    <SelectItem value="lost">Thất thoát</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="sdg-note">Ghi chú</Label>
                <Input id="sdg-note" value={note} onChange={(e) => setNote(e.target.value)} />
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
                      <TableHead className="min-w-[160px]">Lý do*</TableHead>
                      <TableHead className="min-w-[140px]">Giá trị ước tính</TableHead>
                      <TableHead />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map((row, index) => (
                      <TableRow key={index}>
                        <TableCell><Input value={row.productName} onChange={(e) => updateRow(index, { productName: e.target.value })} /></TableCell>
                        <TableCell><Input type="number" className="w-20" value={row.qty} onChange={(e) => updateRow(index, { qty: e.target.value })} /></TableCell>
                        <TableCell><Input className="w-20" value={row.unit} onChange={(e) => updateRow(index, { unit: e.target.value })} /></TableCell>
                        <TableCell><Input value={row.reason} onChange={(e) => updateRow(index, { reason: e.target.value })} /></TableCell>
                        <TableCell><Input type="number" className="w-32" value={row.estimatedValue} onChange={(e) => updateRow(index, { estimatedValue: e.target.value })} /></TableCell>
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
                <p className="text-sm font-semibold">Tổng giá trị: {formatVND(draftTotal)}</p>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Hủy</Button>
            <Button onClick={() => setCreateOpen(false)}>Tạo phiếu</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
