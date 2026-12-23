import { useCallback, useEffect, useState } from "react"

import { ConfirmationDialog } from "@/components/common/ConfirmationDialog"
import { DataPagination } from "@/components/common/DataPagination"
import { PageHeader } from "@/components/common/PageHeader"
import { CreateOrderDialog } from "@/components/orders/CreateOrderDialog"
import { RejectQuoteDialog } from "@/components/requestQuotes/RejectQuoteDialog"
import { RequestQuoteDetailSheet } from "@/components/requestQuotes/RequestQuoteDetailSheet"
import { RequestQuoteTable } from "@/components/requestQuotes/RequestQuoteTable"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useAuth } from "@/hooks/useAuth"
import { useRequestQuoteDetail } from "@/hooks/useRequestQuoteDetail"
import { useUrlPage, useUrlState } from "@/hooks/useUrlState"
import { getApiErrorMessage } from "@/lib/apiError"
import { LIST_PAGE_SIZE } from "@/lib/pagination"
import { handlerName, REQUEST_QUOTE_STATUS_LABEL } from "@/lib/requestQuoteStatus"
import { requestQuoteService } from "@/services/requestQuoteService"
import type { ApiOrder, ApiRequestQuoteStatus, ApiRequestQuoteSummary } from "@/types"

import { RequestQuoteSummaryCards } from "./RequestQuoteSummaryCards"

type TabValue = ApiRequestQuoteStatus | "all"

const TABS: { value: TabValue; label: string }[] = [
  { value: "all", label: "Tất cả" },
  { value: "PENDING", label: REQUEST_QUOTE_STATUS_LABEL.PENDING },
  { value: "IN_PROGRESS", label: REQUEST_QUOTE_STATUS_LABEL.IN_PROGRESS },
  { value: "ORDERED", label: REQUEST_QUOTE_STATUS_LABEL.ORDERED },
  { value: "REJECTED", label: REQUEST_QUOTE_STATUS_LABEL.REJECTED },
  { value: "CANCELLED", label: REQUEST_QUOTE_STATUS_LABEL.CANCELLED },
]
const TAB_VALUES = TABS.map((tab) => tab.value)

/** An action that may need the manager-override confirmation before its own dialog opens. */
type GuardedAction = "reject" | "createOrder"

/**
 * Wholesale quote requests (`/api/v1/staff/request-quotes`). Shared by Manager and Staff.
 * The list lives here; the open quote, its permissions and actions live in `useRequestQuoteDetail`.
 */
export default function RequestQuotesPage() {
  const { user } = useAuth()

  // Status tab and page live in the URL (survive reload/Back).
  const [statusTab, setStatusTab] = useUrlState<TabValue>("status", "all", TAB_VALUES)
  const [page, setPage] = useUrlPage()
  const [rows, setRows] = useState<ApiRequestQuoteSummary[]>([])
  const [totalPages, setTotalPages] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  /** Bumped to make `RequestQuoteSummaryCards` reload its snapshot. */
  const [summaryKey, setSummaryKey] = useState(0)

  const [overrideAction, setOverrideAction] = useState<GuardedAction | null>(null)
  /** The action whose dialog is open; `key` changes on every open so the reject form starts empty. */
  const [dialog, setDialog] = useState<{ action: GuardedAction | null; key: number }>({ action: null, key: 0 })

  const loadList = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const result = await requestQuoteService.list({
        status: statusTab === "all" ? undefined : statusTab,
        page,
        size: LIST_PAGE_SIZE,
      })
      setRows(result.content)
      setTotalPages(result.totalPages)
    } catch (e) {
      setError(getApiErrorMessage(e, "Không tải được danh sách yêu cầu đặt sỉ."))
    } finally {
      setIsLoading(false)
    }
  }, [statusTab, page])

  useEffect(() => {
    loadList()
  }, [loadList])

  const refresh = useCallback(async () => {
    setSummaryKey((k) => k + 1)
    await loadList()
  }, [loadList])

  const detail = useRequestQuoteDetail({ refresh })
  const { quote } = detail

  function openAction(action: GuardedAction) {
    if (detail.isOverride) setOverrideAction(action)
    else startAction(action)
  }
  function startAction(action: GuardedAction) {
    setDialog((current) => ({ action, key: current.key + 1 }))
  }
  function closeDialog() {
    setDialog((current) => ({ ...current, action: null }))
  }

  function handleOrderCreated(order: ApiOrder) {
    closeDialog()
    void detail.completeOrder(order)
  }

  function changeTab(value: TabValue) {
    setStatusTab(value)
    setPage(0)
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Yêu cầu đặt sỉ" />

      <RequestQuoteSummaryCards refreshKey={summaryKey} />

      {error && <p className="text-sm text-destructive">{error}</p>}

      <Tabs value={statusTab} onValueChange={(value) => changeTab(value as TabValue)}>
        <TabsList className="h-auto flex-wrap">
          {TABS.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value}>
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <RequestQuoteTable
        rows={rows}
        isLoading={isLoading}
        statusTab={statusTab}
        currentUserId={user?.id}
        onView={detail.select}
      />

      <DataPagination page={page + 1} totalPages={totalPages} onPageChange={(p) => setPage(p - 1)} />

      <RequestQuoteDetailSheet
        detail={detail}
        onReject={() => openAction("reject")}
        onCreateOrder={() => openAction("createOrder")}
      />

      <ConfirmationDialog
        open={overrideAction !== null}
        title="Thao tác trên yêu cầu của người khác?"
        description={`Yêu cầu đang do ${handlerName(quote?.handledBy)} xử lý. Bạn vẫn muốn tiếp tục?`}
        confirmLabel="Tiếp tục"
        onOpenChange={(open) => !open && setOverrideAction(null)}
        onConfirm={() => {
          const action = overrideAction
          setOverrideAction(null)
          if (action) startAction(action)
        }}
      />

      <RejectQuoteDialog
        key={dialog.key}
        open={dialog.action === "reject"}
        isLoading={detail.isActing}
        onOpenChange={(open) => !open && closeDialog()}
        onReject={(reason) => detail.reject(reason, closeDialog)}
      />

      {quote && (
        <CreateOrderDialog
          open={dialog.action === "createOrder"}
          onOpenChange={(open) => !open && closeDialog()}
          onCreated={handleOrderCreated}
          initialQuote={{
            requestQuoteId: quote.id,
            customerId: quote.customerId,
            contactName: quote.contactName,
            contactPhone: quote.contactPhone,
            items: quote.items,
          }}
        />
      )}
    </div>
  )
}
