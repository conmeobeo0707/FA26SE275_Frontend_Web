import { useEffect, useState } from "react"

import { staffOrderService } from "@/services/staffOrderService"
import type { ApiOrder } from "@/types"

/**
 * The order behind the open support request: its item names, receiver and how far it has got aren't in the request.
 * Read again each time a request is opened, since the order's status matters for a late-delivery complaint.
 * `undefined` = still loading (or nothing open), `null` = couldn't be loaded.
 */
export function useRequestOrder(orderId: string | undefined): ApiOrder | null | undefined {
  const [loaded, setLoaded] = useState<{ id: string; order: ApiOrder | null } | null>(null)

  useEffect(() => {
    if (!orderId) return
    let cancelled = false
    staffOrderService.get(orderId).then(
      (order) => !cancelled && setLoaded({ id: orderId, order }),
      // Keep what is already shown if only a re-read failed.
      () => !cancelled && setLoaded((current) => (current?.id === orderId ? current : { id: orderId, order: null })),
    )
    return () => {
      cancelled = true
    }
  }, [orderId])

  return loaded && loaded.id === orderId ? loaded.order : undefined
}
