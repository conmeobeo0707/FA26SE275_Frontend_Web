import { useEffect, useMemo, useState } from "react"

import { DataPagination } from "@/components/common/DataPagination"
import { PageHeader } from "@/components/common/PageHeader"
import type { SortDir } from "@/components/common/SortableTableHead"
import { CancelExpenseVoucherDialog } from "@/components/expenseVouchers/CancelExpenseVoucherDialog"
import { ExpenseCategoriesTab } from "@/components/expenseVouchers/ExpenseCategoriesTab"
import { ExpensePeriodFilter } from "@/components/expenseVouchers/ExpensePeriodFilter"
import { ExpenseVoucherDetailSheet } from "@/components/expenseVouchers/ExpenseVoucherDetailSheet"
import { ExpenseVoucherFormDialog } from "@/components/expenseVouchers/ExpenseVoucherFormDialog"
import { ExpenseVoucherTable, type ExpenseSortField } from "@/components/expenseVouchers/ExpenseVoucherTable"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useAuth } from "@/hooks/useAuth"
import { useExpensePeriod } from "@/hooks/useExpensePeriod"
import { useResetPage } from "@/hooks/useResetPage"
import { useUrlPage, useUrlState } from "@/hooks/useUrlState"
import { getApiErrorMessage } from "@/lib/apiError"
import { canUseCategoryType, EXPENSE_STATUS_LABEL } from "@/lib/expenseVoucher"
import { LIST_PAGE_SIZE } from "@/lib/pagination"
import { expenseCategoryService } from "@/services/expenseCategoryService"
import { expenseVoucherService } from "@/services/expenseVoucherService"
import { fetchAllPages } from "@/services/pageParams"
import type { ApiExpenseCategory, ApiExpenseVoucher } from "@/types"
import { ExpenseVoucherSummaryCards } from "./ExpenseVoucherSummaryCards"

/** Lower-case because these values are used in the URL. */
type StatusTab = "all" | "active" | "cancelled"
const STATUS_TABS: { value: StatusTab; label: string }[] = [
  { value: "all", label: "Tất cả" },
  { value: "active", label: EXPENSE_STATUS_LABEL.ACTIVE },
  { value: "cancelled", label: EXPENSE_STATUS_LABEL.CANCELLED },
]
const STATUS_TAB_VALUES = STATUS_TABS.map((tab) => tab.value)
const SECTION_VALUES = ["vouchers", "categories"] as const

// `GET /expense-vouchers/summary` is `hasRole('MANAGER')` on the BE, so STAFF would get a 403.
// Flip to `true` if the BE opens it to STAFF (audit E6).
const STAFF_CAN_VIEW_SUMMARY = false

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

const SORT_ACCESSOR: Record<ExpenseSortField, (v: ApiExpenseVoucher) => number> = {
  amount: (v) => v.amount,
  createdAt: (v) => new Date(v.createdAt).getTime(),
}

export default function ExpenseVoucherPage() {
  const { user } = useAuth()
  const isManager = user?.role === "MANAGER"

  // Section tab, period filter and status tab live in the URL (survive reload/Back, shareable).
  const [section, setSection] = useUrlState<(typeof SECTION_VALUES)[number]>("tab", "vouchers", SECTION_VALUES)
  const period = useExpensePeriod()
  const [statusTab, setStatusTab] = useUrlState<StatusTab>("status", "all", STATUS_TAB_VALUES)

  const [categories, setCategories] = useState<ApiExpenseCategory[]>([])
  const [categoriesError, setCategoriesError] = useState<string | null>(null)
  const [vouchers, setVouchers] = useState<ApiExpenseVoucher[]>([])
  const [isLoading, setIsLoading] = useState(true)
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

  const [sortField, setSortField] = useState<ExpenseSortField | null>(null)
  const [sortDir, setSortDir] = useState<SortDir>("asc")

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
      const { from, to } = period.range()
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
  }, [period.mode, period.year, period.month, period.weekValue])

  /** A voucher's category type isn't in `ExpenseVoucherResponse`, so look it up from the loaded categories. */
  const viewCategoryType = categories.find((c) => c.id === viewTarget?.expenseCategoryId)?.type

  const filteredVouchers = useMemo(
    () => (statusTab === "all" ? vouchers : vouchers.filter((v) => (v.status === "CANCELLED") === (statusTab === "cancelled"))),
    [vouchers, statusTab],
  )

  const sortedVouchers = useMemo(() => {
    if (!sortField) return filteredVouchers
    const accessor = SORT_ACCESSOR[sortField]
    const sorted = [...filteredVouchers].sort((a, b) => accessor(a) - accessor(b))
    return sortDir === "asc" ? sorted : sorted.reverse()
  }, [filteredVouchers, sortField, sortDir])

  const [page, setPage] = useUrlPage()
  useResetPage([period.mode, period.year, period.month, period.weekValue, statusTab, sortField, sortDir].join("|"), setPage)
  const totalPages = Math.ceil(sortedVouchers.length / LIST_PAGE_SIZE)
  const shownPage = Math.max(0, Math.min(page, totalPages - 1))
  const pageVouchers = sortedVouchers.slice(shownPage * LIST_PAGE_SIZE, (shownPage + 1) * LIST_PAGE_SIZE)

  function handleSort(field: ExpenseSortField) {
    if (sortField !== field) {
      setSortField(field)
      setSortDir("asc")
    } else {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"))
    }
  }

  function openForm(editing: ApiExpenseVoucher | null) {
    setFormDialog((current) => ({ open: true, key: current.key + 1, editing }))
  }
  function setFormOpen(open: boolean) {
    setFormDialog((current) => ({ ...current, open }))
  }

  async function reloadVouchers() {
    setSummaryKey((k) => k + 1)
    await loadPeriod()
  }
  async function handleSaved() {
    setFormOpen(false)
    await reloadVouchers()
  }

  const { from, to, label: periodLabel } = period.range()

  return (
    <div className="flex flex-col gap-6">
      {error && <p className="text-sm text-destructive">{error}</p>}
      <PageHeader title="Quản lý phiếu chi" />

      {(isManager || STAFF_CAN_VIEW_SUMMARY) && (
        <ExpenseVoucherSummaryCards from={toIsoDate(from)} to={toIsoDate(to)} periodLabel={periodLabel} refreshKey={summaryKey} />
      )}

      <Tabs value={section} onValueChange={(v) => setSection(v as (typeof SECTION_VALUES)[number])}>
        <TabsList>
          <TabsTrigger value="vouchers">Phiếu chi</TabsTrigger>
          <TabsTrigger value="categories">Danh mục chi</TabsTrigger>
        </TabsList>

        <TabsContent value="vouchers" className="mt-4 flex flex-col gap-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <ExpensePeriodFilter period={period} />
              <Tabs value={statusTab} onValueChange={(v) => setStatusTab(v as StatusTab)}>
                <TabsList>
                  {STATUS_TABS.map((tab) => (
                    <TabsTrigger key={tab.value} value={tab.value}>{tab.label}</TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>
            </div>
            <Button onClick={() => openForm(null)}>Tạo phiếu chi</Button>
          </div>

          <ExpenseVoucherTable
            vouchers={pageVouchers}
            isLoading={isLoading}
            sortField={sortField}
            sortDir={sortDir}
            onSort={handleSort}
            onView={setViewTarget}
          />
          {!isLoading && (
            <DataPagination page={shownPage + 1} totalPages={totalPages} onPageChange={(p) => setPage(p - 1)} />
          )}
        </TabsContent>

        <TabsContent value="categories" className="mt-4 flex flex-col gap-4">
          <ExpenseCategoriesTab
            categories={categories}
            error={categoriesError}
            isManager={isManager}
            onError={setCategoriesError}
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
        onError={setError}
      />
      <CancelExpenseVoucherDialog
        voucher={cancelTarget}
        onClose={() => setCancelTarget(null)}
        onCancelled={reloadVouchers}
        onError={setError}
      />
      <ExpenseVoucherDetailSheet
        voucher={viewTarget}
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
