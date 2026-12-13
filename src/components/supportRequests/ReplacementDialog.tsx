import { useCallback, useEffect, useState } from "react"
import { Loader2, RotateCw } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { LinesSkeleton } from "@/components/ui/skeleton-patterns"
import { getApiErrorCode, getApiErrorMessage } from "@/lib/apiError"
import { formatVND } from "@/lib/format"
import { REPLACEMENT_CAUSE_LABEL, REPLACEMENT_CAUSE_STOCK_NOTE } from "@/lib/supportRequestStatus"
import { supportRequestService } from "@/services/supportRequestService"
import { ApiReplacementCause } from "@/types"
import type { ApiShippingRate, ApiSupportRequest } from "@/types"

const CAUSES = Object.values(ApiReplacementCause)

interface ReplacementDialogProps {
  request: ApiSupportRequest
  open: boolean
  /** `false` only when it is known that no SHIPPING expense category exists. */
  hasShippingCategory: boolean
  onOpenChange: (open: boolean) => void
  onCreated: (updated: ApiSupportRequest) => void
  /** Returns the message to show here, or `null` when the caller already dealt with it. */
  onError: (error: unknown, fallback: string) => string | null
}

/** Free order for the items the customer reported missing: why they were missing, and which carrier ships them. */
export function ReplacementDialog({
  request,
  open,
  hasShippingCategory,
  onOpenChange,
  onCreated,
  onError,
}: ReplacementDialogProps) {
  const [cause, setCause] = useState<ApiReplacementCause | "">("")
  const [rates, setRates] = useState<ApiShippingRate[] | null>(null)
  const [rateId, setRateId] = useState("")
  const [ratesError, setRatesError] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const loadRates = useCallback(async () => {
    setRates(null)
    setRateId("")
    setRatesError(null)
    try {
      setRates(await supportRequestService.replacementRates(request.id))
    } catch (e) {
      setRates([])
      setRatesError(getApiErrorMessage(e, "Không lấy được phí vận chuyển."))
    }
  }, [request.id])

  useEffect(() => {
    if (!open) return
    setCause("")
    setError(null)
    void loadRates()
  }, [open, loadRates])

  async function handleCreate() {
    if (!cause || !rateId) return
    setIsSaving(true)
    setError(null)
    try {
      onCreated(await supportRequestService.createReplacement(request.id, { cause, rateId }))
    } catch (e) {
      const code = getApiErrorCode(e)
      if (code === "INSUFFICIENT_STOCK") {
        setError("Kho không đủ hàng để giao bù. Hãy nhập thêm hàng rồi thử lại, hoặc từ chối yêu cầu.")
      } else {
        setError(onError(e, "Không tạo được đơn giao bù. Vui lòng thử lại."))
        // The carrier's prices moved since the list was read.
        if (code === "SHIPPING_RATE_NOT_FOUND") void loadRates()
      }
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !isSaving && onOpenChange(next)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Tạo đơn giao bù</DialogTitle>
          <DialogDescription>
            Đơn 0đ gồm các sản phẩm khách báo thiếu, gửi tới địa chỉ của đơn gốc. Khách không trả phí; cửa hàng chịu phí vận chuyển.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-2">
          <Label id="replacement-cause">Nguyên nhân *</Label>
          <RadioGroup
            aria-labelledby="replacement-cause"
            value={cause}
            disabled={isSaving}
            onValueChange={(value) => setCause(value as ApiReplacementCause)}
          >
            {CAUSES.map((value) => (
              <label key={value} htmlFor={`cause-${value}`} className="flex cursor-pointer items-start gap-3 rounded-md border p-3 text-sm has-[[data-state=checked]]:border-primary">
                <RadioGroupItem id={`cause-${value}`} value={value} className="mt-0.5" />
                <span className="flex flex-col">
                  <span className="font-medium">{REPLACEMENT_CAUSE_LABEL[value]}</span>
                  <span className="text-xs text-muted-foreground">{REPLACEMENT_CAUSE_STOCK_NOTE[value]}</span>
                </span>
              </label>
            ))}
          </RadioGroup>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="replacement-rate">Đơn vị vận chuyển *</Label>
            <Button type="button" variant="ghost" size="sm" disabled={isSaving || rates === null} onClick={() => void loadRates()}>
              <RotateCw className="size-4" /> Lấy lại giá
            </Button>
          </div>
          {rates === null ? (
            <LinesSkeleton lines={1} />
          ) : ratesError ? (
            <p role="alert" className="text-sm text-destructive">{ratesError}</p>
          ) : rates.length === 0 ? (
            <p className="text-sm text-muted-foreground">Không có đơn vị vận chuyển nào giao được tới địa chỉ này.</p>
          ) : (
            <Select value={rateId} disabled={isSaving} onValueChange={setRateId}>
              <SelectTrigger id="replacement-rate" className="w-full">
                <SelectValue placeholder="Chọn đơn vị vận chuyển" />
              </SelectTrigger>
              <SelectContent>
                {rates.map((rate) => (
                  <SelectItem key={rate.id} value={rate.id}>
                    {rate.carrierName} · {rate.service} · {formatVND(rate.totalFee)} · {rate.expected}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>

        {!hasShippingCategory && (
          <p className="text-sm text-warning">
            Chưa có danh mục phiếu chi loại “Vận chuyển”. Vẫn tạo được đơn, nhưng đơn sẽ không chuyển sang “Đang giao” được cho tới khi có danh mục này.
          </p>
        )}
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" disabled={isSaving} onClick={() => onOpenChange(false)}>
            Đóng
          </Button>
          <Button type="button" disabled={isSaving || !cause || !rateId} onClick={() => void handleCreate()}>
            {isSaving && <Loader2 className="size-4 animate-spin" />}
            Tạo đơn giao bù
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
