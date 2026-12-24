import { useCallback, useEffect, useState } from "react"
import { Plus } from "lucide-react"

import { DataPagination } from "@/components/common/DataPagination"
import { PageHeader } from "@/components/common/PageHeader"
import { CreateReceiptVoucherDialog } from "@/components/receiptVouchers/CreateReceiptVoucherDialog"
import { ReceiptCategoriesTab } from "@/components/receiptVouchers/ReceiptCategoriesTab"
import { ReceiptCategoryDialog } from "@/components/receiptVouchers/ReceiptCategoryDialog"
import { ReceiptVoucherDetailSheet } from "@/components/receiptVouchers/ReceiptVoucherDetailSheet"
import { ReceiptVoucherTable } from "@/components/receiptVouchers/ReceiptVoucherTable"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useAuth } from "@/hooks/useAuth"
import { useUrlPage, useUrlState } from "@/hooks/useUrlState"
import { getApiErrorMessage } from "@/lib/apiError"
import { LIST_PAGE_SIZE } from "@/lib/pagination"
import { receiptCategoryService } from "@/services/receiptCategoryService"
import { receiptVoucherService } from "@/services/receiptVoucherService"
import type { ApiReceiptCategory, ApiReceiptVoucher } from "@/types"
import { ReceiptVoucherSummaryCards } from "./ReceiptVoucherSummaryCards"

const SECTION_VALUES = ["vouchers", "categories"] as const

/**
 * Receipt (money-in) vouchers + categories (`/api/v1/receipt-vouchers`, `/api/v1/receipt-categories`).
 * Shared by Manager and Staff; creating/editing/deleting categories is MANAGER-only on the backend,
 * so those controls are not rendered for Staff.
 */
export default function ReceiptVoucherPage() {
  const { user } = useAuth()
  const isManager = user?.role === "MANAGER"

  const [categories, setCategories] = useState<ApiReceiptCategory[]>([])
  const [categoriesLoading, setCategoriesLoading] = useState(true)
  const [categoriesError, setCategoriesError] = useState<string | null>(null)
  /** `key` changes on every open; `editing` is null when creating. */
  const [categoryDialog, setCategoryDialog] = useState<{ open: boolean; key: number; editing: ApiReceiptCategory | null }>({
    open: false,
    key: 0,
    editing: null,
  })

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

  /** `key` changes on every open so the form starts empty. */
  const [createDialog, setCreateDialog] = useState({ open: false, key: 0 })
  const [viewTarget, setViewTarget] = useState<ApiReceiptVoucher | null>(null)

  const loadCategories = useCallback(async () => {
    try {
      setCategories(await receiptCategoryService.list())
      setCategoriesError(null)
    } catch (e) {
      setCategoriesError(getApiErrorMessage(e, "Không tải được danh mục thu."))
    } finally {
      setCategoriesLoading(false)
    }
  }, [])

  function openCategoryDialog(editing: ApiReceiptCategory | null) {
    setCategoryDialog((current) => ({ open: true, key: current.key + 1, editing }))
  }
  function setCategoryDialogOpen(open: boolean) {
    setCategoryDialog((current) => ({ ...current, open }))
  }
  async function handleCategorySaved() {
    setCategoryDialogOpen(false)
    await loadCategories()
  }

  function viewCategoryVouchers(category: ApiReceiptCategory) {
    setCategoryFilter(category.id)
    setPage(0)
    setSection("vouchers")
  }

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

  function setCreateOpen(open: boolean) {
    setCreateDialog((current) => ({ open, key: open ? current.key + 1 : current.key }))
  }

  async function handleCreated() {
    setCreateOpen(false)
    setSummaryKey((k) => k + 1)
    if (page === 0) await loadVouchers()
    else setPage(0)
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Phiếu thu"
        actions={
          section === "vouchers" ? (
            <Button onClick={() => setCreateOpen(true)} disabled={categories.length === 0}>
              <Plus aria-hidden="true" />
              Tạo phiếu thu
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

      <ReceiptVoucherSummaryCards refreshKey={summaryKey} />

      <Tabs value={section} onValueChange={(v) => setSection(v as (typeof SECTION_VALUES)[number])}>
        {/* The category filter sits on the tab row; it only applies to the receipt list. */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <TabsList>
            <TabsTrigger value="vouchers">Phiếu thu</TabsTrigger>
            <TabsTrigger value="categories">Danh mục thu</TabsTrigger>
          </TabsList>
          {section === "vouchers" && (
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
          )}
        </div>

        <TabsContent value="vouchers" className="mt-4 flex flex-col gap-4">
          <ReceiptVoucherTable
            vouchers={vouchers}
            isLoading={isLoading}
            error={error}
            onRetry={() => void loadVouchers()}
            onView={setViewTarget}
          />

          <DataPagination
            page={page + 1}
            totalPages={totalPages}
            onPageChange={(p) => setPage(p - 1)}
          />
        </TabsContent>

        <TabsContent value="categories" className="mt-4 flex flex-col gap-4">
          <ReceiptCategoriesTab
            categories={categories}
            isLoading={categoriesLoading}
            loadError={categoriesError}
            onRetry={() => void loadCategories()}
            isManager={isManager}
            onEdit={openCategoryDialog}
            onViewVouchers={viewCategoryVouchers}
            onDeleted={(id) => {
              if (categoryFilter === id) setCategoryFilter("all")
            }}
            reload={loadCategories}
          />
        </TabsContent>
      </Tabs>

      <CreateReceiptVoucherDialog
        key={createDialog.key}
        open={createDialog.open}
        categories={categories}
        onOpenChange={setCreateOpen}
        onCreated={handleCreated}
      />
      <ReceiptCategoryDialog
        key={categoryDialog.key}
        open={categoryDialog.open}
        editing={categoryDialog.editing}
        onOpenChange={setCategoryDialogOpen}
        onSaved={handleCategorySaved}
      />
      <ReceiptVoucherDetailSheet voucher={viewTarget} onClose={() => setViewTarget(null)} />
    </div>
  )
}
