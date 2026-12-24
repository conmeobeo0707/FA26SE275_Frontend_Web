import { useEffect, useRef, useState } from "react"
import { Plus } from "lucide-react"

import { DataPagination } from "@/components/common/DataPagination"
import type { SortDir } from "@/components/common/SortableTableHead"
import { PageHeader } from "@/components/common/PageHeader"
import { CancelExpenseVoucherDialog } from "@/components/expenseVouchers/CancelExpenseVoucherDialog"
import { ExpenseCategoriesTab } from "@/components/expenseVouchers/ExpenseCategoriesTab"
import { ExpenseCategoryDialog } from "@/components/expenseVouchers/ExpenseCategoryDialog"
import { ExpenseVoucherDetailSheet } from "@/components/expenseVouchers/ExpenseVoucherDetailSheet"
import { ExpenseVoucherFormDialog } from "@/components/expenseVouchers/ExpenseVoucherFormDialog"
import { ExpenseVoucherTable, type ExpenseSortField } from "@/components/expenseVouchers/ExpenseVoucherTable"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useAuth } from "@/hooks/useAuth"
import { useUrlPage, useUrlState } from "@/hooks/useUrlState"
import { getApiErrorMessage } from "@/lib/apiError"
import { canUseCategoryType } from "@/lib/expenseVoucher"
import { LIST_PAGE_SIZE } from "@/lib/pagination"
import { expenseCategoryService } from "@/services/expenseCategoryService"
import { expenseVoucherService } from "@/services/expenseVoucherService"
import type { ApiExpenseCategory, ApiExpenseVoucher } from "@/types"
import { ExpenseVoucherSummaryCards } from "./ExpenseVoucherSummaryCards"

const SECTION_VALUES = ["vouchers", "categories"] as const

/**
 * The list is `GET /expense-vouchers`: every voucher, BE paging and BE `sort`. It takes no filter
 * (no month, category or status), so the page offers none: nothing is filtered or sorted here.
 */
const SORT_VALUES = ["createdAt,desc", "createdAt,asc", "amount,desc", "amount,asc"] as const
type SortValue = (typeof SORT_VALUES)[number]

// `GET /expense-vouchers/summary` is `hasRole('MANAGER')` on the BE, so STAFF would get a 403.
// Flip to `true` if the BE opens it to STAFF (audit E6).
const STAFF_CAN_VIEW_SUMMARY = false

const pad2 = (n: number) => String(n).padStart(2, "0")

/** `[from, to)` as `yyyy-MM-dd` for the current month: the stat cards always show this month. */
function currentMonthRange(): { from: string; to: string; label: string } {
  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth() + 1
  const next = new Date(year, month, 1)
  return {
    from: `${year}-${pad2(month)}-01`,
    to: `${next.getFullYear()}-${pad2(next.getMonth() + 1)}-01`,
    label: `tháng ${month}/${year}`,
  }
}

export default function ExpenseVoucherPage() {
  const { user } = useAuth()
  const isManager = user?.role === "MANAGER"

  // Section tab, sort and page live in the URL (survive reload/Back, shareable); sort and page are BE params.
  const [section, setSection] = useUrlState<(typeof SECTION_VALUES)[number]>("tab", "vouchers", SECTION_VALUES)
  const [sortValue, setSortValue] = useUrlState<SortValue>("sort", "createdAt,desc", SORT_VALUES)
  const [sortField, sortDir] = sortValue.split(",") as [ExpenseSortField, SortDir]
  const [page, setPage] = useUrlPage()

  const [categories, setCategories] = useState<ApiExpenseCategory[]>([])
  const [categoriesLoading, setCategoriesLoading] = useState(true)
  const [categoriesError, setCategoriesError] = useState<string | null>(null)
  /** `key` changes on every open; `editing` is null when creating. */
  const [categoryDialog, setCategoryDialog] = useState<{ open: boolean; key: number; editing: ApiExpenseCategory | null }>({
    open: false,
    key: 0,
    editing: null,
  })
  const [vouchers, setVouchers] = useState<ApiExpenseVoucher[]>([])
  const [totalPages, setTotalPages] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const latestRequest = useRef(0)
  /** Bumped after a successful action so the KPI cards reload. */
  const [summaryKey, setSummaryKey] = useState(0)
  const [error, setError] = useState<string | null>(null)

  /** `key` changes on every open; `editing` is null when creating. */
  const [formDialog, setFormDialog] = useState<{ open: boolean; key: number; editing: ApiExpenseVoucher | null }>({
    open: false,
    key: 0,
    editing: null,
  })
  const [cancelTarget, setCancelTarget] = useState<ApiExpenseVoucher | null>(null)
  const [viewTarget, setViewTarget] = useState<ApiExpenseVoucher | null>(null)

  async function loadCategories() {
    try {
      setCategories(await expenseCategoryService.list())
      setCategoriesError(null)
    } catch (e) {
      setCategoriesError(getApiErrorMessage(e, "Không tải được danh mục chi."))
    } finally {
      setCategoriesLoading(false)
    }
  }

  useEffect(() => {
    loadCategories()
  }, [])

  async function loadVouchers() {
    const requestId = ++latestRequest.current
    setIsLoading(true)
    setError(null)
    try {
      const result = await expenseVoucherService.list({ page, size: LIST_PAGE_SIZE, sort: sortValue })
      if (requestId !== latestRequest.current) return
      setVouchers(result.content)
      setTotalPages(result.totalPages)
      // A deep link past the last page goes to the last page.
      if (result.totalPages > 0 && page > result.totalPages - 1) setPage(result.totalPages - 1)
    } catch (e) {
      if (requestId === latestRequest.current) {
        setError(getApiErrorMessage(e, "Không thể tải danh sách phiếu chi. Vui lòng thử lại."))
      }
    } finally {
      if (requestId === latestRequest.current) setIsLoading(false)
    }
  }

  useEffect(() => {
    loadVouchers()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sortValue, page])

  /** A voucher's category type isn't in `ExpenseVoucherResponse`, so look it up from the loaded categories. */
  const viewCategoryType = categories.find((c) => c.id === viewTarget?.expenseCategoryId)?.type

  function openForm(editing: ApiExpenseVoucher | null) {
    setFormDialog((current) => ({ open: true, key: current.key + 1, editing }))
  }
  function setFormOpen(open: boolean) {
    setFormDialog((current) => ({ ...current, open }))
  }

  async function reloadVouchers() {
    setSummaryKey((k) => k + 1)
    await loadVouchers()
  }
  async function handleSaved() {
    setFormOpen(false)
    await reloadVouchers()
  }

  function openCategoryDialog(editing: ApiExpenseCategory | null) {
    setCategoryDialog((current) => ({ open: true, key: current.key + 1, editing }))
  }
  function setCategoryDialogOpen(open: boolean) {
    setCategoryDialog((current) => ({ ...current, open }))
  }
  async function handleCategorySaved() {
    setCategoryDialogOpen(false)
    await loadCategories()
  }

  function handleSort(field: ExpenseSortField) {
    // A new column starts newest/largest first; the same column flips direction.
    const dir: SortDir = field !== sortField ? "desc" : sortDir === "desc" ? "asc" : "desc"
    setSortValue(`${field},${dir}` as SortValue)
    setPage(0)
  }

  const { from, to, label: periodLabel } = currentMonthRange()

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Quản lý phiếu chi"
        actions={
          section === "vouchers" ? (
            <Button onClick={() => openForm(null)}>
              <Plus aria-hidden="true" />
              Tạo phiếu chi
            </Button>
          ) : (
            isManager && (
              <Button onClick={() => openCategoryDialog(null)}>
                <Plus aria-hidden="true" />
                Thêm danh mục
              </Button>
            )
          )
        }
      />

      {(isManager || STAFF_CAN_VIEW_SUMMARY) && (
        <ExpenseVoucherSummaryCards from={from} to={to} periodLabel={periodLabel} refreshKey={summaryKey} />
      )}

      <Tabs value={section} onValueChange={(v) => setSection(v as (typeof SECTION_VALUES)[number])}>
        <TabsList>
          <TabsTrigger value="vouchers">Phiếu chi</TabsTrigger>
          <TabsTrigger value="categories">Danh mục chi</TabsTrigger>
        </TabsList>

        <TabsContent value="vouchers" className="mt-4 flex flex-col gap-4">
          <ExpenseVoucherTable
            vouchers={vouchers}
            isLoading={isLoading}
            error={error}
            onRetry={() => void loadVouchers()}
            onView={setViewTarget}
            sort={{ field: sortField, dir: sortDir, onSort: handleSort }}
          />
          {!isLoading && !error && (
            <DataPagination page={page + 1} totalPages={totalPages} onPageChange={(p) => setPage(p - 1)} />
          )}
        </TabsContent>

        <TabsContent value="categories" className="mt-4 flex flex-col gap-4">
          <ExpenseCategoriesTab
            categories={categories}
            isLoading={categoriesLoading}
            loadError={categoriesError}
            onRetry={() => void loadCategories()}
            isManager={isManager}
            onEdit={openCategoryDialog}
            reload={loadCategories}
          />
        </TabsContent>
      </Tabs>

      <ExpenseVoucherFormDialog
        key={formDialog.key}
        open={formDialog.open}
        editing={formDialog.editing}
        categories={categories}
        isManager={isManager}
        onOpenChange={setFormOpen}
        onSaved={handleSaved}
      />
      <CancelExpenseVoucherDialog
        voucher={cancelTarget}
        onClose={() => setCancelTarget(null)}
        onCancelled={reloadVouchers}
      />
      <ExpenseCategoryDialog
        key={categoryDialog.key}
        open={categoryDialog.open}
        editing={categoryDialog.editing}
        onOpenChange={setCategoryDialogOpen}
        onSaved={handleCategorySaved}
      />
      <ExpenseVoucherDetailSheet
        voucher={viewTarget}
        categoryType={viewCategoryType}
        canEdit={canUseCategoryType(viewCategoryType, isManager)}
        onClose={() => setViewTarget(null)}
        onEdit={(voucher) => {
          setViewTarget(null)
          openForm(voucher)
        }}
        onCancel={(voucher) => {
          setViewTarget(null)
          setCancelTarget(voucher)
        }}
      />
    </div>
  )
}
