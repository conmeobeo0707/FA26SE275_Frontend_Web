import { useCallback, useEffect, useMemo, useState } from "react"

import { SortableTableHead, type SortDir } from "@/components/common/SortableTableHead"
import { ConfirmationDialog } from "@/components/common/ConfirmationDialog"
import { PageHeader } from "@/components/common/PageHeader"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { DataPagination } from "@/components/common/DataPagination"
import { Card, CardContent } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { TableRowsSkeleton } from "@/components/ui/skeleton-patterns"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { useAuth } from "@/hooks/useAuth"
import { useUrlPage, useUrlState } from "@/hooks/useUrlState"
import { getApiErrorMessage } from "@/lib/apiError"
import { formatDateTime, formatVND } from "@/lib/format"
import { receiptCategoryService } from "@/services/receiptCategoryService"
import { receiptVoucherService } from "@/services/receiptVoucherService"
import type { ApiReceiptCategory, ApiReceiptCategoryType, ApiReceiptVoucher } from "@/types"

import { ReceiptVoucherSummaryCards } from "./ReceiptVoucherSummaryCards"
import { LIST_PAGE_SIZE } from "@/lib/pagination"

const NAME_MAX = 150
const NOTE_MAX = 500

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

/**
 * Receipt (money-in) vouchers + categories (`/api/v1/receipt-vouchers`, `/api/v1/receipt-categories`).
 * Shared by Manager and Staff; creating/editing/deleting categories is MANAGER-only on the backend,
 * so those controls are not rendered for Staff.
 */
const SECTION_VALUES = ["vouchers", "categories"] as const

export default function ReceiptVoucherPage() {
  const { user } = useAuth()
  const isManager = user?.role === "MANAGER"

  const [categories, setCategories] = useState<ApiReceiptCategory[]>([])
  const [categoriesError, setCategoriesError] = useState<string | null>(null)

  // Section tab, category filter and page live in the URL (survive reload/Back, shareable).
  const [section, setSection] = useUrlState<(typeof SECTION_VALUES)[number]>("tab", "vouchers", SECTION_VALUES)
  const [categoryFilter, setCategoryFilter] = useUrlState("category", "all")
  const [page, setPage] = useUrlPage()
  const [vouchers, setVouchers] = useState<ApiReceiptVoucher[]>([])
  const [totalPages, setTotalPages] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  /** Bumped after a successful action so the KPI cards reload. */
  const [summaryKey, setSummaryKey] = useState(0)
  const [error, setError] = useState<string | null>(null)

  const [voucherOpen, setVoucherOpen] = useState(false)
  const [voucherForm, setVoucherForm] = useState({ categoryId: "", amount: "", note: "" })
  const [voucherError, setVoucherError] = useState<string | null>(null)

  const [viewTarget, setViewTarget] = useState<ApiReceiptVoucher | null>(null)

  const [sortField, setSortField] = useState<SortField | null>(null)
  const [sortDir, setSortDir] = useState<SortDir>("asc")

  const [categoryOpen, setCategoryOpen] = useState(false)
  const [editingCategory, setEditingCategory] = useState<ApiReceiptCategory | null>(null)
  const [categoryForm, setCategoryForm] = useState<{ name: string; type: ApiReceiptCategoryType }>({ name: "", type: "SALE" })
  const [categoryError, setCategoryError] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<ApiReceiptCategory | null>(null)

  const [isSaving, setIsSaving] = useState(false)

  const loadCategories = useCallback(async () => {
    try {
      setCategories(await receiptCategoryService.list())
      setCategoriesError(null)
    } catch (e) {
      setCategoriesError(getApiErrorMessage(e, "Không tải được danh mục thu."))
    }
  }, [])

  const loadVouchers = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      // `page` is always passed explicitly (see receiptVoucherService).
      const result = await receiptVoucherService.list(categoryFilter === "all" ? undefined : categoryFilter, {
        page,
        size: LIST_PAGE_SIZE,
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
      setSummaryKey((k) => k + 1)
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
      <PageHeader title="Phiếu thu" />

      <ReceiptVoucherSummaryCards refreshKey={summaryKey} />

      <Tabs value={section} onValueChange={(v) => setSection(v as (typeof SECTION_VALUES)[number])}>
        <TabsList>
          <TabsTrigger value="vouchers">Phiếu thu</TabsTrigger>
          <TabsTrigger value="categories">Danh mục thu</TabsTrigger>
        </TabsList>

        <TabsContent value="vouchers" className="mt-4 flex flex-col gap-4">
          {error && <p className="text-sm text-destructive">{error}</p>}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <Select
              value={categoryFilter}
              onValueChange={(v) => {
                setCategoryFilter(v)
                setPage(0)
              }}
            >
              <SelectTrigger aria-label="Lọc theo danh mục" className="w-full sm:w-64">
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
            <Button onClick={openVoucherDialog} disabled={categories.length === 0}>
              Tạo phiếu thu
            </Button>
          </div>

          <Card>
            <CardContent className="p-0">
              {!isLoading && vouchers.length === 0 ? (
                <div className="py-16 text-center text-sm text-muted-foreground">Chưa có phiếu thu nào</div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Mã phiếu</TableHead>
                      <TableHead>Danh mục</TableHead>
                      <TableHead>Ghi chú</TableHead>
                      <TableHead>Người tạo</TableHead>
                      <SortableTableHead label="Ngày tạo" field="createdAt" sortField={sortField} sortDir={sortDir} onSort={handleSort} />
                      <SortableTableHead
                        label="Số tiền"
                        field="amount"
                        sortField={sortField}
                        sortDir={sortDir}
                        onSort={handleSort}
                        className="text-right"
                      />
                      <TableHead className="text-right"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLoading ? (
                      <TableRow className="hover:bg-transparent">
                        <TableCell colSpan={7} className="p-0">
                          <TableRowsSkeleton columns={["text", "text", "text", "text", "text", "text", "actions"]} />
                        </TableCell>
                      </TableRow>
                    ) : sortedVouchers.map((v) => (
                      <TableRow key={v.id}>
                        <TableCell className="font-medium">{v.code}</TableCell>
                        <TableCell>
                          {v.receiptCategoryName}{" "}
                          <Badge variant="outline">{TYPE_LABEL[v.receiptCategoryType]}</Badge>
                        </TableCell>
                        <TableCell className="text-muted-foreground">{v.note ?? "—"}</TableCell>
                        <TableCell className="text-muted-foreground">
                          {v.createdBy?.fullName ?? (v.paymentId ? "Hệ thống (tự động)" : "—")}
                        </TableCell>
                        <TableCell className="text-muted-foreground">{formatDateTime(v.createdAt)}</TableCell>
                        <TableCell className="text-right font-medium text-success">+{formatVND(v.amount)}</TableCell>
                        <TableCell className="text-right">
                          <Button variant="ghost" size="sm" onClick={() => setViewTarget(v)}>Xem</Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>

          <DataPagination
            page={page + 1}
            totalPages={totalPages}
            onPageChange={(p) => setPage(p - 1)}
          />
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
              <Label htmlFor="receipt-voucher-category">Danh mục</Label>
              <Select value={voucherForm.categoryId} onValueChange={(v) => setVoucherForm((f) => ({ ...f, categoryId: v }))}>
                <SelectTrigger id="receipt-voucher-category" className="w-full">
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
              <Label htmlFor="receipt-category-type">Loại</Label>
              <Select value={categoryForm.type} onValueChange={(v) => setCategoryForm((f) => ({ ...f, type: v as ApiReceiptCategoryType }))}>
                <SelectTrigger id="receipt-category-type" className="w-full">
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

      <ConfirmationDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={`Xóa danh mục “${deleteTarget?.name ?? ""}”?`}
        description="Thao tác này không thể hoàn tác."
        confirmLabel="Xóa"
        cancelLabel="Đóng"
        onConfirm={() => void handleDeleteCategory()}
      />

      <Sheet open={!!viewTarget} onOpenChange={(open) => !open && setViewTarget(null)}>
        <SheetContent>
          {viewTarget && (
            <>
              <SheetHeader>
                <SheetTitle>{viewTarget.code}</SheetTitle>
                <SheetDescription>{formatDateTime(viewTarget.createdAt)}</SheetDescription>
              </SheetHeader>
              <div className="flex flex-col gap-3 px-4 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Danh mục</span>
                  <span className="flex items-center gap-2">
                    {viewTarget.receiptCategoryName}
                    <Badge variant="outline">{TYPE_LABEL[viewTarget.receiptCategoryType]}</Badge>
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Số tiền</span>
                  <span className="font-bold text-success">+{formatVND(viewTarget.amount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Người tạo</span>
                  <span>{viewTarget.createdBy?.fullName ?? (viewTarget.paymentId ? "Hệ thống (tự động)" : "—")}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Nguồn</span>
                  <span>{viewTarget.paymentId ? "Từ thanh toán khách hàng" : "Thủ công"}</span>
                </div>
                <p className="text-muted-foreground">{viewTarget.note ?? "—"}</p>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  )
}
