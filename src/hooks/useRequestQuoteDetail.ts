import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"

import { useAuth } from "@/hooks/useAuth"
import { useUrlOptionalState } from "@/hooks/useUrlState"
import { getApiErrorCode, getApiErrorMessage } from "@/lib/apiError"
import { requestQuoteService } from "@/services/requestQuoteService"
import type { ApiOrder, ApiRequestQuote } from "@/types"

/** Error codes meaning "the quote changed under you": toast, then reload everything to show the real state. */
const STALE_CODES = new Set(["REQUEST_QUOTE_ALREADY_HANDLED", "REQUEST_QUOTE_INVALID_STATUS_TRANSITION"])

export type RequestQuoteDetailState = ReturnType<typeof useRequestQuoteDetail>

/**
 * The quote open in the detail sheet, what the current user may do with it, and those actions.
 *
 * Permission model, as implemented by the backend:
 * - claim: anyone, only while PENDING (409 otherwise — someone else claimed it, or the customer cancelled).
 * - reject while PENDING: anyone (the rejecter becomes `handledBy`).
 * - ordered / reject / create order while IN_PROGRESS: only the handler, or any MANAGER (403 otherwise).
 */
export function useRequestQuoteDetail({ refresh }: { /** Reloads the list and the KPI cards. */ refresh: () => Promise<void> }) {
  const { user } = useAuth()
  // The open quote lives in the URL: it survives reload/Back, and notifications link to `?quote=`.
  const [selectedId, setSelectedId] = useUrlOptionalState("quote")
  const [quote, setQuote] = useState<ApiRequestQuote | null>(null)
  const [isDetailLoading, setIsDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState<string | null>(null)
  /** Id of the quote an action is running on. */
  const [actingId, setActingId] = useState<string | null>(null)

  const loadDetail = useCallback(async (id: string) => {
    setIsDetailLoading(true)
    setDetailError(null)
    try {
      setQuote(await requestQuoteService.get(id))
    } catch (e) {
      setDetailError(getApiErrorMessage(e, "Không tải được chi tiết yêu cầu.", { 404: "Không tìm thấy yêu cầu này." }))
    } finally {
      setIsDetailLoading(false)
    }
  }, [])

  useEffect(() => {
    if (selectedId) loadDetail(selectedId)
    else setQuote(null)
  }, [selectedId, loadDetail])

  // The customer may edit a PENDING quote (contact, note, items) while it is open here: reload it when the
  // staff member comes back to this browser tab, so nobody claims it on stale data.
  useEffect(() => {
    if (!selectedId) return
    const onFocus = () => {
      if (document.visibilityState === "visible") loadDetail(selectedId)
    }
    window.addEventListener("focus", onFocus)
    document.addEventListener("visibilitychange", onFocus)
    return () => {
      window.removeEventListener("focus", onFocus)
      document.removeEventListener("visibilitychange", onFocus)
    }
  }, [selectedId, loadDetail])

  /** After a successful action: put the fresh quote in the pane and refresh the page around it. */
  async function applyUpdated(updated: ApiRequestQuote) {
    if (updated.id === selectedId) setQuote(updated)
    await refresh()
  }

  /**
   * Shared error handling for claim / reject. Stale-state and not-found errors are toasted and
   * trigger a full refresh (returns `null`: nothing left to show inline); anything else is returned as a
   * message for the caller to show where the user is looking.
   */
  async function handleActionError(e: unknown, id: string, fallback: string): Promise<string | null> {
    const code = getApiErrorCode(e)
    const message = getApiErrorMessage(e, fallback)
    if (code && STALE_CODES.has(code)) {
      toast.error(message)
      await Promise.all([refresh(), id === selectedId ? loadDetail(id) : Promise.resolve()])
      return null
    }
    if (code === "REQUEST_QUOTE_NOT_FOUND") {
      toast.error(message)
      if (id === selectedId) setSelectedId(null)
      await refresh()
      return null
    }
    return message
  }

  async function claim(id: string) {
    setActingId(id)
    setDetailError(null)
    try {
      const updated = await requestQuoteService.claim(id)
      toast.success("Đã nhận xử lý yêu cầu. Hãy liên hệ khách để xác nhận đơn.")
      if (id !== selectedId) setSelectedId(id)
      setQuote(updated)
      await refresh()
    } catch (e) {
      const message = await handleActionError(e, id, "Không nhận được yêu cầu.")
      if (message) {
        if (id === selectedId) setDetailError(message)
        else toast.error(message)
      }
    } finally {
      setActingId(null)
    }
  }

  /** Resolves to the message to show in the reject dialog, or `null` when the dialog should be closed. */
  async function reject(reason: string, closeDialog: () => void): Promise<string | null> {
    if (!quote) return null
    setActingId(quote.id)
    try {
      const updated = await requestQuoteService.reject(quote.id, { reason })
      closeDialog()
      toast.success("Đã từ chối yêu cầu. Khách hàng sẽ nhận được thông báo kèm lý do.")
      await applyUpdated(updated)
      return null
    } catch (e) {
      const message = await handleActionError(e, quote.id, "Không từ chối được yêu cầu.")
      if (!message) closeDialog()
      return message
    } finally {
      setActingId(null)
    }
  }

  /**
   * Called after `CreateOrderDialog` created the order with `requestQuoteId`: BE links it and moves the
   * quote to ORDERED itself. Fallback for a BE without that support (it silently ignores the field):
   * if the quote is still not ORDERED, mark it by hand. Remove once BE 2026-12-04 is live.
   */
  async function completeOrder(order: ApiOrder) {
    if (!quote) return
    try {
      let updated = await requestQuoteService.get(quote.id)
      if (updated.status !== "ORDERED") {
        updated = await requestQuoteService.markOrdered(quote.id, { resultNote: `Đơn ${order.code}` })
      }
      toast.success(`Đã tạo đơn ${order.code} từ yêu cầu đặt sỉ.`)
      await applyUpdated(updated)
    } catch (e) {
      setDetailError(getApiErrorMessage(e, "Đã tạo đơn nhưng không đánh dấu được yêu cầu là đã tạo đơn."))
    }
  }

  const isHandler = !!quote && !!user && quote.handledBy?.id === user.id
  const isManager = user?.role === "MANAGER"
  const canClaim = quote?.status === "PENDING"
  const canAct = quote?.status === "IN_PROGRESS" && (isHandler || isManager)

  return {
    selectedId,
    select: (id: string) => setSelectedId(id),
    close: () => setSelectedId(null),
    quote,
    isLoading: isDetailLoading,
    error: detailError,
    isActing: actingId !== null,
    isHandler,
    canClaim,
    canAct,
    canReject: canClaim || canAct,
    /** A manager acting on a quote another staff member holds: ask before overriding. */
    isOverride: quote?.status === "IN_PROGRESS" && isManager && !isHandler,
    claim,
    reject,
    completeOrder,
  }
}
