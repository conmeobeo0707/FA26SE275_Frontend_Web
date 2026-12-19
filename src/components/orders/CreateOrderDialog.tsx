import { useEffect, useState } from "react"
import { useQuery } from "@tanstack/react-query"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { getApiErrorCode, getApiErrorMessage } from "@/lib/apiError"
import { formatNumber, formatVND } from "@/lib/format"
import { requestQuoteService } from "@/services/requestQuoteService"
import { staffCustomerAddressService } from "@/services/staffCustomerAddressService"
import { readChangedQuotePrice, staffOrderService } from "@/services/staffOrderService"
import type {
  ApiCustomerAddress,
  ApiOrder,
  ApiOrderPaymentMethod,
  ApiRequestQuoteCheckoutPrice,
  ApiRequestQuoteItem,
  ApiShippingRate,
} from "@/types"

const NOTE_MAX = 500
const MAX_ORDER_QUANTITY = 1000

/** The already-claimed wholesale quote the order is made from. */
export interface CreateOrderInitialQuote {
  /** Sent as `requestQuoteId` so BE links the order and moves the quote to ORDERED. */
  requestQuoteId: string
  customerId: string
  contactName: string | null
  contactPhone: string
  items: ApiRequestQuoteItem[]
}

interface CreateOrderDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreated: (order: ApiOrder) => void
  initialQuote: CreateOrderInitialQuote
}

/**
 * Staff/manager turns a wholesale quote into an order (`POST /api/v1/staff/orders`). Its items must be ordered exactly as
 * requested, at the price the BE worked out.
 */
export function CreateOrderDialog({ open, onOpenChange, onCreated, initialQuote }: CreateOrderDialogProps) {
  const [addresses, setAddresses] = useState<ApiCustomerAddress[] | null>(null)
  const [addressId, setAddressId] = useState("")
  const [paymentMethod, setPaymentMethod] = useState<ApiOrderPaymentMethod>("COD")
  const [voucherCode, setVoucherCode] = useState("")
  const [note, setNote] = useState("")
  const [rates, setRates] = useState<ApiShippingRate[]>([])
  const [rateId, setRateId] = useState("")

  const [isLoadingAddresses, setIsLoadingAddresses] = useState(false)
  const [isLoadingRates, setIsLoadingRates] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirmedPrice, setConfirmedPrice] = useState<ApiRequestQuoteCheckoutPrice | null>(null)
  const [changedPrice, setChangedPrice] = useState<ApiRequestQuoteCheckoutPrice | null>(null)
  const { requestQuoteId: quoteId, customerId, items } = initialQuote
  const priceQuery = useQuery({
    queryKey: ["quote-order-pricing", quoteId, paymentMethod],
    queryFn: () => requestQuoteService.orderPricing(quoteId, paymentMethod),
    enabled: open,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: false,
  })
  const checkoutPrice = confirmedPrice ?? priceQuery.data
  const pricingPreview = checkoutPrice?.pricingPreview
  const visiblePricing = changedPrice?.pricingPreview ?? pricingPreview
  const quoteLinePrices = new Map(visiblePricing?.items.map((line) => [line.productUnitId, line]))
  const quotePriceBlocked =
    visiblePricing?.productsTotal == null ||
    Boolean(changedPrice) ||
    (!confirmedPrice && (priceQuery.isFetching || priceQuery.isError))

  useEffect(() => {
    if (open) void loadAddresses()
    // Keyed on the quote id: the parent passes a fresh object each render, which would otherwise re-run this.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, quoteId])

  function reset() {
    setAddresses(null)
    setAddressId("")
    setPaymentMethod("COD")
    setConfirmedPrice(null)
    setChangedPrice(null)
    setVoucherCode("")
    setNote("")
    setRates([])
    setRateId("")
    setError(null)
  }

  function handleOpenChange(next: boolean) {
    if (!next) reset()
    onOpenChange(next)
  }

  // Anything that changes what a shipping quote is based on invalidates the chosen quote.
  function invalidateRates() {
    setRates([])
    setRateId("")
  }

  function updatePaymentMethod(method: ApiOrderPaymentMethod) {
    setPaymentMethod(method)
    setConfirmedPrice(null)
    setChangedPrice(null)
    setError(null)
    invalidateRates()
  }

  function handlePriceChange(error: unknown): boolean {
    const current = readChangedQuotePrice(error)
    if (!current) return false
    setChangedPrice(current)
    invalidateRates()
    return true
  }

  async function loadAddresses() {
    setError(null)
    setAddressId("")
    invalidateRates()
    setIsLoadingAddresses(true)
    try {
      const list = await staffCustomerAddressService.list(customerId)
      setAddresses(list)
      const preferred = list.find((a) => a.defaultAddress) ?? list[0]
      if (preferred) setAddressId(preferred.id)
      else setError("Khách hàng này chưa có địa chỉ nào được lưu.")
    } catch (e) {
      setAddresses(null)
      setError(getApiErrorMessage(e, "Không tải được địa chỉ của khách hàng.", { 404: "Không tìm thấy khách hàng." }))
    } finally {
      setIsLoadingAddresses(false)
    }
  }

  const address = addresses?.find((a) => a.id === addressId)

  function findItemsError(): string | null {
    if (items.length === 0) return "Yêu cầu này không có sản phẩm nào."
    if (items.some((item) => item.quantity < 1 || item.quantity > MAX_ORDER_QUANTITY)) {
      return `Số lượng mỗi sản phẩm phải từ 1 đến ${MAX_ORDER_QUANTITY}.`
    }
    return null
  }

  async function loadRates() {
    if (!address) {
      setError("Hãy chọn địa chỉ giao hàng trước.")
      return
    }
    const itemsError = findItemsError()
    if (itemsError) {
      setError(itemsError)
      return
    }
    if (quotePriceBlocked || !checkoutPrice) return
    setError(null)
    setIsLoadingRates(true)
    try {
      const result = await staffOrderService.quoteShippingRates({
        requestQuoteId: quoteId,
        priceToken: checkoutPrice.priceToken,
        paymentMethod,
        provinceCode: address.provinceCode,
        districtCode: address.districtCode,
        wardCode: address.wardCode,
      })
      setRates(result)
      setRateId(result[0]?.id ?? "")
      if (result.length === 0) setError("Không có đơn vị vận chuyển nào cho địa chỉ này.")
    } catch (e) {
      if (handlePriceChange(e)) return
      // BE `resolveLines` rejects inactive / not-for-sale units before quoting shipping.
      setError(
        getApiErrorCode(e) === "PRODUCT_NOT_AVAILABLE"
          ? "Không thể lấy phí vận chuyển vì có sản phẩm trong đơn hiện không còn bán."
          : getApiErrorMessage(e, "Không lấy được phí vận chuyển."),
      )
    } finally {
      setIsLoadingRates(false)
    }
  }

  const rate = rates.find((r) => r.id === rateId)

  async function handleSubmit() {
    if (!address) return setError("Hãy chọn địa chỉ giao hàng.")
    if (quotePriceBlocked || !checkoutPrice) return
    const itemsError = findItemsError()
    if (itemsError) return setError(itemsError)
    if (note.length > NOTE_MAX) return setError(`Ghi chú tối đa ${NOTE_MAX} ký tự.`)
    if (address.receiverName.length > 150) return setError("Tên người nhận quá dài (tối đa 150 ký tự).")
    if (!rate) return setError("Hãy lấy phí vận chuyển và chọn một đơn vị vận chuyển.")

    setIsSaving(true)
    setError(null)
    try {
      const created = await staffOrderService.create({
        customerId,
        requestQuoteId: quoteId,
        priceToken: checkoutPrice.priceToken,
        order: {
          paymentMethod,
          note: note.trim() || undefined,
          receiverName: address.receiverName,
          receiverPhone: address.receiverPhone,
          provinceCode: address.provinceCode,
          districtCode: address.districtCode,
          wardCode: address.wardCode,
          addressDetail: address.addressDetail,
          fullAddress: address.fullAddress,
          shippingRateId: rate.id,
          voucherCode: voucherCode || undefined,
          items: items.map(({ productUnitId, quantity }) => ({ productUnitId, quantity })),
        },
      })
      onCreated(created)
      handleOpenChange(false)
    } catch (e) {
      if (handlePriceChange(e)) return
      const code = getApiErrorCode(e)
      if (code === "PRODUCT_NOT_AVAILABLE") {
        setError("Không thể tạo đơn vì có sản phẩm trong yêu cầu hiện không còn bán. Hãy liên hệ khách hoặc từ chối yêu cầu.")
        return
      }
      if (code === "CONFLICT") {
        // Stock (usually the near-expiry lots) moved while the order was being made: price it again, keep what was typed.
        setConfirmedPrice(null)
        invalidateRates()
        setError("Hàng giảm giá hoặc tồn kho vừa thay đổi. Hãy kiểm tra lại giá, lấy lại phí vận chuyển rồi tạo đơn.")
        await priceQuery.refetch()
        return
      }
      setError(
        getApiErrorMessage(e, "Không tạo được đơn hàng.", {
          404: "Không tìm thấy khách hàng hoặc sản phẩm.",
          409: "Tồn kho không đủ hoặc dữ liệu đã thay đổi, vui lòng kiểm tra lại.",
        }),
      )
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => {
      if (next || (!isSaving && !isLoadingRates)) handleOpenChange(next)
    }}>
      <DialogContent className="flex max-h-[90vh] flex-col sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Tạo đơn từ yêu cầu đặt sỉ</DialogTitle>
          <DialogDescription>Kiểm tra giá đặt sỉ và chọn phương thức thanh toán.</DialogDescription>
        </DialogHeader>

        <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto pr-1">
          {error && <p className="text-sm text-destructive">{error}</p>}

          <div className="flex flex-col gap-2">
            <p className="text-sm font-medium">Khách hàng</p>
            <p className="rounded-md border p-2 text-sm">
              {initialQuote.contactName ?? "Khách đặt sỉ"} · {initialQuote.contactPhone}
            </p>
            {isLoadingAddresses && <p className="text-sm text-muted-foreground">Đang tải địa chỉ giao hàng…</p>}
            {addresses && addresses.length > 0 && (
              <Select
                value={addressId}
                disabled={isSaving || isLoadingRates}
                onValueChange={(v) => {
                  setAddressId(v)
                  invalidateRates()
                }}
              >
                <SelectTrigger aria-label="Địa chỉ giao hàng" className="w-full">
                  <SelectValue placeholder="Chọn địa chỉ giao hàng" />
                </SelectTrigger>
                <SelectContent>
                  {addresses.map((a) => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.receiverName} · {a.receiverPhone} · {a.fullAddress}
                      {a.defaultAddress ? " (mặc định)" : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <p className="text-sm font-medium">Sản phẩm</p>
            {priceQuery.isFetching && !confirmedPrice && <p className="text-sm text-muted-foreground">Đang tính giá đặt sỉ…</p>}
            {priceQuery.isError && !confirmedPrice && (
              <div role="alert" className="flex flex-wrap items-center justify-between gap-2 text-sm text-destructive">
                <p>{getApiErrorMessage(priceQuery.error, "Không tải được giá đặt sỉ.")}</p>
                <Button type="button" size="sm" variant="outline" onClick={() => void priceQuery.refetch()}>Thử lại</Button>
              </div>
            )}
            {changedPrice && (
              <div role="alert" className="grid gap-2 rounded-md border border-warning/40 bg-warning/10 p-3 text-sm">
                <p className="font-medium">Giá đặt sỉ đã thay đổi</p>
                <p>Tiền hàng trước đó {pricingPreview?.productsTotal == null ? "—" : formatVND(pricingPreview.productsTotal)}</p>
                <p>Tiền hàng mới {changedPrice.pricingPreview.productsTotal == null ? "—" : formatVND(changedPrice.pricingPreview.productsTotal)}</p>
                <Button type="button" size="sm" className="justify-self-start" onClick={() => {
                  setConfirmedPrice(changedPrice)
                  setChangedPrice(null)
                }}>Xác nhận giá mới</Button>
              </div>
            )}
            <ul className="divide-y rounded-md border text-sm">
              {items.map((item) => {
                const price = quoteLinePrices.get(item.productUnitId)
                const regular = item.quantity - (price?.expiryDiscountQuantity ?? 0)
                return (
                  <li key={item.productUnitId} className="flex items-start justify-between gap-4 p-3">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{item.productName ?? "Sản phẩm không còn tồn tại"}</p>
                      <p className="text-xs text-muted-foreground">
                        {[item.sku, item.unitName].filter(Boolean).join(" · ") || "—"}
                      </p>
                      {price?.wholesaleDiscountPercent != null && (
                        <p className="text-xs text-muted-foreground">
                          Bậc sỉ {formatNumber(price.wholesaleDiscountPercent)}%
                        </p>
                      )}
                      {price && regular > 0 && (
                        <p className="text-xs text-muted-foreground">{regular} × {formatVND(price.unitPrice)}</p>
                      )}
                      {price && price.expiryDiscountQuantity > 0 && price.expiryDiscountUnitPrice != null && (
                        <p className="text-xs text-warning">
                          {price.expiryDiscountQuantity} × {formatVND(price.expiryDiscountUnitPrice)} · Cận hạn
                        </p>
                      )}
                      {visiblePricing && !price && <p className="text-xs text-destructive">Chưa thể tính giá cho đơn vị này.</p>}
                      {price?.insufficientStock && <p className="text-xs text-destructive">Tồn kho chưa đủ cho yêu cầu này.</p>}
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="font-medium">× {item.quantity}</p>
                      {price && <p className="text-xs text-muted-foreground">{formatVND(price.lineTotal)}</p>}
                    </div>
                  </li>
                )
              })}
            </ul>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="order-payment-method">Phương thức thanh toán</Label>
              <Select
                value={paymentMethod}
                disabled={isSaving || isLoadingRates}
                onValueChange={(v) => updatePaymentMethod(v as ApiOrderPaymentMethod)}
              >
                <SelectTrigger id="order-payment-method" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="COD">COD</SelectItem>
                  <SelectItem value="PAYOS">Chuyển khoản</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="co-voucher">Mã voucher</Label>
              <Input
                id="co-voucher"
                maxLength={50}
                placeholder="Không bắt buộc"
                className="font-mono uppercase placeholder:font-sans placeholder:normal-case"
                value={voucherCode}
                onChange={(e) => setVoucherCode(e.target.value.replace(/\s/g, "").toUpperCase())}
              />
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="order-shipping">Vận chuyển</Label>
              <Button type="button" variant="outline" size="sm"
                disabled={isLoadingRates || isSaving || quotePriceBlocked} onClick={loadRates}>
                Lấy phí vận chuyển
              </Button>
            </div>
            {rates.length > 0 && (
              <Select value={rateId} onValueChange={setRateId}>
                <SelectTrigger id="order-shipping" className="w-full">
                  <SelectValue placeholder="Chọn đơn vị vận chuyển" />
                </SelectTrigger>
                <SelectContent>
                  {rates.map((r) => (
                    <SelectItem key={r.id} value={r.id}>
                      {r.carrierName} · {r.service} · {formatVND(r.totalFee + (r.codFee ?? 0))} · {r.expected}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="co-note">Ghi chú</Label>
            <Textarea id="co-note" maxLength={NOTE_MAX} value={note} onChange={(e) => setNote(e.target.value)} />
          </div>

          <div className="flex flex-col gap-1 rounded-lg border p-3 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Tiền hàng đã giảm</span>
              <span>{visiblePricing?.productsTotal == null ? "—" : formatVND(visiblePricing.productsTotal)}</span>
            </div>
            {visiblePricing?.discountAmount != null && visiblePricing.discountAmount > 0 && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Đã giảm trên giá sản phẩm</span>
                <span>−{formatVND(visiblePricing.discountAmount)}</span>
              </div>
            )}
            {voucherCode && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  Voucher <span className="font-mono text-foreground">{voucherCode}</span>
                </span>
                <span className="text-muted-foreground">Tính khi tạo đơn</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-muted-foreground">Phí vận chuyển</span>
              <span>{rate ? formatVND(rate.totalFee + (rate.codFee ?? 0)) : "—"}</span>
            </div>
            {rate && visiblePricing?.productsTotal != null && (
              <div className="flex justify-between border-t pt-2 font-semibold">
                <span>{voucherCode ? "Tổng trước voucher" : "Tổng dự kiến"}</span>
                <span>{formatVND(visiblePricing.productsTotal + rate.totalFee + (rate.codFee ?? 0))}</span>
              </div>
            )}
            <p className="pt-1 text-xs text-muted-foreground">Tổng chính xác do hệ thống tính khi tạo đơn.</p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => handleOpenChange(false)} disabled={isSaving || isLoadingRates}>
            Đóng
          </Button>
          <Button onClick={handleSubmit} disabled={isSaving || isLoadingRates || quotePriceBlocked}>
            Tạo đơn
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
