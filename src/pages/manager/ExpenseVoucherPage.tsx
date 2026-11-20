import { useEffect, useMemo, useState } from "react"
import { Ban, Banknote } from "lucide-react"

import { SortableTableHead, type SortDir } from "@/components/common/SortableTableHead"
import { parseIsoWeekValue, toIsoWeekValue, WeekPicker } from "@/components/common/WeekPicker"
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
import { TableRowsSkeleton } from "@/components/ui/skeleton-patterns"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { getApiErrorMessage } from "@/lib/apiError"
import { formatDate, formatVND } from "@/lib/format"
import { expenseCategoryService } from "@/services/expenseCategoryService"
import { expenseVoucherService } from "@/services/expenseVoucherService"
import type { ApiExpenseCategory, ApiExpenseVoucher, ApiExpenseVoucherReportItem, ExpenseCategoryType } from "@/types"
import { STATUS_TONE_CLASS } from "@/lib/statusStyles"

// The backend's expense voucher has only two states — ACTIVE (every voucher
// is recorded as active the moment it's created, there's no draft/approval
// step) and CANCELLED. The old mock's draft→approve workflow doesn't exist
// on the server, so it's dropped rather than faked.
type VoucherStatus = "active" | "cancelled"
const toUiStatus = (status: ApiExpenseVoucher["status"]): VoucherStatus => (status === "CANCELLED" ? "cancelled" : "active")

const STATUS_TABS: { value: VoucherStatus | "all"; label: string }[] = [
  { value: "all", label: "Tất cả" },
  { value: "active", label: "Hoạt động" },
  { value: "cancelled", label: "Đã hủy" },
]
const STATUS_BADGE_CLASS: Record<VoucherStatus, string> = {
  active: STATUS_TONE_CLASS.success,
  cancelled: STATUS_TONE_CLASS.danger,
}
const VOUCHER_BADGE_SHAPE_CLASS = "h-7 rounded-sm px-2.5 text-sm font-semibold"
const STATUS_LABEL: Record<VoucherStatus, string> = {
  active: "Hoạt động",
  cancelled: "Đã hủy",
}
const STATUS_TAB_COUNT_CLASS: Record<VoucherStatus | "all", string> = {
  all: "bg-muted text-muted-foreground",
  active: "bg-success/10 text-success",
  cancelled: "bg-destructive/10 text-destructive",
}
const STATUS_TAB_DOT_CLASS: Record<VoucherStatus | "all", string> = {
  all: "bg-muted-foreground",
  active: "bg-success",
  cancelled: "bg-destructive",
}

const CATEGORY_TYPE_LABEL: Record<ExpenseCategoryType, string> = {
  SALARY: "Lương",
  RENT: "Thuê mặt bằng",
  MARKETING: "Marketing",
  SHIPPING: "Vận chuyển",
  UTILITY: "Tiện ích",
  OTHER: "Khác",
}

const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1)
const YEARS = [2025, 2026]
const CATEGORY_NAME_MAX = 150
const CANCEL_REASON_MAX = 500

type FilterMode = "year" | "month" | "week"

const pad2 = (n: number) => String(n).padStart(2, "0")

/** `"yyyy-MM"` keys for every month `report-detail` needs to cover `[from, toExclusive)`. */
function monthKeysInRange(from: Date, toExclusive: Date): string[] {
  const keys: string[] = []
  const cur = new Date(from.getFullYear(), from.getMonth(), 1)
  while (cur < toExclusive) {
    keys.push(`${cur.getFullYear()}-${pad2(cur.getMonth() + 1)}`)
    cur.setMonth(cur.getMonth() + 1)
  }
  return keys
}

interface VoucherFormState {
  categoryId: string
  amount: string
  description: string
}

const EMPTY_FORM: VoucherFormState = { categoryId: "", amount: "", description: "" }

interface CategoryFormState {
  name: string
  type: ExpenseCategoryType
}

const EMPTY_CATEGORY_FORM: CategoryFormState = { name: "", type: "OTHER" }

type SortField = "amount" | "createdAt"

const SORT_ACCESSOR: Record<SortField, (v: ApiExpenseVoucher) => number> = {
  amount: (v) => v.amount,
  createdAt: (v) => new Date(v.createdAt).getTime(),
}

export default function ExpenseVoucherPage() {
  const [filterMode, setFilterMode] = useState<FilterMode>("year")
  const [month, setMonth] = useState(new Date().getMonth() + 1)
  const [year, setYear] = useState(new Date().getFullYear())
  const [weekValue, setWeekValue] = useState(() => toIsoWeekValue(new Date()))
  const [statusTab, setStatusTab] = useState<VoucherStatus | "all">("all")

  const [categories, setCategories] = useState<ApiExpenseCategory[]>([])
  const [categoriesError, setCategoriesError] = useState<string | null>(null)
  const [vouchers, setVouchers] = useState<ApiExpenseVoucher[]>([])
  const [staffNamesByVoucherId, setStaffNamesByVoucherId] = useState<Map<string, string | null>>(() => new Map())
  const [totalActiveExpense, setTotalActiveExpense] = useState(0)
  const [totalsByCategory, setTotalsByCategory] = useState<{ name: string; total: number }[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingVoucher, setEditingVoucher] = useState<ApiExpenseVoucher | null>(null)
  const [form, setForm] = useState<VoucherFormState>(EMPTY_FORM)
  const [isSaving, setIsSaving] = useState(false)

  const [cancelTarget, setCancelTarget] = useState<ApiExpenseVoucher | null>(null)
  const [cancelReason, setCancelReason] = useState("")

  const [sortField, setSortField] = useState<SortField | null>(null)
  const [sortDir, setSortDir] = useState<SortDir>("asc")

  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false)
  const [editingCategory, setEditingCategory] = useState<ApiExpenseCategory | null>(null)
  const [categoryForm, setCategoryForm] = useState<CategoryFormState>(EMPTY_CATEGORY_FORM)
  const [categoryError, setCategoryError] = useState<string | null>(null)
  const [isSavingCategory, setIsSavingCategory] = useState(false)
  const [deleteCategoryTarget, setDeleteCategoryTarget] = useState<ApiExpenseCategory | null>(null)

  function periodRange(): { from: Date; to: Date; label: string } {
    if (filterMode === "year") {
      return { from: new Date(year, 0, 1), to: new Date(year + 1, 0, 1), label: `năm ${year}` }
    }
    if (filterMode === "week") {
      const from = parseIsoWeekValue(weekValue) ?? new Date()
      const to = new Date(from)
      to.setDate(to.getDate() + 7)
      const [wy, ww] = weekValue.split("-W")
      return { from, to, label: `tuần ${ww}/${wy}` }
    }
    return { from: new Date(year, month - 1, 1), to: new Date(year, month, 1), label: `T${month}` }
  }

  async function loadCategories() {
    try {
      setCategories(await expenseCategoryService.list())
      setCategoriesError(null)
    } catch (e) {
      setCategoriesError(getApiErrorMessage(e, "Không tải được danh mục chi."))
    }
  }

  useEffect(() => {
    loadCategories()
  }, [])

  async function loadPeriod() {
    setIsLoading(true)
    setError(null)
    try {
      const { from, to } = periodRange()
      const pages = await Promise.all(
        monthKeysInRange(from, to).map((key) => expenseVoucherService.reportDetail(key, undefined, { size: 200 })),
      )
      const merged = new Map<string, ApiExpenseVoucherReportItem>()
      pages.forEach((p) => p.content.forEach((item) => merged.set(item.response.id, item)))
      const inRange = [...merged.values()].filter((item) => {
        const createdAt = new Date(item.response.createdAt)
        return createdAt >= from && createdAt < to
      })
      setVouchers(inRange.map((item) => item.response))
      setStaffNamesByVoucherId(new Map(inRange.map((item) => [item.response.id, item.staffName])))

      const byCategory = new Map<string, number>()
      let total = 0
      inRange.forEach(({ response }) => {
        if (response.status !== "ACTIVE") return
        total += response.amount
        byCategory.set(response.expenseCategoryName, (byCategory.get(response.expenseCategoryName) ?? 0) + response.amount)
      })
      setTotalActiveExpense(total)
      setTotalsByCategory(
        [...byCategory.entries()]
          .map(([name, categoryTotal]) => ({ name, total: categoryTotal }))
          .sort((a, b) => b.total - a.total),
      )
    } catch {
      setError("Không thể tải danh sách phiếu chi. Vui lòng thử lại.")
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadPeriod()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterMode, year, month, weekValue])

  const filteredVouchers = useMemo(
    () => (statusTab === "all" ? vouchers : vouchers.filter((v) => toUiStatus(v.status) === statusTab)),
    [vouchers, statusTab],
  )

  const sortedVouchers = useMemo(() => {
    if (!sortField) return filteredVouchers
    const accessor = SORT_ACCESSOR[sortField]
    const sorted = [...filteredVouchers].sort((a, b) => accessor(a) - accessor(b))
    return sortDir === "asc" ? sorted : sorted.reverse()
  }, [filteredVouchers, sortField, sortDir])

  const statusCounts = useMemo(
    () => ({
      all: vouchers.length,
      active: vouchers.filter((voucher) => voucher.status === "ACTIVE").length,
      cancelled: vouchers.filter((voucher) => voucher.status === "CANCELLED").length,
    }),
    [vouchers],
  )

  function handleSort(field: SortField) {
    if (sortField !== field) {
      setSortField(field)
      setSortDir("asc")
    } else {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"))
    }
  }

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
      setError("Không thể lưu phiếu chi. Vui lòng thử lại.")
    } finally {
      setIsSaving(false)
    }
  }

  function openCancelDialog(voucher: ApiExpenseVoucher) {
    setCancelTarget(voucher)
    setCancelReason("")
  }

  async function handleConfirmCancel() {
    if (!cancelTarget) return
    setError(null)
    try {
      const reason = cancelReason.trim()
      await expenseVoucherService.cancel(cancelTarget.id, reason ? { cancelReason: reason } : undefined)
      setCancelTarget(null)
      await loadPeriod()
    } catch {
      setError("Không thể hủy phiếu chi. Vui lòng thử lại.")
    }
  }

  function openCategoryDialog(category: ApiExpenseCategory | null) {
    setEditingCategory(category)
    setCategoryForm(category ? { name: category.name, type: category.type } : EMPTY_CATEGORY_FORM)
    setCategoryError(null)
    setCategoryDialogOpen(true)
  }

  async function handleSaveCategory() {
    const name = categoryForm.name.trim()
    if (!name) return setCategoryError("Tên danh mục không được để trống.")
    if (name.length > CATEGORY_NAME_MAX) return setCategoryError(`Tên danh mục tối đa ${CATEGORY_NAME_MAX} ký tự.`)
    setIsSavingCategory(true)
    setCategoryError(null)
    try {
      const payload = { name, type: categoryForm.type }
      if (editingCategory) await expenseCategoryService.update(editingCategory.id, payload)
      else await expenseCategoryService.create(payload)
      setCategoryDialogOpen(false)
      await loadCategories()
    } catch (e) {
      setCategoryError(getApiErrorMessage(e, "Không lưu được danh mục.", { 409: "Tên danh mục đã tồn tại." }))
    } finally {
      setIsSavingCategory(false)
    }
  }

  async function handleDeleteCategory() {
    if (!deleteCategoryTarget) return
    setCategoriesError(null)
    try {
      await expenseCategoryService.remove(deleteCategoryTarget.id)
      setDeleteCategoryTarget(null)
      await loadCategories()
    } catch (e) {
      setDeleteCategoryTarget(null)
      setCategoriesError(
        getApiErrorMessage(e, "Không xóa được danh mục.", {
          400: "Không thể xóa danh mục đang có phiếu chi tham chiếu.",
        }),
      )
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {error && <p className="text-sm text-destructive">{error}</p>}
      <h1 className="text-2xl font-semibold tracking-tight">Quản lý phiếu chi</h1>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="border-primary/20 bg-primary/5">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Tổng chi {periodRange().label}</CardTitle>
            <span className="flex size-10 items-center justify-center rounded-lg bg-primary/10">
              <Banknote aria-hidden="true" className="size-5 text-primary" />
            </span>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold tabular-nums text-primary">
              {isLoading ? "..." : formatVND(totalActiveExpense)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">Chỉ tính phiếu đang hoạt động</p>
          </CardContent>
        </Card>

        <Card className="border-destructive/20 bg-destructive/5">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Phiếu chi đã hủy</CardTitle>
            <span className="flex size-10 items-center justify-center rounded-lg bg-destructive/10">
              <Ban aria-hidden="true" className="size-5 text-destructive" />
            </span>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold tabular-nums text-destructive">
              {isLoading ? "..." : statusCounts.cancelled.toLocaleString("vi-VN")}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">Trong {periodRange().label}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Chi theo danh mục</CardTitle>
          <p className="text-sm text-muted-foreground">
            Tỷ trọng từng danh mục trong tổng chi phí hoạt động của {periodRange().label}.
          </p>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          {isLoading ? (
            <p className="text-sm text-muted-foreground">Đang tải chi phí theo danh mục...</p>
          ) : totalsByCategory.length === 0 ? (
            <div className="rounded-md bg-muted/50 px-4 py-8 text-center">
              <p className="text-sm font-medium">Chưa có chi phí nào trong kỳ</p>
              <p className="mt-1 text-sm text-muted-foreground">Chi phí sẽ được tổng hợp theo danh mục tại đây.</p>
            </div>
          ) : (
            totalsByCategory.map((row) => (
              <div key={row.name} className="flex flex-col gap-2">
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm">
                  <span className="font-medium">{row.name}</span>
                  <div className="flex items-center gap-3 tabular-nums">
                    <span className="font-semibold">{formatVND(row.total)}</span>
                    <span className="w-12 text-right text-muted-foreground">
                      {totalActiveExpense > 0 ? `${((row.total / totalActiveExpense) * 100).toFixed(1)}%` : "0%"}
                    </span>
                  </div>
                </div>
                <div
                  aria-label={`${row.name}: ${totalActiveExpense > 0 ? ((row.total / totalActiveExpense) * 100).toFixed(1) : 0}% tổng chi`}
                  aria-valuemax={100}
                  aria-valuemin={0}
                  aria-valuenow={totalActiveExpense > 0 ? (row.total / totalActiveExpense) * 100 : 0}
                  className="h-2 overflow-hidden rounded-sm bg-muted"
                  role="progressbar"
                >
                  <div
                    className="h-full rounded-sm bg-primary"
                    style={{ width: `${totalActiveExpense > 0 ? (row.total / totalActiveExpense) * 100 : 0}%` }}
                  />
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Tabs defaultValue="vouchers">
        <TabsList>
          <TabsTrigger value="vouchers">Phiếu chi</TabsTrigger>
          <TabsTrigger value="categories">Danh mục chi</TabsTrigger>
        </TabsList>

        <TabsContent value="vouchers" className="mt-4 flex flex-col gap-4">
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-col gap-2 rounded-none bg-muted/40 p-2 sm:flex-row sm:flex-wrap sm:items-center">
                <span className="px-2 text-sm font-medium text-muted-foreground">Kỳ báo cáo</span>
                <Select value={filterMode} onValueChange={(v) => setFilterMode(v as FilterMode)}>
                  <SelectTrigger className="h-10 w-full rounded-none border-transparent bg-muted text-base sm:w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="month">Theo tháng</SelectItem>
                    <SelectItem value="week">Theo tuần</SelectItem>
                    <SelectItem value="year">Theo năm</SelectItem>
                  </SelectContent>
                </Select>

                {filterMode === "month" && (
                  <Select value={String(month)} onValueChange={(v) => setMonth(Number(v))}>
                    <SelectTrigger className="h-10 w-full rounded-none border-transparent bg-muted text-base sm:w-32">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {MONTHS.map((m) => (
                        <SelectItem key={m} value={String(m)}>Tháng {m}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}

                {filterMode === "week" && (
                  <WeekPicker
                    className="h-10 rounded-none border-transparent bg-muted text-base shadow-none hover:bg-muted/80 sm:w-44"
                    value={weekValue}
                    onChange={setWeekValue}
                  />
                )}

                {filterMode !== "week" && (
                  <Select value={String(year)} onValueChange={(v) => setYear(Number(v))}>
                    <SelectTrigger className="h-10 w-full rounded-none border-transparent bg-muted text-base sm:w-28">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {YEARS.map((y) => (
                        <SelectItem key={y} value={String(y)}>{y}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
              <Button className="h-11 px-6 text-base" onClick={openCreateDialog}>
                Tạo phiếu chi
              </Button>
            </div>

            <Tabs
              className="w-full"
              value={statusTab}
              onValueChange={(value) => {
                if (value === "all" || value === "active" || value === "cancelled") setStatusTab(value)
              }}
            >
              <div className="-mx-1 overflow-x-auto px-1 pb-1">
                <TabsList className="h-auto w-max min-w-full flex-wrap justify-start gap-2 rounded-none bg-transparent p-0">
                  {STATUS_TABS.map((tab) => (
                    <TabsTrigger
                      key={tab.value}
                      value={tab.value}
                      className={`h-10 flex-none gap-2 rounded-none border px-3 text-base font-medium ${
                        statusTab === tab.value
                          ? "border-primary/40 bg-primary/10 text-primary hover:bg-primary/15 data-[state=active]:bg-primary/10"
                          : "border-transparent bg-muted text-muted-foreground hover:bg-muted/80"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`size-2 shrink-0 rounded-full ${
                          statusTab === tab.value ? "bg-primary" : STATUS_TAB_DOT_CLASS[tab.value]
                        }`}
                      />
                      {tab.label}
                      <span
                        className={`inline-flex min-w-6 justify-center rounded-full px-1.5 py-0.5 text-xs font-semibold tabular-nums ${
                          statusTab === tab.value
                            ? "border border-primary bg-primary text-primary-foreground"
                            : STATUS_TAB_COUNT_CLASS[tab.value]
                        }`}
                      >
                        {isLoading ? "..." : statusCounts[tab.value].toLocaleString("vi-VN")}
                      </span>
                    </TabsTrigger>
                  ))}
                </TabsList>
              </div>
            </Tabs>
          </div>

          <Card>
            <CardContent className="p-0">
              {isLoading ? (
                <TableRowsSkeleton
                  columns={["text", "badge", "text", "text", "badge", "text", "text", "actions"]}
                  rows={4}
                />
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
                      <SortableTableHead label="Số tiền" field="amount" sortField={sortField} sortDir={sortDir} onSort={handleSort} />
                      <TableHead>Mô tả</TableHead>
                      <TableHead>TT</TableHead>
                      <TableHead>Người tạo</TableHead>
                      <SortableTableHead label="Ngày" field="createdAt" sortField={sortField} sortDir={sortDir} onSort={handleSort} />
                      <TableHead className="text-right">Thao tác</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sortedVouchers.map((voucher) => {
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
                            <Badge className={`${STATUS_BADGE_CLASS[status]} ${VOUCHER_BADGE_SHAPE_CLASS}`}>
                              {STATUS_LABEL[status]}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-muted-foreground">{staffNamesByVoucherId.get(voucher.id) ?? "—"}</TableCell>
                          <TableCell className="text-muted-foreground">{formatDate(voucher.createdAt)}</TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-1">
                              {status === "active" && (
                                <>
                                  <Button size="sm" onClick={() => openEditDialog(voucher)}>Sửa</Button>
                                  <Button size="sm" onClick={() => openCancelDialog(voucher)}>Hủy</Button>
                                </>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="categories" className="mt-4 flex flex-col gap-4">
          {categoriesError && <p className="text-sm text-destructive">{categoriesError}</p>}
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">Quản lý danh mục chi dùng khi tạo phiếu chi.</p>
            <Button onClick={() => openCategoryDialog(null)}>Thêm danh mục</Button>
          </div>
          <Card>
            <CardContent className="p-0">
              {categories.length === 0 ? (
                <div className="flex flex-col items-center gap-2 py-16 text-center">
                  <p className="text-sm text-muted-foreground">Chưa có danh mục chi nào</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Tên</TableHead>
                      <TableHead>Loại</TableHead>
                      <TableHead>Ngày tạo</TableHead>
                      <TableHead className="text-right">Thao tác</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {categories.map((c) => (
                      <TableRow key={c.id}>
                        <TableCell className="font-medium">{c.name}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{CATEGORY_TYPE_LABEL[c.type]}</Badge>
                        </TableCell>
                        <TableCell className="text-muted-foreground">{formatDate(c.createdAt)}</TableCell>
                        <TableCell className="text-right">
                          <Button variant="ghost" size="sm" onClick={() => openCategoryDialog(c)}>Sửa</Button>
                          <Button variant="ghost" size="sm" className="text-destructive" onClick={() => setDeleteCategoryTarget(c)}>Xóa</Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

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
            <AlertDialogDescription>Phiếu chi sẽ chuyển sang trạng thái đã hủy. Lý do hủy là tùy chọn.</AlertDialogDescription>
          </AlertDialogHeader>
          <Textarea
            placeholder="Lý do hủy (tối đa 500 ký tự)"
            maxLength={CANCEL_REASON_MAX}
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
          />
          <p className="text-right text-xs text-muted-foreground">
            {cancelReason.length}/{CANCEL_REASON_MAX}
          </p>
          <AlertDialogFooter>
            <AlertDialogCancel>Đóng</AlertDialogCancel>
            <Button variant="destructive" onClick={handleConfirmCancel}>
              Xác nhận hủy
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={categoryDialogOpen} onOpenChange={setCategoryDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingCategory ? "Sửa danh mục chi" : "Thêm danh mục chi"}</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-4">
            {categoryError && <p className="text-sm text-destructive">{categoryError}</p>}
            <div className="grid gap-2">
              <Label htmlFor="ec-name">Tên danh mục</Label>
              <Input
                id="ec-name"
                maxLength={CATEGORY_NAME_MAX}
                value={categoryForm.name}
                onChange={(e) => setCategoryForm((f) => ({ ...f, name: e.target.value }))}
              />
            </div>
            <div className="grid gap-2">
              <Label>Loại</Label>
              <Select value={categoryForm.type} onValueChange={(v) => setCategoryForm((f) => ({ ...f, type: v as ExpenseCategoryType }))}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(Object.keys(CATEGORY_TYPE_LABEL) as ExpenseCategoryType[]).map((t) => (
                    <SelectItem key={t} value={t}>{CATEGORY_TYPE_LABEL[t]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" disabled={isSavingCategory} onClick={() => setCategoryDialogOpen(false)}>Đóng</Button>
            <Button disabled={isSavingCategory} onClick={handleSaveCategory}>{isSavingCategory ? "Đang lưu…" : "Lưu"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteCategoryTarget} onOpenChange={(open) => !open && setDeleteCategoryTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xóa danh mục “{deleteCategoryTarget?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>Thao tác này không thể hoàn tác.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Đóng</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteCategory}>Xóa</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
