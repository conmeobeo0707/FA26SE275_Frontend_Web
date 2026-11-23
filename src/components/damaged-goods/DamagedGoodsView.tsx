import { useMemo, useState } from "react"
import { Plus, Trash2 } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatDate } from "@/lib/format"
import { STATUS_TONE_CLASS } from "@/lib/statusStyles"

// ─── INTERFACES ───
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

// ─── MOCK DATA ───
const MOCK_DAMAGED: DamagedVoucher[] = [
  { id: "1", voucherCode: "HH-001", type: "expired", items: [{ productName: "Bơ Anchor", productImage: PLACEHOLDER_IMG, qty: 2, unit: "hộp", reason: "Hết hạn", estimatedValue: 360000 }], totalValue: 360000, status: "approved", createdBy: "Staff A", createdAt: "2026-10-05", note: "Lô tháng 7" },
  { id: "2", voucherCode: "HH-002", type: "damaged", items: [{ productName: "Khuôn bánh", productImage: PLACEHOLDER_IMG, qty: 3, unit: "cái", reason: "Vỡ khi vận chuyển", estimatedValue: 360000 }], totalValue: 360000, status: "pending", createdBy: "Staff B", createdAt: "2026-10-07", note: "" },
  { id: "3", voucherCode: "HH-003", type: "lost", items: [{ productName: "Vani liquid", productImage: PLACEHOLDER_IMG, qty: 5, unit: "chai", reason: "Không rõ nguyên nhân", estimatedValue: 175000 }], totalValue: 175000, status: "pending", createdBy: "Staff A", createdAt: "2026-10-08", note: "Phát hiện khi kiểm kê" },
  { id: "4", voucherCode: "HH-004", type: "expired", items: [{ productName: "Đường cát trắng", productImage: PLACEHOLDER_IMG, qty: 1, unit: "kg", reason: "Hết hạn", estimatedValue: 28000 }], totalValue: 28000, status: "cancelled", createdBy: "Staff A", createdAt: "2026-09-28", note: "" },
]
// TODO: useQuery(['damaged-goods', { period, type, status }], ...)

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

type Period = "week" | "month"
type TypeFilter = VoucherType | "all"
type StatusFilter = VoucherStatus | "all"

interface DraftItemRow { productName: string; qty: string; unit: string; reason: string; estimatedValue: string }
const EMPTY_ROW: DraftItemRow = { productName: "", qty: "", unit: "", reason: "", estimatedValue: "" }

interface DamagedGoodsViewProps {
  /** Manager can approve/reject pending vouchers and sees the period toggle, summary cards and status filter; Staff can only create and view. */
  canApprove: boolean
}

/** Damaged/expired/lost-goods vouchers, backed by mock data for now. Shared by the Manager and Staff damaged-goods pages. */
export function DamagedGoodsView({ canApprove }: DamagedGoodsViewProps) {
  const [period, setPeriod] = useState<Period>("month")
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all")
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all")

  const [viewTarget, setViewTarget] = useState<DamagedVoucher | null>(null)
  const [approveTarget, setApproveTarget] = useState<DamagedVoucher | null>(null)
  const [rejectTarget, setRejectTarget] = useState<DamagedVoucher | null>(null)

  const [createOpen, setCreateOpen] = useState(false)
  const [voucherType, setVoucherType] = useState<VoucherType>("expired")
  const [note, setNote] = useState("")
  const [rows, setRows] = useState<DraftItemRow[]>([EMPTY_ROW])

  const filteredVouchers = useMemo(() => {
    return MOCK_DAMAGED.filter((v) => {
      const matchesType = typeFilter === "all" || v.type === typeFilter
      const matchesStatus = !canApprove || statusFilter === "all" || v.status === statusFilter
      return matchesType && matchesStatus
    })
  }, [typeFilter, statusFilter, canApprove])

  const summary = (type: VoucherType) => {
    const items = MOCK_DAMAGED.filter((v) => v.type === type)
    return { count: items.length, total: items.reduce((sum, v) => sum + v.totalValue, 0) }
  }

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

      {canApprove && (
        <>
          <div className="inline-flex w-fit rounded-md border p-1">
            {([{ value: "week", label: "Tuần này" }, { value: "month", label: "Tháng này" }] as { value: Period; label: string }[]).map((opt) => (
              <Button key={opt.value} type="button" size="sm" variant={period === opt.value ? "default" : "ghost"} onClick={() => setPeriod(opt.value)}>
                {opt.label}
              </Button>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            {(["expired", "damaged", "lost"] as VoucherType[]).map((type) => {
              const s = summary(type)
              return (
                <Card key={type}>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">{TYPE_LABEL[type]}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-semibold">{s.count}</p>
                    <p className="text-xs text-muted-foreground">{formatVND(s.total)}</p>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </>
      )}

      <div className="flex flex-col gap-3 sm:flex-row">
        <Select value={typeFilter} onValueChange={(v) => setTypeFilter(v as TypeFilter)}>
          <SelectTrigger className="w-full sm:w-44"><SelectValue placeholder="Loại" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả loại</SelectItem>
            <SelectItem value="expired">Hết hạn</SelectItem>
            <SelectItem value="damaged">Hàng hỏng</SelectItem>
            <SelectItem value="lost">Thất thoát</SelectItem>
          </SelectContent>
        </Select>
        {canApprove && (
          <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as StatusFilter)}>
            <SelectTrigger className="w-full sm:w-44"><SelectValue placeholder="Trạng thái" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tất cả trạng thái</SelectItem>
              <SelectItem value="pending">Chờ duyệt</SelectItem>
              <SelectItem value="approved">Đã duyệt</SelectItem>
              <SelectItem value="cancelled">Đã từ chối</SelectItem>
            </SelectContent>
          </Select>
        )}
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mã phiếu</TableHead>
                <TableHead>Loại</TableHead>
                <TableHead className="text-right">Giá trị</TableHead>
                <TableHead className="text-right">Số MH</TableHead>
                <TableHead>TT</TableHead>
                {canApprove && <TableHead>Người tạo</TableHead>}
                <TableHead>Ngày</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredVouchers.map((voucher) => (
                <TableRow key={voucher.id}>
                  <TableCell className="font-medium">{voucher.voucherCode}</TableCell>
                  <TableCell>
                    <Badge className={TYPE_BADGE_CLASS[voucher.type]}>{TYPE_LABEL[voucher.type]}</Badge>
                  </TableCell>
                  <TableCell className="text-right">{formatVND(voucher.totalValue)}</TableCell>
                  <TableCell className="text-right">{voucher.items.length}</TableCell>
                  <TableCell>
                    <Badge className={STATUS_BADGE_CLASS[voucher.status]}>{STATUS_LABEL[voucher.status]}</Badge>
                  </TableCell>
                  {canApprove && <TableCell className="text-muted-foreground">{voucher.createdBy}</TableCell>}
                  <TableCell className="text-muted-foreground">{formatDate(voucher.createdAt)}</TableCell>
                  <TableCell className="text-right">
                    {canApprove && voucher.status === "pending" ? (
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => setApproveTarget(voucher)}>Duyệt</Button>
                        <Button variant="ghost" size="sm" onClick={() => setRejectTarget(voucher)}>Từ chối</Button>
                      </div>
                    ) : (
                      <Button variant="ghost" size="sm" onClick={() => setViewTarget(voucher)}>Xem</Button>
                    )}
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
                      <TableHead className="text-right">SL</TableHead>
                      <TableHead>Lý do</TableHead>
                      <TableHead className="text-right">Giá trị</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {viewTarget.items.map((item, i) => (
                      <TableRow key={i}>
                        <TableCell><img src={item.productImage} alt={item.productName} className="size-10 rounded object-cover" /></TableCell>
                        <TableCell className="font-medium">{item.productName}</TableCell>
                        <TableCell className="text-right">{item.qty} {item.unit}</TableCell>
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

      {canApprove && (
        <>
          <AlertDialog open={!!approveTarget} onOpenChange={(open) => !open && setApproveTarget(null)}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Duyệt phiếu {approveTarget?.voucherCode}?</AlertDialogTitle>
                <AlertDialogDescription>Giá trị {approveTarget && formatVND(approveTarget.totalValue)} sẽ được ghi nhận thất thoát.</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Hủy</AlertDialogCancel>
                <AlertDialogAction onClick={() => setApproveTarget(null)}>Duyệt</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          <AlertDialog open={!!rejectTarget} onOpenChange={(open) => !open && setRejectTarget(null)}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Từ chối phiếu {rejectTarget?.voucherCode}?</AlertDialogTitle>
                <AlertDialogDescription>Phiếu sẽ chuyển sang trạng thái đã từ chối.</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Đóng</AlertDialogCancel>
                <AlertDialogAction onClick={() => setRejectTarget(null)}>Từ chối</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </>
      )}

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
                <Label htmlFor="dg-note">Ghi chú</Label>
                <Input id="dg-note" value={note} onChange={(e) => setNote(e.target.value)} />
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
