import { useMemo, useState } from "react"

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
import { Skeleton } from "@/components/ui/skeleton"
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
interface ExpenseCategory { id: string; name: string }
type VoucherStatus = "draft" | "approved" | "cancelled"
interface ExpenseVoucher {
  id: string
  voucherCode: string
  category: ExpenseCategory
  amount: number
  description: string
  status: VoucherStatus
  createdBy: string
  approvedBy: string | null
  createdAt: string
  month: number
  year: number
}

const formatVND = (n: number) => n.toLocaleString("vi-VN") + " ₫"
const formatDate = (s: string) => new Date(s).toLocaleDateString("vi-VN")

// ─── MOCK DATA ───
const MOCK_CATS: ExpenseCategory[] = [
  { id: "1", name: "Vận chuyển" }, { id: "2", name: "Điện - Nước" }, { id: "3", name: "Nhân sự" },
  { id: "4", name: "Marketing" }, { id: "5", name: "Khác" },
]
const MOCK_VOUCHERS: ExpenseVoucher[] = [
  { id: "1", voucherCode: "PC-001", category: { id: "1", name: "Vận chuyển" }, amount: 1500000, description: "Phí giao hàng T10", status: "approved", createdBy: "Manager A", approvedBy: "Director", createdAt: "2026-10-01", month: 10, year: 2026 },
  { id: "2", voucherCode: "PC-002", category: { id: "2", name: "Điện - Nước" }, amount: 2800000, description: "Hóa đơn điện T9", status: "approved", createdBy: "Manager A", approvedBy: "Director", createdAt: "2026-09-30", month: 9, year: 2026 },
  { id: "3", voucherCode: "PC-003", category: { id: "3", name: "Nhân sự" }, amount: 15000000, description: "Lương NV T10", status: "draft", createdBy: "Manager A", approvedBy: null, createdAt: "2026-10-05", month: 10, year: 2026 },
  { id: "4", voucherCode: "PC-004", category: { id: "4", name: "Marketing" }, amount: 3000000, description: "Quảng cáo Facebook", status: "approved", createdBy: "Manager A", approvedBy: "Director", createdAt: "2026-10-03", month: 10, year: 2026 },
  { id: "5", voucherCode: "PC-005", category: { id: "5", name: "Khác" }, amount: 500000, description: "Văn phòng phẩm", status: "cancelled", createdBy: "Manager B", approvedBy: null, createdAt: "2026-10-06", month: 10, year: 2026 },
]
// TODO: useQuery(['expense-vouchers', { month, year, status }], ...)

const STATUS_TABS: { value: VoucherStatus | "all"; label: string }[] = [
  { value: "all", label: "Tất cả" },
  { value: "draft", label: "Nháp" },
  { value: "approved", label: "Đã duyệt" },
  { value: "cancelled", label: "Đã hủy" },
]
const STATUS_BADGE_CLASS: Record<VoucherStatus, string> = {
  draft: "bg-amber-500/10 text-amber-600 border border-amber-500/30",
  approved: "bg-green-500/10 text-green-600 border border-green-500/30",
  cancelled: "bg-red-500/10 text-red-600 border border-red-500/30",
}
const STATUS_LABEL: Record<VoucherStatus, string> = {
  draft: "Nháp",
  approved: "Đã duyệt",
  cancelled: "Đã hủy",
}

const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1)
const YEARS = [2025, 2026]

interface VoucherFormState {
  categoryId: string
  amount: string
  description: string
  month: number
  year: number
}

const EMPTY_FORM: VoucherFormState = { categoryId: MOCK_CATS[0].id, amount: "", description: "", month: 10, year: 2026 }

export default function ExpenseVoucherPage() {
  const isLoading = false

  const [month, setMonth] = useState(10)
  const [year, setYear] = useState(2026)
  const [statusTab, setStatusTab] = useState<VoucherStatus | "all">("all")

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingVoucher, setEditingVoucher] = useState<ExpenseVoucher | null>(null)
  const [form, setForm] = useState<VoucherFormState>(EMPTY_FORM)

  const [approveTarget, setApproveTarget] = useState<ExpenseVoucher | null>(null)
  const [cancelTarget, setCancelTarget] = useState<ExpenseVoucher | null>(null)
  const [viewTarget, setViewTarget] = useState<ExpenseVoucher | null>(null)

  const monthVouchers = useMemo(
    () => MOCK_VOUCHERS.filter((v) => v.month === month && v.year === year),
    [month, year]
  )

  const filteredVouchers = useMemo(
    () => (statusTab === "all" ? monthVouchers : monthVouchers.filter((v) => v.status === statusTab)),
    [monthVouchers, statusTab]
  )

  const totalApproved = useMemo(
    () => monthVouchers.filter((v) => v.status === "approved").reduce((sum, v) => sum + v.amount, 0),
    [monthVouchers]
  )

  const totalsByCategory = useMemo(() => {
    return MOCK_CATS.map((cat) => ({
      name: cat.name,
      total: monthVouchers.filter((v) => v.category.id === cat.id && v.status === "approved").reduce((sum, v) => sum + v.amount, 0),
    })).filter((row) => row.total > 0)
  }, [monthVouchers])

  function openCreateDialog() {
    setEditingVoucher(null)
    setForm({ ...EMPTY_FORM, month, year })
    setDialogOpen(true)
  }

  function openEditDialog(voucher: ExpenseVoucher) {
    setEditingVoucher(voucher)
    setForm({
      categoryId: voucher.category.id,
      amount: String(voucher.amount),
      description: voucher.description,
      month: voucher.month,
      year: voucher.year,
    })
    setDialogOpen(true)
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight">Quản lý phiếu chi</h1>
          <Button onClick={openCreateDialog}>Tạo phiếu chi</Button>
        </div>
        <Card className="w-full lg:w-80">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Tổng chi T{month}: <span className="text-foreground">{formatVND(totalApproved)}</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-1 text-sm">
            {totalsByCategory.length === 0 ? (
              <p className="text-xs text-muted-foreground">Chưa có chi phí nào được duyệt</p>
            ) : (
              totalsByCategory.map((row) => (
                <div key={row.name} className="flex justify-between">
                  <span className="text-muted-foreground">{row.name}</span>
                  <span className="font-medium">{formatVND(row.total)}</span>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Select value={String(month)} onValueChange={(v) => setMonth(Number(v))}>
          <SelectTrigger className="w-full sm:w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {MONTHS.map((m) => (
              <SelectItem key={m} value={String(m)}>Tháng {m}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={String(year)} onValueChange={(v) => setYear(Number(v))}>
          <SelectTrigger className="w-full sm:w-28">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {YEARS.map((y) => (
              <SelectItem key={y} value={String(y)}>{y}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Tabs value={statusTab} onValueChange={(v) => setStatusTab(v as VoucherStatus | "all")}>
          <TabsList>
            {STATUS_TABS.map((tab) => (
              <TabsTrigger key={tab.value} value={tab.value}>{tab.label}</TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-3 p-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : filteredVouchers.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-16 text-center">
              <p className="text-sm text-muted-foreground">Chưa có phiếu chi nào trong kỳ</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mã PC</TableHead>
                  <TableHead>Danh mục</TableHead>
                  <TableHead>Số tiền</TableHead>
                  <TableHead>Mô tả</TableHead>
                  <TableHead>TT</TableHead>
                  <TableHead>Người tạo</TableHead>
                  <TableHead>Ngày</TableHead>
                  <TableHead className="text-right">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredVouchers.map((voucher) => (
                  <TableRow key={voucher.id}>
                    <TableCell className="font-medium">{voucher.voucherCode}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{voucher.category.name}</Badge>
                    </TableCell>
                    <TableCell className="font-bold">{formatVND(voucher.amount)}</TableCell>
                    <TableCell className="max-w-48 truncate text-muted-foreground">{voucher.description}</TableCell>
                    <TableCell>
                      <Badge className={STATUS_BADGE_CLASS[voucher.status]}>{STATUS_LABEL[voucher.status]}</Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{voucher.createdBy}</TableCell>
                    <TableCell className="text-muted-foreground">{formatDate(voucher.createdAt)}</TableCell>
                    <TableCell className="text-right">
                      {voucher.status === "draft" ? (
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="sm" onClick={() => openEditDialog(voucher)}>Sửa</Button>
                          <Button variant="ghost" size="sm" onClick={() => setApproveTarget(voucher)}>Duyệt</Button>
                          <Button variant="ghost" size="sm" onClick={() => setCancelTarget(voucher)}>Hủy</Button>
                        </div>
                      ) : (
                        <Button variant="ghost" size="sm" onClick={() => setViewTarget(voucher)}>Xem</Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingVoucher ? "Sửa phiếu chi" : "Tạo phiếu chi"}</DialogTitle>
            <DialogDescription>Nhập thông tin phiếu chi.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4">
            <div className="grid gap-2">
              <Label>Danh mục*</Label>
              <Select value={form.categoryId} onValueChange={(v) => setForm((f) => ({ ...f, categoryId: v }))}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {MOCK_CATS.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="v-amount">Số tiền* (VND)</Label>
              <Input id="v-amount" type="number" value={form.amount} onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="v-desc">Mô tả*</Label>
              <Textarea id="v-desc" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-2">
                <Label>Tháng*</Label>
                <Select value={String(form.month)} onValueChange={(v) => setForm((f) => ({ ...f, month: Number(v) }))}>
                  <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {MONTHS.map((m) => (
                      <SelectItem key={m} value={String(m)}>Tháng {m}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label>Năm*</Label>
                <Select value={String(form.year)} onValueChange={(v) => setForm((f) => ({ ...f, year: Number(v) }))}>
                  <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {YEARS.map((y) => (
                      <SelectItem key={y} value={String(y)}>{y}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Hủy</Button>
            <Button variant="secondary" onClick={() => setDialogOpen(false)}>Lưu nháp</Button>
            <Button onClick={() => setDialogOpen(false)}>Duyệt ngay</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!approveTarget} onOpenChange={(open) => !open && setApproveTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Duyệt phiếu chi {approveTarget?.voucherCode}?</AlertDialogTitle>
            <AlertDialogDescription>Số tiền {approveTarget && formatVND(approveTarget.amount)} sẽ được ghi nhận vào chi phí.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction onClick={() => setApproveTarget(null)}>Duyệt</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!cancelTarget} onOpenChange={(open) => !open && setCancelTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hủy phiếu chi {cancelTarget?.voucherCode}?</AlertDialogTitle>
            <AlertDialogDescription>Phiếu chi sẽ chuyển sang trạng thái đã hủy.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Đóng</AlertDialogCancel>
            <AlertDialogAction onClick={() => setCancelTarget(null)}>Xác nhận hủy</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Sheet open={!!viewTarget} onOpenChange={(open) => !open && setViewTarget(null)}>
        <SheetContent>
          {viewTarget && (
            <>
              <SheetHeader>
                <SheetTitle>{viewTarget.voucherCode}</SheetTitle>
                <SheetDescription>{formatDate(viewTarget.createdAt)}</SheetDescription>
              </SheetHeader>
              <div className="flex flex-col gap-3 px-4 text-sm">
                <div className="flex justify-between"><span className="text-muted-foreground">Danh mục</span><Badge variant="outline">{viewTarget.category.name}</Badge></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Số tiền</span><span className="font-bold">{formatVND(viewTarget.amount)}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Trạng thái</span><Badge className={STATUS_BADGE_CLASS[viewTarget.status]}>{STATUS_LABEL[viewTarget.status]}</Badge></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Người tạo</span><span>{viewTarget.createdBy}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Người duyệt</span><span>{viewTarget.approvedBy ?? "—"}</span></div>
                <p className="text-muted-foreground">{viewTarget.description}</p>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  )
}
