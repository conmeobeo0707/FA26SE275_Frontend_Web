import { useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { useInventoryProducts } from "@/hooks/useInventoryProducts"
import { getApiErrorMessage } from "@/lib/apiError"
import { productApiService } from "@/services/productApiService"

/**
 * Manager "Kho hàng" header button: notifies about every low-stock product. It reads the same
 * cached product list as the "Tổng quan tồn kho" tab, so it adds no request of its own.
 */
export function LowStockAlertButton() {
  const { items } = useInventoryProducts()
  const [isSending, setIsSending] = useState(false)
  const canSend = items.some((item) => item.canSendLowStockAlert)

  async function send() {
    setIsSending(true)
    try {
      const summary = await productApiService.sendLowStockAlerts()
      toast.success(`Đã gửi ${summary.notificationsSent} thông báo cho ${summary.lowStockProducts} sản phẩm có tồn thấp.`)
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Không thể gửi cảnh báo tồn kho. Vui lòng thử lại."))
    } finally {
      setIsSending(false)
    }
  }

  return (
    <Button variant="outline" onClick={() => void send()} disabled={isSending || !canSend}>
      {isSending ? "Đang gửi…" : "Gửi cảnh báo tồn thấp"}
    </Button>
  )
}
