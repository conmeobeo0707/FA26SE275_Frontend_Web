import { useEffect, useMemo, useState } from "react"
import { Plus, Trash2 } from "lucide-react"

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
import { formatVND } from "@/lib/format"
import { productApiService } from "@/services/productApiService"
import { shippingService } from "@/services/shippingService"
import { staffCustomerAddressService } from "@/services/staffCustomerAddressService"
import { staffCustomerService } from "@/services/staffCustomerService"
import { staffOrderService } from "@/services/staffOrderService"
import type {
  ApiCustomerAddress,
  ApiOrder,
  ApiOrderPaymentMethod,
  ApiProduct,
  ApiRequestQuoteItem,
  ApiShippingRate,
  ProductUnit,
  StaffCustomerSummaryResponse,
} from "@/types"

const PHONE_RE = /^[+0-9][0-9\s]{6,14}$/
const NOTE_MAX = 500
const MAX_ORDER_QUANTITY = 1000

function availableQuantity(product: ApiProduct, unit: ProductUnit): number | undefined {
  if (unit.availableQuantity !== undefined) return unit.availableQuantity
  const scaledFactor = Math.round(unit.conversionFactor * 100)
  if (product.saleableQuantity === undefined || scaledFactor <= 0) return undefined
  const scaledStock = Math.round(product.saleableQuantity * 100)
  return Math.max(0, Math.floor(scaledStock / scaledFactor))
}

interface Line {
  key: number
  productId: string
  unitId: string
  quantity: string
}

interface SelectedCustomer {
  customerId: string
  fullName: string
  phone: string
}

/** Prefill source when opening the dialog from an already-claimed wholesale quote. */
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
  initialQuote?: CreateOrderInitialQuote | null
}

let lineKey = 0
const newLine = (): Line => ({ key: ++lineKey, productId: "", unitId: "", quantity: "1" })
const lineFromQuoteItem = (item: ApiRequestQuoteItem): Line => ({
  key: ++lineKey,
  productId: item.productId ?? "",
  unitId: item.productUnitId,
  quantity: String(item.quantity),
})

/** Staff/manager creates an order on behalf of a customer (`POST /api/v1/staff/orders`). */
export function CreateOrderDialog({ open, onOpenChange, onCreated, initialQuote }: CreateOrderDialogProps) {
  const [products, setProducts] = useState<ApiProduct[]>([])
  const [customerQuery, setCustomerQuery] = useState("")
  const [customerResults, setCustomerResults] = useState<StaffCustomerSummaryResponse[] | null>(null)
  const [selectedCustomer, setSelectedCustomer] = useState<SelectedCustomer | null>(null)
  const [addresses, setAddresses] = useState<ApiCustomerAddress[] | null>(null)
  const [addressId, setAddressId] = useState("")
  const [lines, setLines] = useState<Line[]>([newLine()])
  const [paymentMethod, setPaymentMethod] = useState<ApiOrderPaymentMethod>("COD")
  const [discount, setDiscount] = useState("")
  const [voucherCode, setVoucherCode] = useState("")
  const [note, setNote] = useState("")
  const [rates, setRates] = useState<ApiShippingRate[]>([])
  const [rateId, setRateId] = useState("")

  const [isSearchingCustomers, setIsSearchingCustomers] = useState(false)
  const [isLoadingAddresses, setIsLoadingAddresses] = useState(false)
  const [isLoadingRates, setIsLoadingRates] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    let cancelled = false
    setProducts([])
    productApiService
      .listAll({ status: "ACTIVE", sort: "name,asc" })
      .then((list) => {
        if (!cancelled) setProducts(list.filter((p) => p.status === "ACTIVE"))
      })
      .catch(() => {
        if (!cancelled) setError("Không tải được danh sách sản phẩm.")
      })
    return () => { cancelled = true }
  }, [open])

  useEffect(() => {
    if (!open || !initialQuote) return
    setSelectedCustomer({
      customerId: initialQuote.customerId,
      fullName: initialQuote.contactName ?? "Khách đặt sỉ",
      phone: initialQuote.contactPhone,
    })
    setLines(initialQuote.items.length > 0 ? initialQuote.items.map(lineFromQuoteItem) : [newLine()])
    loadAddressesFor(initialQuote.customerId)
    // Keyed on the quote id: the parent passes a fresh object each render, which would otherwise re-run this.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialQuote?.requestQuoteId])

  /** Lines come from the customer's wholesale quote and must be ordered exactly as requested. */
  const isFromQuote = Boolean(initialQuote)

  function reset() {
    setCustomerQuery("")
    setCustomerResults(null)
    setSelectedCustomer(null)
    setAddresses(null)
    setAddressId("")
    setLines([newLine()])
    setPaymentMethod("COD")
    setDiscount("")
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

  async function searchCustomers() {
    const q = customerQuery.trim()
    if (!q) return setError("Nhập số điện thoại hoặc tên khách hàng để tìm.")
    setError(null)
    setIsSearchingCustomers(true)
    setCustomerResults(null)
    try {
      const page = await staffCustomerService.search(PHONE_RE.test(q) ? { phone: q } : { keyword: q })
      setCustomerResults(page.content)
      if (page.content.length === 0) setError("Không tìm thấy khách hàng phù hợp.")
    } catch (e) {
      setError(getApiErrorMessage(e, "Không tìm được khách hàng."))
    } finally {
      setIsSearchingCustomers(false)
    }
  }

  async function loadAddressesFor(customerId: string) {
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

  function selectCustomer(customer: StaffCustomerSummaryResponse) {
    setSelectedCustomer({ customerId: customer.customerId, fullName: customer.fullName, phone: customer.phone })
    setCustomerResults(null)
    loadAddressesFor(customer.customerId)
  }

  function changeCustomer() {
    setSelectedCustomer(null)
    setCustomerResults(null)
    setAddresses(null)
    setAddressId("")
    invalidateRates()
  }

  const address = addresses?.find((a) => a.id === addressId)

  function updateLine(key: number, patch: Partial<Line>) {
    setLines((prev) => prev.map((l) => (l.key === key ? { ...l, ...patch } : l)))
    invalidateRates()
  }

  function saleUnits(productId: string) {
    const product = products.find((p) => p.productId === productId)
    if (!product) return []
    return product.units
      .filter((unit) => unit.sale !== false && (!unit.status || unit.status === "ACTIVE"))
      .map((unit) => ({ ...unit, availableQuantity: availableQuantity(product, unit) }))
  }

  const parsedItems = useMemo(
    () =>
      lines.map((l) => ({
        productUnitId: l.unitId,
        quantity: Number(l.quantity),
        raw: l,
      })),
    [lines],
  )

  /** `checkStock: false` skips the sellable/stock checks, so a quote order can still be quoted for shipping and only fails at submit. */
  function validateItems({ checkStock = true }: { checkStock?: boolean } = {}): string | null {
    if (parsedItems.length === 0) return "Cần ít nhất một sản phẩm."
    for (const item of parsedItems) {
      if (!item.productUnitId) return "Mỗi dòng cần chọn sản phẩm và đơn vị."
      if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > MAX_ORDER_QUANTITY) {
        return "Số lượng phải là số nguyên từ 1 đến 1000."
      }
      if (!checkStock) continue
      const unit = saleUnits(item.raw.productId).find((u) => u.unitId === item.productUnitId)
      if (!unit) {
        return isFromQuote
          ? "Có sản phẩm trong yêu cầu không còn bán được. Hãy liên hệ khách hoặc từ chối yêu cầu."
          : "Có sản phẩm hoặc đơn vị không còn bán được. Hãy chọn lại."
      }
      if (unit.availableQuantity !== undefined && item.quantity > unit.availableQuantity) {
        const name = products.find((p) => p.productId === item.raw.productId)?.name
        return isFromQuote
          ? `${name} chỉ còn ${unit.availableQuantity} ${unit.unitName}, không đủ cho yêu cầu. Hãy liên hệ khách hoặc từ chối yêu cầu.`
          : `${name} chỉ còn ${unit.availableQuantity} ${unit.unitName}.`
      }
    }
    const ids = parsedItems.map((i) => i.productUnitId)
    if (new Set(ids).size !== ids.length) return "Không được chọn trùng một đơn vị sản phẩm ở nhiều dòng."
    return null
  }

  async function loadRates() {
    if (!address) {
      setError("Hãy chọn địa chỉ giao hàng trước.")
      return
    }
    const itemsError = validateItems({ checkStock: !isFromQuote })
    if (itemsError) {
      setError(itemsError)
      return
    }
    setError(null)
    setIsLoadingRates(true)
    try {
      const result = await shippingService.rates({
        paymentMethod,
        provinceCode: address.provinceCode,
        districtCode: address.districtCode,
        wardCode: address.wardCode,
        items: parsedItems.map(({ productUnitId, quantity }) => ({ productUnitId, quantity })),
      })
      setRates(result)
      setRateId(result[0]?.id ?? "")
      if (result.length === 0) setError("Không có đơn vị vận chuyển nào cho địa chỉ này.")
    } catch (e) {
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

  const subtotal = useMemo(
    () =>
      lines.reduce((sum, l) => {
        const unit = saleUnits(l.productId).find((u) => u.unitId === l.unitId)
        const qty = Number(l.quantity)
        return unit && Number.isFinite(qty) ? sum + unit.sellingPrice * qty : sum
      }, 0),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lines, products],
  )
  const discountNumber = discount.trim() === "" ? 0 : Number(discount)
  const rate = rates.find((r) => r.id === rateId)

  async function handleSubmit() {
    if (!selectedCustomer) return setError("Hãy tìm và chọn khách hàng.")
    if (!address) return setError("Hãy chọn địa chỉ giao hàng.")
    const itemsError = validateItems()
    if (itemsError) return setError(itemsError)
    if (!Number.isFinite(discountNumber) || discountNumber < 0 || discountNumber > 100) {
      return setError("Phần trăm giảm giá phải từ 0 đến 100.")
    }
    if (note.length > NOTE_MAX) return setError(`Ghi chú tối đa ${NOTE_MAX} ký tự.`)
    if (address.receiverName.length > 150) return setError("Tên người nhận quá dài (tối đa 150 ký tự).")
    if (!rate) return setError("Hãy lấy phí vận chuyển và chọn một đơn vị vận chuyển.")

    setIsSaving(true)
    setError(null)
    try {
      const created = await staffOrderService.create({
        customerId: selectedCustomer.customerId,
        discountPercent: discountNumber || undefined,
        requestQuoteId: initialQuote?.requestQuoteId,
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
          items: parsedItems.map(({ productUnitId, quantity }) => ({ productUnitId, quantity })),
        },
      })
      onCreated(created)
      handleOpenChange(false)
    } catch (e) {
      if (getApiErrorCode(e) === "PRODUCT_NOT_AVAILABLE") {
        setError(
          isFromQuote
            ? "Không thể tạo đơn vì có sản phẩm trong yêu cầu hiện không còn bán. Hãy liên hệ khách hoặc từ chối yêu cầu."
            : "Không thể tạo đơn vì có sản phẩm trong đơn hiện không còn bán.",
        )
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
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="flex max-h-[90vh] flex-col sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Tạo đơn hộ khách</DialogTitle>
          <DialogDescription>Dùng cho khách đặt sỉ / qua điện thoại. Có thể áp dụng giảm giá thủ công.</DialogDescription>
        </DialogHeader>

        <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto pr-1">
          {error && <p className="text-sm text-destructive">{error}</p>}

          <div className="flex flex-col gap-2">
            <Label htmlFor="co-customer">Khách hàng</Label>
            {selectedCustomer ? (
              <div className="flex items-center justify-between rounded-md border p-2 text-sm">
                <span>
                  {selectedCustomer.fullName} · {selectedCustomer.phone}
                </span>
                {isFromQuote ? (
                  <span className="text-xs text-muted-foreground">Theo yêu cầu đặt sỉ</span>
                ) : (
                  <Button type="button" variant="ghost" size="sm" onClick={changeCustomer} disabled={isLoadingAddresses}>
                    Đổi khách
                  </Button>
                )}
              </div>
            ) : (
              <div className="flex gap-2">
                <Input
                  id="co-customer"
                  placeholder="Số điện thoại hoặc tên khách hàng"
                  value={customerQuery}
                  onChange={(e) => setCustomerQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault()
                      searchCustomers()
                    }
                  }}
                />
                <Button type="button" variant="outline" disabled={isSearchingCustomers} onClick={searchCustomers}>
                  Tìm khách
                </Button>
              </div>
            )}
            {customerResults && customerResults.length > 0 && (
              <div className="flex flex-col gap-1 rounded-md border p-1">
                {customerResults.map((c) => (
                  <button
                    key={c.customerId}
                    type="button"
                    className="rounded-sm px-2 py-1 text-left text-sm hover:bg-muted"
                    onClick={() => selectCustomer(c)}
                  >
                    {c.fullName} · {c.phone}
                  </button>
                ))}
              </div>
            )}
            {addresses && addresses.length > 0 && (
              <Select
                value={addressId}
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
            <div className="flex items-center justify-between">
              <Label>Sản phẩm</Label>
              {!isFromQuote && (
                <Button type="button" variant="ghost" size="sm" onClick={() => setLines((p) => [...p, newLine()])}>
                  <Plus className="size-4" />
                  Thêm dòng
                </Button>
              )}
            </div>
            {isFromQuote && initialQuote && (
              <>
                <p className="text-xs text-muted-foreground">
                  Sản phẩm lấy đúng theo yêu cầu đặt sỉ của khách, không thể chỉnh sửa.
                </p>
                <ul className="divide-y rounded-md border text-sm">
                  {initialQuote.items.map((item) => {
                    const unit = saleUnits(item.productId ?? "").find((u) => u.unitId === item.productUnitId)
                    const notSellable = products.length > 0 && !unit
                    const shortage =
                      unit?.availableQuantity !== undefined && item.quantity > unit.availableQuantity
                    return (
                      <li key={item.productUnitId} className="flex items-start justify-between gap-4 p-3">
                        <div className="min-w-0">
                          <p className="truncate font-medium">{item.productName ?? "Sản phẩm không còn tồn tại"}</p>
                          <p className="text-xs text-muted-foreground">
                            {[item.sku, item.unitName].filter(Boolean).join(" · ") || "—"}
                            {unit && ` · ${formatVND(unit.sellingPrice)}`}
                          </p>
                          {notSellable && <p className="text-xs text-destructive">Đơn vị này không còn bán.</p>}
                          {shortage && (
                            <p className="text-xs text-destructive">
                              Chỉ còn {unit.availableQuantity} {unit.unitName} trong kho.
                            </p>
                          )}
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="font-medium">× {item.quantity}</p>
                          {unit && (
                            <p className="text-xs text-muted-foreground">{formatVND(unit.sellingPrice * item.quantity)}</p>
                          )}
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </>
            )}
            {!isFromQuote && lines.map((line) => {
              const units = saleUnits(line.productId)
              const available = units.find((u) => u.unitId === line.unitId)?.availableQuantity
              return (
                <div key={line.key} className="grid grid-cols-[minmax(0,1fr)_minmax(0,13rem)_5rem_auto] gap-2">
                  <Select value={line.productId} onValueChange={(v) => updateLine(line.key, { productId: v, unitId: "" })}>
                    <SelectTrigger aria-label="Sản phẩm" className="w-full">
                      <SelectValue placeholder="Sản phẩm" />
                    </SelectTrigger>
                    <SelectContent>
                      {products.map((p) => (
                        <SelectItem key={p.productId} value={p.productId}>
                          {p.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select value={line.unitId} onValueChange={(v) => updateLine(line.key, { unitId: v })} disabled={!line.productId}>
                    <SelectTrigger aria-label="Đơn vị" className="w-full">
                      <SelectValue placeholder="Đơn vị" />
                    </SelectTrigger>
                    <SelectContent>
                      {units.map((u) => (
                        <SelectItem key={u.unitId} value={u.unitId} disabled={u.availableQuantity === 0}>
                          {u.unitName} · {formatVND(u.sellingPrice)}
                          {u.availableQuantity !== undefined &&
                            (u.availableQuantity === 0 ? " · Hết hàng" : ` · Còn ${u.availableQuantity}`)}
                          {(u.expiryDiscountQuantity ?? 0) > 0 && u.expiryDiscountUnitPrice != null &&
                            ` · Còn ${u.expiryDiscountQuantity} giảm giá ${formatVND(u.expiryDiscountUnitPrice)}`}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Input
                    aria-label="Số lượng"
                    type="number"
                    min={1}
                    max={Math.min(MAX_ORDER_QUANTITY, available ?? MAX_ORDER_QUANTITY)}
                    step={1}
                    value={line.quantity}
                    onChange={(e) => updateLine(line.key, { quantity: e.target.value })}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Xóa dòng sản phẩm"
                    title="Xóa dòng sản phẩm"
                    disabled={lines.length === 1}
                    onClick={() => {
                      setLines((p) => p.filter((l) => l.key !== line.key))
                      invalidateRates()
                    }}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              )
            })}
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="flex flex-col gap-2">
              <Label htmlFor="order-payment-method">Phương thức thanh toán</Label>
              <Select
                value={paymentMethod}
                onValueChange={(v) => {
                  setPaymentMethod(v as ApiOrderPaymentMethod)
                  invalidateRates()
                }}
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
              <Label htmlFor="co-discount">Giảm giá (%)</Label>
              <Input
                id="co-discount"
                type="number"
                min={0}
                max={100}
                placeholder="0 - 100"
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
              />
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
              <Button type="button" variant="outline" size="sm" disabled={isLoadingRates} onClick={loadRates}>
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
                      {r.carrierName} · {r.service} · {formatVND(r.totalFee)} · {r.expected}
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
              <span className="text-muted-foreground">Tạm tính</span>
              <span>{formatVND(subtotal)}</span>
            </div>
            {discountNumber > 0 && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Giảm giá</span>
                <span>-{formatVND((subtotal * discountNumber) / 100)}</span>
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
              <span>{rate ? formatVND(rate.totalFee) : "—"}</span>
            </div>
            <p className="pt-1 text-xs text-muted-foreground">Tổng chính xác do hệ thống tính khi tạo đơn.</p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => handleOpenChange(false)} disabled={isSaving}>
            Đóng
          </Button>
          <Button onClick={handleSubmit} disabled={isSaving}>
            Tạo đơn
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
