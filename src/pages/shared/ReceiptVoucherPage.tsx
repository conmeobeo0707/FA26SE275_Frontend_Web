import { useCallback, useEffect, useMemo, useState } from "react"
import { useQueries, useQuery } from "@tanstack/react-query"
import { Banknote, TrendingUp } from "lucide-react"

import { SortableTableHead, type SortDir } from "@/components/common/SortableTableHead"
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
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { TableRowsSkeleton } from "@/components/ui/skeleton-patterns"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { useAuth } from "@/hooks/useAuth"
import { getApiErrorMessage } from "@/lib/apiError"
import { formatDateTime, formatVND } from "@/lib/format"
import { receiptCategoryService } from "@/services/receiptCategoryService"
import { receiptVoucherService } from "@/services/receiptVoucherService"
import { adminAccountService } from "@/services/adminAccountService"
import type { ApiReceiptCategory, ApiReceiptCategoryType, ApiReceiptVoucher } from "@/types"

const PAGE_SIZE = 10
const NAME_MAX = 150
const NOTE_MAX = 500
const SUMMARY_PAGE_SIZE = 100

const TYPE_LABEL: Record<ApiReceiptCategoryType, string> = {
  SALE: "Bán hàng",
  SETTLEMENT: "Tất toán",
  OTHER: "Khác",
}

type SortField = "createdAt" | "amount"

const SORT_ACCESSOR: Record<SortField, (v: ApiReceiptVoucher) => number> = {
  createdAt: (v) => new Date(v.createdAt).getTime(),
  amount: (v) => v.amount,
}

async function loadVoucherSummary(monthKey: string) {
  let page = 0
  let totalCount = 0
  let totalAmountThisMonth = 0

  while (true) {
    const result = await receiptVoucherService.list(undefined, { page, size: SUMMARY_PAGE_SIZE })
    if (page === 0) totalCount = result.totalElements

    // The API sorts newest first, so older months end the scan.
    for (const voucher of result.content) {
      const voucherMonth = voucher.createdAt.slice(0, 7)
      if (voucherMonth === monthKey) totalAmountThisMonth += voucher.amount
      else if (voucherMonth < monthKey) return { totalCount, totalAmountThisMonth }
    }

    page += 1
    if (page >= result.totalPages) return { totalCount, totalAmountThisMonth }
  }
}

/**
 * Receipt (money-in) vouchers + categories (`/api/v1/receipt-vouchers`, `/api/v1/receipt-categories`).
 * Shared by Manager and Staff; creating/editing/deleting categories is MANAGER-only on the backend,
 * so those controls are not rendered for Staff.
 */
export default function ReceiptVoucherPage() {
  const { user } = useAuth()
  const isManager = user?.role === "MANAGER"
  const now = new Date()
  const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`
  const currentMonthLabel = new Intl.DateTimeFormat("vi-VN", { month: "long", year: "numeric" }).format(now)
  const {
    data: voucherSummary,
    isFetching: isVoucherSummaryFetching,
    error: voucherSummaryError,
    refetch: refetchVoucherSummary,
  } = useQuery({
    queryKey: ["receipt-voucher-summary", user?.id, currentMonthKey],
    queryFn: () => loadVoucherSummary(currentMonthKey),
  })

  const [categories, setCategories] = useState<ApiReceiptCategory[]>([])
  const [categoriesError, setCategoriesError] = useState<string | null>(null)
  const [isCategoriesLoading, setIsCategoriesLoading] = useState(true)

  const [categoryFilter, setCategoryFilter] = useState<string>("all")
  const [page, setPage] = useState(0)
  const [vouchers, setVouchers] = useState<ApiReceiptVoucher[]>([])
  const [totalPages, setTotalPages] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const creatorIds = useMemo(
    () =>
      Array.from(
        new Set(
          vouchers.flatMap((voucher) => {
            const creator = voucher.createdBy
            const fullName = typeof creator === "object" && creator !== null ? creator.fullName : null
            const id = typeof creator === "string" ? creator : creator?.id
            return id && !fullName ? [id] : []
          }),
        ),
      ),
    [vouchers],
  )
  const creatorQueries = useQueries({
    queries: creatorIds.map((id) => ({
      queryKey: ["receipt-voucher-creator", id],
      queryFn: () => adminAccountService.get(id),
      staleTime: 5 * 60 * 1000,
    })),
  })
  const failedCreatorQueries = creatorQueries.filter((query) => query.isError)

  const [voucherOpen, setVoucherOpen] = useState(false)
  const [voucherForm, setVoucherForm] = useState({ categoryId: "", amount: "", note: "" })
  const [voucherError, setVoucherError] = useState<string | null>(null)

  const [activeTab, setActiveTab] = useState<"vouchers" | "categories">("vouchers")

  const [sortField, setSortField] = useState<SortField | null>(null)
  const [sortDir, setSortDir] = useState<SortDir>("asc")

  const [categoryOpen, setCategoryOpen] = useState(false)
  const [editingCategory, setEditingCategory] = useState<ApiReceiptCategory | null>(null)
  const [categoryForm, setCategoryForm] = useState<{ name: string; type: ApiReceiptCategoryType }>({ name: "", type: "SALE" })
  const [categoryError, setCategoryError] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<ApiReceiptCategory | null>(null)

  const [isSaving, setIsSaving] = useState(false)

  const loadCategories = useCallback(async () => {
    setIsCategoriesLoading(true)
    try {
      setCategories(await receiptCategoryService.list())
      setCategoriesError(null)
    } catch (e) {
      setCategoriesError(getApiErrorMessage(e, "Không tải được danh mục thu."))
    } finally {
      setIsCategoriesLoading(false)
    }
  }, [])

  const loadVouchers = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      // `page` is always passed explicitly (see receiptVoucherService).
      const result = await receiptVoucherService.list(categoryFilter === "all" ? undefined : categoryFilter, {
        page,
        size: PAGE_SIZE,
      })
      setVouchers(result.content)
      setTotalPages(result.totalPages)
    } catch (e) {
      setError(getApiErrorMessage(e, "Không tải được danh sách phiếu thu."))
    } finally {
      setIsLoading(false)
    }
  }, [categoryFilter, page])

  useEffect(() => {
    loadCategories()
  }, [loadCategories])

  useEffect(() => {
    loadVouchers()
  }, [loadVouchers])

  const sortedVouchers = useMemo(() => {
    if (!sortField) return vouchers
    const accessor = SORT_ACCESSOR[sortField]
    const sorted = [...vouchers].sort((a, b) => accessor(a) - accessor(b))
    return sortDir === "asc" ? sorted : sorted.reverse()
  }, [vouchers, sortField, sortDir])

  function handleSort(field: SortField) {
    if (sortField !== field) {
      setSortField(field)
      setSortDir("asc")
    } else {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"))
    }
  }

  function openVoucherDialog() {
    setVoucherForm({ categoryId: categories[0]?.id ?? "", amount: "", note: "" })
    setVoucherError(null)
    setVoucherOpen(true)
  }

  async function handleSaveVoucher() {
    const amount = Number(voucherForm.amount)
    if (!voucherForm.categoryId) return setVoucherError("Vui lòng chọn danh mục thu.")
    if (!Number.isFinite(amount) || amount < 0.01) return setVoucherError("Số tiền phải lớn hơn hoặc bằng 0,01.")
    if (voucherForm.note.length > NOTE_MAX) return setVoucherError(`Ghi chú tối đa ${NOTE_MAX} ký tự.`)
    setIsSaving(true)
    setVoucherError(null)
    try {
      await receiptVoucherService.create({
        receiptCategoryId: voucherForm.categoryId,
        amount,
        note: voucherForm.note.trim() || undefined,
      })
      setVoucherOpen(false)
      await refetchVoucherSummary()
      if (page === 0) await loadVouchers()
      else setPage(0)
    } catch (e) {
      setVoucherError(getApiErrorMessage(e, "Không tạo được phiếu thu.", { 404: "Danh mục thu không tồn tại." }))
    } finally {
      setIsSaving(false)
    }
  }

  function openCategoryDialog(category: ApiReceiptCategory | null) {
    setEditingCategory(category)
    setCategoryForm(category ? { name: category.name, type: category.type } : { name: "", type: "SALE" })
    setCategoryError(null)
    setCategoryOpen(true)
  }

  async function handleSaveCategory() {
    const name = categoryForm.name.trim()
    if (!name) return setCategoryError("Tên danh mục không được để trống.")
    if (name.length > NAME_MAX) return setCategoryError(`Tên danh mục tối đa ${NAME_MAX} ký tự.`)
    setIsSaving(true)
    setCategoryError(null)
    try {
      const payload = { name, type: categoryForm.type }
      if (editingCategory) await receiptCategoryService.update(editingCategory.id, payload)
      else await receiptCategoryService.create(payload)
      setCategoryOpen(false)
      await loadCategories()
    } catch (e) {
      setCategoryError(
        getApiErrorMessage(e, "Không lưu được danh mục.", {
          403: "Chỉ Manager mới được thêm / sửa danh mục thu.",
          409: "Tên danh mục đã tồn tại.",
        }),
      )
    } finally {
      setIsSaving(false)
    }
  }

  async function handleDeleteCategory() {
    if (!deleteTarget) return
    setCategoriesError(null)
    try {
      await receiptCategoryService.remove(deleteTarget.id)
      setDeleteTarget(null)
      if (categoryFilter === deleteTarget.id) setCategoryFilter("all")
      await loadCategories()
    } catch (e) {
      setDeleteTarget(null)
      setCategoriesError(
        getApiErrorMessage(e, "Không xóa được danh mục.", {
          403: "Chỉ Manager mới được xóa danh mục thu.",
          409: "Không thể xóa danh mục đang có phiếu thu tham chiếu.",
        }),
      )
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold tracking-tight">Phiếu thu</h1>

      <Tabs
        value={activeTab}
        onValueChange={(value) => {
          if (value === "vouchers" || value === "categories") setActiveTab(value)
        }}
      >
        <div className="-mx-1 overflow-x-auto px-1 pb-1">
          <TabsList className="h-auto w-max min-w-full flex-wrap justify-start gap-2 rounded-none bg-transparent p-0">
            <TabsTrigger
              value="vouchers"
              className={`h-10 flex-none gap-2 rounded-none border px-3 text-base font-medium ${
                activeTab === "vouchers"
                  ? "border-primary/40 bg-primary/10 text-primary hover:bg-primary/15 data-[state=active]:bg-primary/10"
                  : "border-transparent bg-muted text-muted-foreground hover:bg-muted/80"
              }`}
            >
              <span aria-hidden="true" className={`size-2 rounded-full ${activeTab === "vouchers" ? "bg-primary" : "bg-muted-foreground"}`} />
              Phiếu thu
              <span className={`inline-flex min-w-6 justify-center rounded-full px-1.5 py-0.5 text-xs font-semibold tabular-nums ${
                activeTab === "vouchers" ? "border border-primary bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
              }`}>
                {isVoucherSummaryFetching ? "..." : voucherSummary?.totalCount.toLocaleString("vi-VN") ?? "—"}
              </span>
            </TabsTrigger>
            <TabsTrigger
              value="categories"
              className={`h-10 flex-none gap-2 rounded-none border px-3 text-base font-medium ${
                activeTab === "categories"
                  ? "border-primary/40 bg-primary/10 text-primary hover:bg-primary/15 data-[state=active]:bg-primary/10"
                  : "border-transparent bg-muted text-muted-foreground hover:bg-muted/80"
              }`}
            >
              <span aria-hidden="true" className={`size-2 rounded-full ${activeTab === "categories" ? "bg-primary" : "bg-accent"}`} />
              Danh mục thu
              <span className={`inline-flex min-w-6 justify-center rounded-full px-1.5 py-0.5 text-xs font-semibold tabular-nums ${
                activeTab === "categories"
                  ? "border border-primary bg-primary text-primary-foreground"
                  : "bg-accent/10 text-accent"
              }`}>
                {isCategoriesLoading ? "..." : categoriesError ? "—" : categories.length.toLocaleString("vi-VN")}
              </span>
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="vouchers" className="mt-4 flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Card className="border-primary/20 bg-primary/5">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Tổng số phiếu thu</CardTitle>
                <span className="flex size-10 items-center justify-center rounded-lg bg-primary/10">
                  <Banknote aria-hidden="true" className="size-5 text-primary" />
                </span>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-semibold tabular-nums text-primary">
                  {isVoucherSummaryFetching
                    ? "..."
                    : voucherSummaryError
                      ? "—"
                      : voucherSummary?.totalCount.toLocaleString("vi-VN") ?? "—"}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">Tất cả danh mục thu</p>
              </CardContent>
            </Card>
            <Card className="border-accent/20 bg-accent/5">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Tổng thu tháng này</CardTitle>
                <span className="flex size-10 items-center justify-center rounded-lg bg-accent/10">
                  <TrendingUp aria-hidden="true" className="size-5 text-accent" />
                </span>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-semibold tabular-nums text-accent">
                  {isVoucherSummaryFetching
                    ? "..."
                    : voucherSummaryError
                      ? "—"
                      : formatVND(voucherSummary?.totalAmountThisMonth ?? 0)}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">Phiếu thu phát sinh trong {currentMonthLabel}</p>
              </CardContent>
            </Card>
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}
          {voucherSummaryError && (
            <div role="alert" className="flex flex-wrap items-center gap-3 text-sm text-destructive">
              <p>{getApiErrorMessage(voucherSummaryError, "Không tải được số liệu phiếu thu.")}</p>
              <Button variant="outline" size="sm" onClick={() => void refetchVoucherSummary()}>Tải lại số liệu</Button>
            </div>
          )}
          {failedCreatorQueries.length > 0 && (
            <div role="alert" className="flex flex-wrap items-center gap-3 text-sm text-destructive">
              <p>Không tải được tên của {failedCreatorQueries.length} người tạo phiếu thu.</p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void Promise.all(failedCreatorQueries.map((query) => query.refetch()))}
              >
                Thử lại
              </Button>
            </div>
          )}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <Select
              value={categoryFilter}
              onValueChange={(v) => {
                setCategoryFilter(v)
                setPage(0)
              }}
            >
              <SelectTrigger className="h-10 w-full bg-muted text-base sm:w-64">
                <SelectValue placeholder="Danh mục" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả danh mục</SelectItem>
                {categories.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button className="h-11 px-6 text-base" onClick={openVoucherDialog} disabled={categories.length === 0}>
              Tạo phiếu thu
            </Button>
          </div>

          <Card>
            <CardContent className="p-0">
              {isLoading ? (
                <TableRowsSkeleton columns={["text", "text", "text", "text", "text", "text"]} />
              ) : vouchers.length === 0 ? (
                <div className="py-16 text-center text-sm text-muted-foreground">Chưa có phiếu thu nào</div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Mã phiếu</TableHead>
                      <TableHead>Danh mục</TableHead>
                      <TableHead>Người tạo</TableHead>
                      <TableHead>Ghi chú</TableHead>
                      <SortableTableHead label="Ngày tạo" field="createdAt" sortField={sortField} sortDir={sortDir} onSort={handleSort} />
                      <SortableTableHead
                        label="Số tiền"
                        field="amount"
                        sortField={sortField}
                        sortDir={sortDir}
                        onSort={handleSort}
                        className="text-right"
                      />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sortedVouchers.map((v) => {
                      const creator = v.createdBy
                      const creatorId = typeof creator === "string" ? creator : creator?.id
                      const directName = typeof creator === "object" && creator !== null ? creator.fullName : null
                      const creatorQueryIndex = creatorId ? creatorIds.indexOf(creatorId) : -1
                      const creatorQuery = creatorQueryIndex >= 0 ? creatorQueries[creatorQueryIndex] : undefined
                      const creatorName = !creator
                        ? "Hệ thống"
                        : directName ||
                          creatorQuery?.data?.fullName ||
                          (creatorQuery?.isLoading ? "Đang tải..." : creatorQuery?.isError ? "Không tải được tên" : "—")

                      return (
                        <TableRow key={v.id}>
                          <TableCell className="font-medium">{v.code}</TableCell>
                          <TableCell>
                            {v.receiptCategoryName}{" "}
                            <Badge variant="outline">{TYPE_LABEL[v.receiptCategoryType]}</Badge>
                          </TableCell>
                          <TableCell>{creatorName}</TableCell>
                          <TableCell className="text-muted-foreground">{v.note ?? "—"}</TableCell>
                          <TableCell className="text-muted-foreground">{formatDateTime(v.createdAt)}</TableCell>
                          <TableCell className="text-right font-medium text-success">+{formatVND(v.amount)}</TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>

          {totalPages > 1 && (
            <div className="flex items-center justify-end gap-3 text-sm">
              <span className="text-muted-foreground">
                Trang {page + 1} / {totalPages}
              </span>
              <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
                Trước
              </Button>
              <Button variant="outline" size="sm" disabled={page + 1 >= totalPages} onClick={() => setPage((p) => p + 1)}>
                Sau
              </Button>
            </div>
          )}
        </TabsContent>

        <TabsContent value="categories" className="mt-4 flex flex-col gap-4">
          {categoriesError && <p className="text-sm text-destructive">{categoriesError}</p>}
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              {isManager ? "Quản lý có thể thêm, sửa và xóa danh mục thu." : "Chỉ Quản lý mới được thêm, sửa hoặc xóa danh mục thu."}
            </p>
            {isManager && <Button onClick={() => openCategoryDialog(null)}>Thêm danh mục</Button>}
          </div>
          <Card>
            <CardContent className="p-0">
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
                        <Badge variant="outline">{TYPE_LABEL[c.type]}</Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{formatDateTime(c.createdAt)}</TableCell>
                      {isManager && (
                        <TableCell className="text-right">
                          <Button variant="ghost" size="sm" onClick={() => openCategoryDialog(c)}>
                            Sửa
                          </Button>
                          <Button variant="ghost" size="sm" className="text-destructive" onClick={() => setDeleteTarget(c)}>
                            Xóa
                          </Button>
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={voucherOpen} onOpenChange={setVoucherOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Tạo phiếu thu</DialogTitle>
            <DialogDescription>Ghi nhận một khoản tiền thu vào.</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-4">
            {voucherError && <p className="text-sm text-destructive">{voucherError}</p>}
            <div className="flex flex-col gap-2">
              <Label>Danh mục</Label>
              <Select value={voucherForm.categoryId} onValueChange={(v) => setVoucherForm((f) => ({ ...f, categoryId: v }))}>
                <SelectTrigger>
                  <SelectValue placeholder="Chọn danh mục" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="rv-amount">Số tiền (₫)</Label>
              <Input
                id="rv-amount"
                type="number"
                min={0.01}
                step="any"
                value={voucherForm.amount}
                onChange={(e) => setVoucherForm((f) => ({ ...f, amount: e.target.value }))}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="rv-note">Ghi chú</Label>
              <Textarea
                id="rv-note"
                maxLength={NOTE_MAX}
                value={voucherForm.note}
                onChange={(e) => setVoucherForm((f) => ({ ...f, note: e.target.value }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" disabled={isSaving} onClick={() => setVoucherOpen(false)}>
              Đóng
            </Button>
            <Button disabled={isSaving} onClick={handleSaveVoucher}>
              Lưu
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={categoryOpen} onOpenChange={setCategoryOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingCategory ? "Sửa danh mục thu" : "Thêm danh mục thu"}</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-4">
            {categoryError && <p className="text-sm text-destructive">{categoryError}</p>}
            <div className="flex flex-col gap-2">
              <Label htmlFor="rc-name">Tên danh mục</Label>
              <Input
                id="rc-name"
                maxLength={NAME_MAX}
                value={categoryForm.name}
                onChange={(e) => setCategoryForm((f) => ({ ...f, name: e.target.value }))}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label>Loại</Label>
              <Select value={categoryForm.type} onValueChange={(v) => setCategoryForm((f) => ({ ...f, type: v as ApiReceiptCategoryType }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(TYPE_LABEL) as ApiReceiptCategoryType[]).map((t) => (
                    <SelectItem key={t} value={t}>
                      {TYPE_LABEL[t]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" disabled={isSaving} onClick={() => setCategoryOpen(false)}>
              Đóng
            </Button>
            <Button disabled={isSaving} onClick={handleSaveCategory}>
              Lưu
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xóa danh mục “{deleteTarget?.name}”?</AlertDialogTitle>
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
