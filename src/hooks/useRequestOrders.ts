import { useCallback, useEffect, useRef, useState } from "react"

import { staffOrderService } from "@/services/staffOrderService"
import type { ApiOrder } from "@/types"

/** `undefined` = still loading, `null` = couldn't be loaded. */
export type RequestOrders = Record<string, ApiOrder | null | undefined>

/**
 * BE-FALLBACK: a support request carries only `orderId`, so the order code, receiver and item names come from one
 * `GET /staff/orders/{id}` per order shown (at most a page of 10). Orders already loaded are reused; a failed one is
 * tried again the next time the ids change. Drop this once `SupportRequestResponse` includes them.
 */
export function useRequestOrders(orderIds: string[]) {
  const [orders, setOrders] = useState<RequestOrders>({})
  const requested = useRef(new Set<string>())

  const refresh = useCallback(async (orderId: string) => {
    requested.current.add(orderId)
    try {
      const order = await staffOrderService.get(orderId)
      setOrders((current) => ({ ...current, [orderId]: order }))
    } catch {
      requested.current.delete(orderId)
      // Keep what is already shown if only a refresh failed.
      setOrders((current) => ({ ...current, [orderId]: current[orderId] ?? null }))
    }
  }, [])

  const key = [...new Set(orderIds)].join(",")
  useEffect(() => {
    for (const id of key ? key.split(",") : []) if (!requested.current.has(id)) void refresh(id)
  }, [key, refresh])

  return { orders, refresh }
}
