import { useEffect, useMemo, useState } from "react"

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
import { expenseCategoryService } from "@/services/expenseCategoryService"
import { expenseVoucherService } from "@/services/expenseVoucherService"
import type { ApiExpenseCategory, ApiExpenseVoucher } from "@/types"

// The backend's expense voucher has only two states — ACTIVE (every voucher
// is recorded as active the moment it's created, there's no draft/approval
// step) and CANCELLED. The old mock's draft→approve workflow doesn't exist
// on the server, so it's dropped rather than faked.
type VoucherStatus = "active" | "cancelled"

const formatVND = (n: number) => n.toLocaleString("vi-VN") + " ₫"
const formatDate = (s: string) => new Date(s).toLocaleDateString("vi-VN")
const toUiStatus = (status: ApiExpenseVoucher["status"]): VoucherStatus => (status === "CANCELLED" ? "cancelled" : "active")

const STATUS_TABS: { value: VoucherStatus | "all"; label: string }[] = [
  { value: "all", label: "Tất cả" },
  { value: "active", label: "Hoạt động" },
  { value: "cancelled", label: "Đã hủy" },
]
const STATUS_BADGE_CLASS: Record<VoucherStatus, string> = {
  active: "bg-green-500/10 text-green-600 border border-green-500/30",
  cancelled: "bg-red-500/10 text-red-600 border border-red-500/30",
}
const STATUS_LABEL: Record<VoucherStatus, string> = {
  active: "Hoạt động",
  cancelled: "Đã hủy",
}

const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1)
const YEARS = [2025, 2026]

interface VoucherFormState {
  categoryId: string
  amount: string
  description: string
}

const EMPTY_FORM: VoucherFormState = { categoryId: "", amount: "", description: "" }

export default function ExpenseVoucherPage() {
  const [month, setMonth] = useState(new Date().getMonth() + 1)
  const [year, setYear] = useState(new Date().getFullYear())
  const [statusTab, setStatusTab] = useState<VoucherStatus | "all">("all")

  const [categories, setCategories] = useState<ApiExpenseCategory[]>([])
  const [vouchers, setVouchers] = useState<ApiExpenseVoucher[]>([])
  const [totalApproved, setTotalApproved] = useState(0)
  const [totalsByCategory, setTotalsByCategory] = useState<{ name: string; total: number }[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingVoucher, setEditingVoucher] = useState<ApiExpenseVoucher | null>(null)
  const [form, setForm] = useState<VoucherFormState>(EMPTY_FORM)
  const [isSaving, setIsSaving] = useState(false)

  const [cancelTarget, setCancelTarget] = useState<ApiExpenseVoucher | null>(null)
  const [viewTarget, setViewTarget] = useState<ApiExpenseVoucher | null>(null)

  const monthKey = `${year}-${String(month).padStart(2, "0")}`

  useEffect(() => {
    expenseCategoryService.list().then(setCategories).catch(() => setCategories([]))
  }, [])

  async function loadPeriod() {
    setIsLoading(true)
    setError(null)
    try {
      const [detailPage, report] = await Promise.all([
        expenseVoucherService.reportDetail(monthKey, undefined, { size: 200 }),
        expenseVoucherService.report(monthKey),
      ])
      setVouchers(detailPage.content)
      setTotalApproved(report.totalAmount)
      setTotalsByCategory(
        report.categories.map((c) => ({ name: c.categoryName, total: c.totalAmount })).filter((row) => row.total > 0),
      )
    } catch {
      setError("Failed to load expense vouchers. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadPeriod()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [monthKey])

  const filteredVouchers = useMemo(
    () => (statusTab === "all" ? vouchers : vouchers.filter((v) => toUiStatus(v.status) === statusTab)),
    [vouchers, statusTab],
  )

  function openCreateDialog() {
    setEditingVoucher(null)
    setForm({ ...EMPTY_FORM, categoryId: categories[0]?.id ?? "" })
    setDialogOpen(true)
  }

  function openEditDialog(voucher: ApiExpenseVoucher) {
    setEditingVoucher(voucher)
    setForm({
      categoryId: voucher.expenseCategoryId,
      amount: String(voucher.amount),
      description: voucher.reason ?? "",
    })
    setDialogOpen(true)
  }

  async function handleSaveVoucher() {
    setIsSaving(true)
    setError(null)
    try {
      const payload = { expenseCategoryId: form.categoryId, amount: Number(form.amount) || 0, reason: form.description }
      if (editingVoucher) {
        await expenseVoucherService.update(editingVoucher.id, payload)
      } else {
        await expenseVoucherService.create(payload)
      }
      setDialogOpen(false)
      await loadPeriod()
    } catch {
      setError("Failed to save expense voucher. Please try again.")
    } finally {
      setIsSaving(false)
    }
  }

  async function handleConfirmCancel() {
    if (!cancelTarget) return
    setError(null)
    try {
      await expenseVoucherService.cancel(cancelTarget.id)
      setCancelTarget(null)
      await loadPeriod()
    } catch {
      setError("Failed to cancel expense voucher. Please try again.")
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {error && <p className="text-sm text-destructive">{error}</p>}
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
              <p className="text-xs text-muted-foreground">Chưa có chi phí nào trong kỳ</p>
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
                {filteredVouchers.map((voucher) => {
                  const status = toUiStatus(voucher.status)
                  return (
                    <TableRow key={voucher.id}>
                      <TableCell className="font-medium">{voucher.code}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{voucher.expenseCategoryName}</Badge>
                      </TableCell>
                      <TableCell className="font-bold">{formatVND(voucher.amount)}</TableCell>
                      <TableCell className="max-w-48 truncate text-muted-foreground">{voucher.reason}</TableCell>
                      <TableCell>
                        <Badge className={STATUS_BADGE_CLASS[status]}>{STATUS_LABEL[status]}</Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{voucher.createdBy}</TableCell>
                      <TableCell className="text-muted-foreground">{formatDate(voucher.createdAt)}</TableCell>
                      <TableCell className="text-right">
                        {status === "active" ? (
                          <div className="flex justify-end gap-1">
                            <Button variant="ghost" size="sm" onClick={() => openEditDialog(voucher)}>Sửa</Button>
                            <Button variant="ghost" size="sm" onClick={() => setCancelTarget(voucher)}>Hủy</Button>
                          </div>
                        ) : (
                          <Button variant="ghost" size="sm" onClick={() => setViewTarget(voucher)}>Xem</Button>
                        )}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingVoucher ? "Sửa phiếu chi" : "Tạo phiếu chi"}</DialogTitle>
            <DialogDescription>Phiếu chi được ghi nhận theo thời điểm tạo trên hệ thống.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4">
            <div className="grid gap-2">
              <Label>Danh mục*</Label>
              <Select value={form.categoryId} onValueChange={(v) => setForm((f) => ({ ...f, categoryId: v }))}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => (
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
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Hủy</Button>
            <Button onClick={handleSaveVoucher} disabled={isSaving}>{isSaving ? "Đang lưu…" : "Lưu"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!cancelTarget} onOpenChange={(open) => !open && setCancelTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hủy phiếu chi {cancelTarget?.code}?</AlertDialogTitle>
            <AlertDialogDescription>Phiếu chi sẽ chuyển sang trạng thái đã hủy.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Đóng</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmCancel}>Xác nhận hủy</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Sheet open={!!viewTarget} onOpenChange={(open) => !open && setViewTarget(null)}>
        <SheetContent>
          {viewTarget && (
            <>
              <SheetHeader>
                <SheetTitle>{viewTarget.code}</SheetTitle>
                <SheetDescription>{formatDate(viewTarget.createdAt)}</SheetDescription>
              </SheetHeader>
              <div className="flex flex-col gap-3 px-4 text-sm">
                <div className="flex justify-between"><span className="text-muted-foreground">Danh mục</span><Badge variant="outline">{viewTarget.expenseCategoryName}</Badge></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Số tiền</span><span className="font-bold">{formatVND(viewTarget.amount)}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Trạng thái</span><Badge className={STATUS_BADGE_CLASS[toUiStatus(viewTarget.status)]}>{STATUS_LABEL[toUiStatus(viewTarget.status)]}</Badge></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Người tạo</span><span>{viewTarget.createdBy}</span></div>
                <p className="text-muted-foreground">{viewTarget.reason}</p>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  )
}
