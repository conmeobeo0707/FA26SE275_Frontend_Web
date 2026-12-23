import type { ReactNode } from "react"
import { AlertTriangle } from "lucide-react"

import { formatNumber, formatVND } from "@/lib/format"
import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { STATUS_TONE_CLASS } from "@/lib/statusStyles"

/** What an order line and a wholesale-request line share. */
export interface LinePrice {
  quantity: number
  unitPrice: number
  lineTotal: number
  /** Before any discount. Null on orders the customer placed themselves. */
  originalUnitPrice?: number | null
  /** The larger of the product's own discount and the wholesale tier's: they don't add up. */
  appliedDiscountPercent?: number | null
  wholesaleDiscountPercent?: number | null
  wholesaleMinBaseQuantity?: number | null
  baseUnitName?: string | null
  expiryDiscountQuantity?: number | null
  expiryDiscountUnitPrice?: number | null
  insufficientStock?: boolean
}

/**
 * What a line costs: one block per price the units are sold at (quantity × unit price on the left, its amount in
 * the right-hand column), then the line total when there are two blocks. Same layout as the mobile app's
 * `LinePriceBreakdown`, except that staff are told which part is near expiry.
 */
export function LinePriceBreakdown({ price, unitName }: { price: LinePrice; unitName: string | null }) {
  const expiryUnitPrice = price.expiryDiscountUnitPrice
  const expiryQuantity = expiryUnitPrice == null ? 0 : (price.expiryDiscountQuantity ?? 0)
  const regularQuantity = price.quantity - expiryQuantity
  const expiryTotal = expiryQuantity * (expiryUnitPrice ?? 0)
  const isSplit = expiryQuantity > 0 && regularQuantity > 0

  const applied = price.appliedDiscountPercent ?? 0
  const wholesale = price.wholesaleDiscountPercent
  const usesWholesaleTier =
    wholesale != null && (price.appliedDiscountPercent == null || price.appliedDiscountPercent === wholesale)
  const tierFrom =
    price.wholesaleMinBaseQuantity != null && price.baseUnitName
      ? ` (từ ${formatNumber(price.wholesaleMinBaseQuantity)} ${price.baseUnitName})`
      : ""
  const original = price.originalUnitPrice
  const expiryPercent =
    original && expiryUnitPrice != null && original > expiryUnitPrice
      ? Math.round((1 - expiryUnitPrice / original) * 1000) / 10
      : null

  const withUnit = (quantity: number) => [formatNumber(quantity), unitName].filter(Boolean).join(" ")

  return (
    <div className="grid gap-2 text-sm tabular-nums">
      {regularQuantity > 0 && (
        <PriceBlock
          label={
            usesWholesaleTier ? `Giá sỉ${tierFrom}` : applied > 0 ? "Giảm giá sản phẩm" : isSplit ? "Giá thường" : null
          }
          percent={applied || (usesWholesaleTier ? wholesale : null)}
          quantity={withUnit(regularQuantity)}
          unitPrice={price.unitPrice}
          originalUnitPrice={original}
          // Taken from the line total, so both parts always add up to it.
          amount={price.lineTotal - expiryTotal}
          isLineTotal={!isSplit}
        />
      )}
      {expiryQuantity > 0 && expiryUnitPrice != null && (
        <PriceBlock
          label="Giảm giá cận hạn"
          percent={expiryPercent}
          quantity={withUnit(expiryQuantity)}
          unitPrice={expiryUnitPrice}
          originalUnitPrice={original}
          amount={expiryTotal}
          isLineTotal={!isSplit}
        />
      )}
      {isSplit && (
        <AmountRow className="font-semibold" amount={price.lineTotal}>
          Thành tiền ({withUnit(price.quantity)})
        </AmountRow>
      )}
      {price.insufficientStock && (
        <p className="flex items-center gap-1 text-xs text-warning">
          <AlertTriangle className="size-3.5 shrink-0" aria-hidden />
          Tồn kho chưa đủ cho yêu cầu này
        </p>
      )}
    </div>
  )
}

function PriceBlock({
  label,
  percent,
  quantity,
  unitPrice,
  originalUnitPrice,
  amount,
  isLineTotal,
}: {
  label: string | null
  percent: number | null | undefined
  quantity: string
  unitPrice: number
  originalUnitPrice: number | null | undefined
  amount: number
  /** The only block of its line, so `amount` is what the whole line costs. */
  isLineTotal: boolean
}) {
  return (
    <div>
      {label && (
        <p className="mb-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          {label}
          {!!percent && (
            <Badge className={STATUS_TONE_CLASS.success}>-{formatNumber(percent)}%</Badge>
          )}
        </p>
      )}
      <AmountRow amount={amount} amountClassName={cn(isLineTotal && "font-semibold")}>
        {quantity} × {formatVND(unitPrice)}
      </AmountRow>
      {originalUnitPrice != null && originalUnitPrice > unitPrice && (
        <p className="text-xs text-muted-foreground">
          Giá gốc <s>{formatVND(originalUnitPrice)}</s>
        </p>
      )}
    </div>
  )
}

function AmountRow({
  children,
  amount,
  className,
  amountClassName,
}: {
  children: ReactNode
  amount: number
  className?: string
  amountClassName?: string
}) {
  return (
    <div className={cn("flex items-start justify-between gap-4", className)}>
      <span className="min-w-0">{children}</span>
      <span className={cn("shrink-0 text-right", amountClassName)}>{formatVND(amount)}</span>
    </div>
  )
}
