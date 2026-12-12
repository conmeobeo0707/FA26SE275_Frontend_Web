import { useEffect, useMemo, useState } from "react"

import { SortableTableHead, type SortDir } from "@/components/common/SortableTableHead"
import { parseIsoWeekValue, toIsoWeekValue, WeekPicker } from "@/components/common/WeekPicker"
import { PageHeader } from "@/components/common/PageHeader"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { ExpenseVoucherSummaryCards } from "./ExpenseVoucherSummaryCards"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { ConfirmationDialog } from "@/components/common/ConfirmationDialog"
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
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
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
import { useAuth } from "@/hooks/useAuth"
import { useUrlNumberState, useUrlPage, useUrlState } from "@/hooks/useUrlState"
import { useResetPage } from "@/hooks/useResetPage"
import { DataPagination } from "@/components/common/DataPagination"
import { LIST_PAGE_SIZE } from "@/lib/pagination"
import { fetchAllPages } from "@/services/pageParams"
import { getApiErrorMessage } from "@/lib/apiError"
import { formatDateTime, formatVND } from "@/lib/format"
import { expenseCategoryService } from "@/services/expenseCategoryService"
import { expenseVoucherService } from "@/services/expenseVoucherService"
import type { ApiErrorBody, ApiExpenseCategory, ApiExpenseVoucher, ExpenseCategoryType } from "@/types"
import { STATUS_TONE_CLASS } from "@/lib/statusStyles"
import type { AxiosError } from "axios"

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
const STATUS_TAB_VALUES = STATUS_TABS.map((tab) => tab.value)

const STATUS_BADGE_CLASS: Record<VoucherStatus, string> = {
  active: STATUS_TONE_CLASS.success,
  cancelled: STATUS_TONE_CLASS.danger,
}
const STATUS_LABEL: Record<VoucherStatus, string> = {
  active: "Hoạt động",
  cancelled: "Đã hủy",
}

const CATEGORY_TYPE_LABEL: Record<ExpenseCategoryType, string> = {
  SALARY: "Lương",
  RENT: "Thuê mặt bằng",
  MARKETING: "Marketing",
  SHIPPING: "Vận chuyển",
  UTILITY: "Tiện ích",
  REFUND: "Hoàn tiền",
  OTHER: "Khác",
}

const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1)
const YEARS = [2025, 2026]
const CATEGORY_NAME_MAX = 150
const CANCEL_REASON_MAX = 500

// `GET /expense-vouchers/summary` is `hasRole('MANAGER')` on the BE, so STAFF would get a 403.
// Flip to `true` if the BE opens it to STAFF (audit E6).
const STAFF_CAN_VIEW_SUMMARY = false

// BE `ExpenseVoucherServiceImpl.create/update` rejects non-managers with `REQUIRE_MANAGER_ROLE`
// when the category type is SALARY — there is no per-category flag in `ExpenseCategoryResponse`.
const MANAGER_ONLY_CATEGORY_TYPES: ReadonlySet<ExpenseCategoryType> = new Set<ExpenseCategoryType>(["SALARY"])

type FilterMode = "year" | "month" | "week"
const FILTER_MODES: FilterMode[] = ["year", "month", "week"]
const SECTION_VALUES = ["vouchers", "categories"] as const

const pad2 = (n: number) => String(n).padStart(2, "0")

const toIsoDate = (d: Date) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`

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
  const { user } = useAuth()
  const isManager = user?.role === "MANAGER"

  // Section tab, period filter and status tab live in the URL (survive reload/Back, shareable).
  const [section, setSection] = useUrlState<(typeof SECTION_VALUES)[number]>("tab", "vouchers", SECTION_VALUES)
  const [filterMode, setFilterMode] = useUrlState<FilterMode>("period", "year", FILTER_MODES)
  const [month, setMonth] = useUrlNumberState("month", new Date().getMonth() + 1)
  const [year, setYear] = useUrlNumberState("year", new Date().getFullYear())
  const [weekValue, setWeekValue] = useUrlState("week", toIsoWeekValue(new Date()))
  const [statusTab, setStatusTab] = useUrlState<VoucherStatus | "all">("status", "all", STATUS_TAB_VALUES)

  const [categories, setCategories] = useState<ApiExpenseCategory[]>([])
  const [categoriesError, setCategoriesError] = useState<string | null>(null)
  const [vouchers, setVouchers] = useState<ApiExpenseVoucher[]>([])
  const [isLoading, setIsLoading] = useState(true)
  /** Bumped after a successful action so the KPI cards reload. */
  const [summaryKey, setSummaryKey] = useState(0)
  const [error, setError] = useState<string | null>(null)

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingVoucher, setEditingVoucher] = useState<ApiExpenseVoucher | null>(null)
  const [form, setForm] = useState<VoucherFormState>(EMPTY_FORM)
  const [isSaving, setIsSaving] = useState(false)

  const [cancelTarget, setCancelTarget] = useState<ApiExpenseVoucher | null>(null)
  const [cancelReason, setCancelReason] = useState("")
  const [viewTarget, setViewTarget] = useState<ApiExpenseVoucher | null>(null)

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
      // BE-FALLBACK(#2): report-detail filters by one month only (no date range, no status),
      // so every page of every month is fetched and the table is filtered/paged here.
      const months = await Promise.all(
        monthKeysInRange(from, to).map((key) =>
          fetchAllPages((params) => expenseVoucherService.reportDetail(key, undefined, params)),
        ),
      )
      const merged = new Map<string, ApiExpenseVoucher>()
      months.forEach((list) => list.forEach((v) => merged.set(v.id, v)))
      const inRange = [...merged.values()].filter((v) => {
        const createdAt = new Date(v.createdAt)
        return createdAt >= from && createdAt < to
      })
      setVouchers(inRange)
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

  /** Categories the current user may create/edit vouchers for — STAFF can't use manager-only types. */
  const selectableCategories = useMemo(
    () => (isManager ? categories : categories.filter((c) => !MANAGER_ONLY_CATEGORY_TYPES.has(c.type))),
    [categories, isManager],
  )

  /** A voucher's category type isn't in `ExpenseVoucherResponse`, so look it up from the loaded categories. */
  function canEditVoucher(voucher: ApiExpenseVoucher): boolean {
    if (isManager) return true
    const type = categories.find((c) => c.id === voucher.expenseCategoryId)?.type
    return !type || !MANAGER_ONLY_CATEGORY_TYPES.has(type)
  }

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

  const [page, setPage] = useUrlPage()
  useResetPage([filterMode, year, month, weekValue, statusTab, sortField, sortDir].join("|"), setPage)
  const totalPages = Math.ceil(sortedVouchers.length / LIST_PAGE_SIZE)
  const shownPage = Math.max(0, Math.min(page, totalPages - 1))
  const pageVouchers = sortedVouchers.slice(shownPage * LIST_PAGE_SIZE, (shownPage + 1) * LIST_PAGE_SIZE)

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
    setForm({ ...EMPTY_FORM, categoryId: selectableCategories[0]?.id ?? "" })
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
      setSummaryKey((k) => k + 1)
      await loadPeriod()
    } catch (err) {
      const data = (err as AxiosError<ApiErrorBody>)?.response?.data

    if (data?.code === 'REQUIRE_MANAGER_ROLE') {
    setDialogOpen(false)
    setError('Bạn cần quyền Manager để tạo phiếu chi cho danh mục này.')
  } else {
    setError(getApiErrorMessage(err, 'Không thể lưu phiếu chi. Vui lòng thử lại.'))
  }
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
      setSummaryKey((k) => k + 1)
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
      <PageHeader title="Quản lý phiếu chi" />

      {(isManager || STAFF_CAN_VIEW_SUMMARY) && (
        <ExpenseVoucherSummaryCards
          from={toIsoDate(periodRange().from)}
          to={toIsoDate(periodRange().to)}
          periodLabel={periodRange().label}
          refreshKey={summaryKey}
        />
      )}

      <Tabs value={section} onValueChange={(v) => setSection(v as (typeof SECTION_VALUES)[number])}>
        <TabsList>
          <TabsTrigger value="vouchers">Phiếu chi</TabsTrigger>
          <TabsTrigger value="categories">Danh mục chi</TabsTrigger>
        </TabsList>

        <TabsContent value="vouchers" className="mt-4 flex flex-col gap-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <Select value={filterMode} onValueChange={(v) => setFilterMode(v as FilterMode)}>
                <SelectTrigger aria-label="Kiểu lọc thời gian" className="w-full sm:w-32">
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
                  <SelectTrigger aria-label="Tháng" className="w-full sm:w-32">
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
                <WeekPicker className="sm:w-44" value={weekValue} onChange={setWeekValue} />
              )}

              {filterMode !== "week" && (
                <Select value={String(year)} onValueChange={(v) => setYear(Number(v))}>
                  <SelectTrigger aria-label="Năm" className="w-full sm:w-28">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {YEARS.map((y) => (
                      <SelectItem key={y} value={String(y)}>{y}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}

              <Tabs value={statusTab} onValueChange={(v) => setStatusTab(v as VoucherStatus | "all")}>
                <TabsList>
                  {STATUS_TABS.map((tab) => (
                    <TabsTrigger key={tab.value} value={tab.value}>{tab.label}</TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>
            </div>
            <Button onClick={openCreateDialog}>Tạo phiếu chi</Button>
          </div>

          <Card>
            <CardContent className="p-0">
              {!isLoading && filteredVouchers.length === 0 ? (
                <div className="flex flex-col items-center gap-2 py-16 text-center">
                  <p className="text-sm text-muted-foreground">Chưa có phiếu chi nào trong kỳ</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Mã PC</TableHead>
                      <TableHead>Danh mục</TableHead>
                      <SortableTableHead label="Số tiền" field="amount" sortField={sortField} sortDir={sortDir} onSort={handleSort} className="text-right" />
                      <TableHead>Mô tả</TableHead>
                      <TableHead>TT</TableHead>
                      <TableHead>Người tạo</TableHead>
                      <SortableTableHead label="Ngày" field="createdAt" sortField={sortField} sortDir={sortDir} onSort={handleSort} />
                      <TableHead className="text-right"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLoading ? (
                      <TableRow className="hover:bg-transparent">
                        <TableCell colSpan={8} className="p-0">
                          <TableRowsSkeleton columns={["text", "badge", "text", "text", "badge", "text", "text", "actions"]} rows={4} />
                        </TableCell>
                      </TableRow>
                    ) : pageVouchers.map((voucher) => {
                      const status = toUiStatus(voucher.status)
                      return (
                        <TableRow key={voucher.id}>
                          <TableCell className="font-medium">{voucher.code}</TableCell>
                          <TableCell>
                            <Badge variant="outline">{voucher.expenseCategoryName}</Badge>
                          </TableCell>
                          <TableCell className="text-right font-bold">{formatVND(voucher.amount)}</TableCell>
                          <TableCell className="max-w-48 truncate text-muted-foreground">{voucher.reason}</TableCell>
                          <TableCell>
                            <Badge className={STATUS_BADGE_CLASS[status]}>{STATUS_LABEL[status]}</Badge>
                          </TableCell>
                          <TableCell className="text-muted-foreground">{voucher.createdBy.fullName ?? "—"}</TableCell>
                          <TableCell className="text-muted-foreground">{formatDateTime(voucher.createdAt)}</TableCell>
                          <TableCell className="text-right">
                            <Button variant="ghost" size="sm" onClick={() => setViewTarget(voucher)}>Xem</Button>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
          {!isLoading && (
            <DataPagination page={shownPage + 1} totalPages={totalPages} onPageChange={(p) => setPage(p - 1)} />
          )}
        </TabsContent>

        <TabsContent value="categories" className="mt-4 flex flex-col gap-4">
          {categoriesError && <p className="text-sm text-destructive">{categoriesError}</p>}
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              {isManager ? "Quản lý danh mục chi dùng khi tạo phiếu chi." : "Chỉ Quản lý mới được thêm, sửa hoặc xóa danh mục chi."}
            </p>
            {isManager && <Button onClick={() => openCategoryDialog(null)}>Thêm danh mục</Button>}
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
                      {isManager && <TableHead className="text-right">Thao tác</TableHead>}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {categories.map((c) => (
                      <TableRow key={c.id}>
                        <TableCell className="font-medium">{c.name}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{CATEGORY_TYPE_LABEL[c.type]}</Badge>
                        </TableCell>
                        <TableCell className="text-muted-foreground">{formatDateTime(c.createdAt)}</TableCell>
                        {isManager && (
                          <TableCell className="text-right">
                            <Button variant="ghost" size="sm" onClick={() => openCategoryDialog(c)}>Sửa</Button>
                            <Button variant="ghost" size="sm" className="text-destructive" onClick={() => setDeleteCategoryTarget(c)}>Xóa</Button>
                          </TableCell>
                        )}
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
              <Label htmlFor="expense-voucher-category">Danh mục*</Label>
              <Select value={form.categoryId} onValueChange={(v) => setForm((f) => ({ ...f, categoryId: v }))}>
                <SelectTrigger id="expense-voucher-category" className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => {
                    const locked = !isManager && MANAGER_ONLY_CATEGORY_TYPES.has(cat.type)
                    return (
                      <SelectItem key={cat.id} value={cat.id} disabled={locked}>
                        {cat.name}
                        {locked && <span className="text-muted-foreground">(Không thể chọn)</span>}
                      </SelectItem>
                    )
                  })}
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

      <ConfirmationDialog
        open={!!cancelTarget}
        onOpenChange={(open) => !open && setCancelTarget(null)}
        title={`Hủy phiếu chi ${cancelTarget?.code ?? ""}?`}
        description="Phiếu chi sẽ chuyển sang trạng thái đã hủy. Lý do hủy là tùy chọn."
        confirmLabel="Xác nhận hủy"
        cancelLabel="Đóng"
        destructive
        onConfirm={() => void handleConfirmCancel()}
      >
        <div className="grid gap-2">
          <Label htmlFor="expense-cancel-reason">Lý do hủy (không bắt buộc)</Label>
          <Textarea
            id="expense-cancel-reason"
            placeholder="Tối đa 500 ký tự"
            maxLength={CANCEL_REASON_MAX}
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
          />
        </div>
        <p className="text-right text-xs text-muted-foreground">
          {cancelReason.length}/{CANCEL_REASON_MAX}
        </p>
      </ConfirmationDialog>

      <Sheet open={!!viewTarget} onOpenChange={(open) => !open && setViewTarget(null)}>
        <SheetContent>
          {viewTarget && (
            <>
              <SheetHeader>
                <SheetTitle>{viewTarget.code}</SheetTitle>
                <SheetDescription>{formatDateTime(viewTarget.createdAt)}</SheetDescription>
              </SheetHeader>
              <div className="flex flex-col gap-3 px-4 text-sm">
                <div className="flex justify-between"><span className="text-muted-foreground">Danh mục</span><Badge variant="outline">{viewTarget.expenseCategoryName}</Badge></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Số tiền</span><span className="font-bold">{formatVND(viewTarget.amount)}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Trạng thái</span><Badge className={STATUS_BADGE_CLASS[toUiStatus(viewTarget.status)]}>{STATUS_LABEL[toUiStatus(viewTarget.status)]}</Badge></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Người tạo</span><span>{viewTarget.createdBy.fullName ?? "—"}</span></div>
                <p className="text-muted-foreground">{viewTarget.reason}</p>
              </div>
              {toUiStatus(viewTarget.status) === "active" && (
                <SheetFooter className="flex-row flex-wrap justify-end gap-2">
                  {canEditVoucher(viewTarget) && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        const voucher = viewTarget
                        setViewTarget(null)
                        openEditDialog(voucher)
                      }}
                    >
                      Sửa
                    </Button>
                  )}
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => {
                      const voucher = viewTarget
                      setViewTarget(null)
                      openCancelDialog(voucher)
                    }}
                  >
                    Hủy
                  </Button>
                </SheetFooter>
              )}
            </>
          )}
        </SheetContent>
      </Sheet>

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
              <Label htmlFor="expense-category-type">Loại</Label>
              <Select value={categoryForm.type} onValueChange={(v) => setCategoryForm((f) => ({ ...f, type: v as ExpenseCategoryType }))}>
                <SelectTrigger id="expense-category-type" className="w-full"><SelectValue /></SelectTrigger>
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

      <ConfirmationDialog
        open={!!deleteCategoryTarget}
        onOpenChange={(open) => !open && setDeleteCategoryTarget(null)}
        title={`Xóa danh mục “${deleteCategoryTarget?.name ?? ""}”?`}
        description="Thao tác này không thể hoàn tác."
        confirmLabel="Xóa"
        cancelLabel="Đóng"
        onConfirm={() => void handleDeleteCategory()}
      />
    </div>
  )
}
