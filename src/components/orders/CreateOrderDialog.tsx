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
import { getApiErrorMessage } from "@/lib/apiError"
import { formatVND } from "@/lib/format"
import { productApiService } from "@/services/productApiService"
import { shippingService } from "@/services/shippingService"
import { staffCustomerAddressService } from "@/services/staffCustomerAddressService"
import { staffOrderService } from "@/services/staffOrderService"
import type { ApiCustomerAddress, ApiOrder, ApiOrderPaymentMethod, ApiProduct, ApiShippingRate } from "@/types"

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const NOTE_MAX = 500

interface Line {
  key: number
  productId: string
  unitId: string
  quantity: string
}

interface CreateOrderDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreated: (order: ApiOrder) => void
}

let lineKey = 0
const newLine = (): Line => ({ key: ++lineKey, productId: "", unitId: "", quantity: "1" })

/**
 * Staff/manager creates an order on behalf of a customer (`POST /api/v1/staff/orders`).
 * The backend has no staff-facing customer search, so the customer is identified by id.
 */
export function CreateOrderDialog({ open, onOpenChange, onCreated }: CreateOrderDialogProps) {
  const [products, setProducts] = useState<ApiProduct[]>([])
  const [customerId, setCustomerId] = useState("")
  const [addresses, setAddresses] = useState<ApiCustomerAddress[] | null>(null)
  const [addressId, setAddressId] = useState("")
  const [lines, setLines] = useState<Line[]>([newLine()])
  const [paymentMethod, setPaymentMethod] = useState<ApiOrderPaymentMethod>("COD")
  const [discount, setDiscount] = useState("")
  const [note, setNote] = useState("")
  const [rates, setRates] = useState<ApiShippingRate[]>([])
  const [rateId, setRateId] = useState("")

  const [isLoadingAddresses, setIsLoadingAddresses] = useState(false)
  const [isLoadingRates, setIsLoadingRates] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    productApiService
      .list({ size: 100 })
      .then((page) => setProducts(page.content.filter((p) => p.status === "ACTIVE")))
      .catch(() => setError("Không tải được danh sách sản phẩm."))
  }, [open])

  function reset() {
    setCustomerId("")
    setAddresses(null)
    setAddressId("")
    setLines([newLine()])
    setPaymentMethod("COD")
    setDiscount("")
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

  async function loadAddresses() {
    if (!UUID_RE.test(customerId.trim())) {
      setError("Mã khách hàng (customerId) không đúng định dạng UUID.")
      return
    }
    setError(null)
    setIsLoadingAddresses(true)
    setAddressId("")
    invalidateRates()
    try {
      const list = await staffCustomerAddressService.list(customerId.trim())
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

  function updateLine(key: number, patch: Partial<Line>) {
    setLines((prev) => prev.map((l) => (l.key === key ? { ...l, ...patch } : l)))
    invalidateRates()
  }

  const saleUnits = (productId: string) =>
    products.find((p) => p.productId === productId)?.units.filter((u) => u.sale !== false && u.status !== "INACTIVE") ?? []

  const parsedItems = useMemo(
    () =>
      lines.map((l) => ({
        productUnitId: l.unitId,
        quantity: Number(l.quantity),
        raw: l,
      })),
    [lines],
  )

  function validateItems(): string | null {
    if (parsedItems.length === 0) return "Cần ít nhất một sản phẩm."
    for (const item of parsedItems) {
      if (!item.productUnitId) return "Mỗi dòng cần chọn sản phẩm và đơn vị."
      if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 1000) {
        return "Số lượng phải là số nguyên từ 1 đến 1000."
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
    const itemsError = validateItems()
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
      setError(getApiErrorMessage(e, "Không lấy được phí vận chuyển."))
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
    if (!UUID_RE.test(customerId.trim())) return setError("Mã khách hàng (customerId) không đúng định dạng UUID.")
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
        customerId: customerId.trim(),
        discountPercent: discountNumber || undefined,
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
          items: parsedItems.map(({ productUnitId, quantity }) => ({ productUnitId, quantity })),
        },
      })
      onCreated(created)
      handleOpenChange(false)
    } catch (e) {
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
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Tạo đơn hộ khách</DialogTitle>
          <DialogDescription>Dùng cho khách đặt sỉ / qua điện thoại. Có thể áp dụng giảm giá thủ công.</DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-5">
          {error && <p className="text-sm text-destructive">{error}</p>}

          <div className="flex flex-col gap-2">
            <Label htmlFor="co-customer">Mã khách hàng (customerId)</Label>
            <div className="flex gap-2">
              <Input
                id="co-customer"
                placeholder="UUID của khách hàng"
                value={customerId}
                onChange={(e) => {
                  setCustomerId(e.target.value)
                  setAddresses(null)
                  setAddressId("")
                  invalidateRates()
                }}
              />
              <Button type="button" variant="outline" disabled={isLoadingAddresses} onClick={loadAddresses}>
                Tải địa chỉ
              </Button>
            </div>
            {addresses && addresses.length > 0 && (
              <Select
                value={addressId}
                onValueChange={(v) => {
                  setAddressId(v)
                  invalidateRates()
                }}
              >
                <SelectTrigger>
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
              <Button type="button" variant="ghost" size="sm" onClick={() => setLines((p) => [...p, newLine()])}>
                <Plus className="size-4" />
                Thêm dòng
              </Button>
            </div>
            {lines.map((line) => (
              <div key={line.key} className="grid grid-cols-[1fr_8rem_6rem_auto] gap-2">
                <Select value={line.productId} onValueChange={(v) => updateLine(line.key, { productId: v, unitId: "" })}>
                  <SelectTrigger>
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
                  <SelectTrigger>
                    <SelectValue placeholder="Đơn vị" />
                  </SelectTrigger>
                  <SelectContent>
                    {saleUnits(line.productId).map((u) => (
                      <SelectItem key={u.unitId} value={u.unitId}>
                        {u.unitName} · {formatVND(u.sellingPrice)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Input
                  type="number"
                  min={1}
                  max={1000}
                  step={1}
                  value={line.quantity}
                  onChange={(e) => updateLine(line.key, { quantity: e.target.value })}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={lines.length === 1}
                  onClick={() => {
                    setLines((p) => p.filter((l) => l.key !== line.key))
                    invalidateRates()
                  }}
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label>Phương thức thanh toán</Label>
              <Select
                value={paymentMethod}
                onValueChange={(v) => {
                  setPaymentMethod(v as ApiOrderPaymentMethod)
                  invalidateRates()
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="COD">COD</SelectItem>
                  <SelectItem value="PAYOS">PayOS</SelectItem>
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
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <Label>Vận chuyển</Label>
              <Button type="button" variant="outline" size="sm" disabled={isLoadingRates} onClick={loadRates}>
                Lấy phí vận chuyển
              </Button>
            </div>
            {rates.length > 0 && (
              <Select value={rateId} onValueChange={setRateId}>
                <SelectTrigger>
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
