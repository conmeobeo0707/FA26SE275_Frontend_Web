import { Section } from "@/components/common/Section"
import { LinePriceBreakdown } from "@/components/orders/LinePriceBreakdown"
import { formatNumber, formatVND } from "@/lib/format"
import type { ApiRequestQuote } from "@/types"

/**
 * The requested lines with their prices: the final prices once an order was created from the quote,
 * otherwise BE's preview of today's prices (wholesale tiers included).
 */
export function RequestQuoteItems({ quote }: { quote: ApiRequestQuote }) {
  const preview = quote.pricingPreview
  const orderPricing = quote.orderPricing
  const prices = new Map(preview?.items.map((item) => [item.productUnitId, item]))
  const finalPrices = new Map(orderPricing?.items.map((item) => [item.productUnitId, item]))

  return (
    <Section
      title={`Sản phẩm (${quote.items.length} dòng)`}
      aside={orderPricing ? "Giá đã chốt" : preview ? "Giá dự kiến" : undefined}
    >
      <ul className="divide-y rounded-lg border">
        {quote.items.map((item) => {
          const price = prices.get(item.productUnitId)
          const finalPrice = finalPrices.get(item.productUnitId)
          const amounts = finalPrice ?? price
          const { productName, sku } = finalPrice ?? item
          // Only worth a mention when the requested unit isn't the one tiers are counted in.
          const baseTotal =
            price?.baseUnitName && price.requestedBaseQuantity !== price.quantity
              ? `Tổng ${formatNumber(price.requestedBaseQuantity)} ${price.baseUnitName}`
              : null
          return (
            <li key={item.productUnitId} className="flex flex-col gap-2 p-3 text-sm">
              <div>
                {productName ? (
                  <p className="font-medium">{productName}</p>
                ) : (
                  <p className="italic text-muted-foreground">Sản phẩm không còn tồn tại</p>
                )}
                {(sku || baseTotal) && (
                  <p className="text-xs text-muted-foreground">{[sku, baseTotal].filter(Boolean).join(" · ")}</p>
                )}
              </div>
              {amounts ? (
                <LinePriceBreakdown price={amounts} unitName={finalPrice?.unitName ?? item.unitName} />
              ) : (
                <div className="flex justify-between gap-4">
                  <span>
                    {formatNumber(item.quantity)} {item.unitName}
                  </span>
                  {preview && <span className="text-xs text-muted-foreground">Chưa thể tính giá</span>}
                </div>
              )}
            </li>
          )
        })}
      </ul>
      {preview?.productsTotal != null && preview.subtotalBeforeDiscount != null && preview.discountAmount != null && (
        <dl className="grid gap-2 rounded-lg bg-muted/50 p-3 text-sm tabular-nums">
          <div className="flex justify-between gap-3">
            <dt>Tiền hàng trước giảm</dt>
            <dd>{formatVND(preview.subtotalBeforeDiscount)}</dd>
          </div>
          {preview.discountAmount > 0 && (
            <div className="flex justify-between gap-3">
              <dt>Tổng giảm giá</dt>
              <dd className="text-success">−{formatVND(preview.discountAmount)}</dd>
            </div>
          )}
          <div className="flex justify-between gap-3 border-t pt-2 font-semibold">
            <dt>Tiền hàng dự kiến</dt>
            <dd className="text-base font-bold text-primary">{formatVND(preview.productsTotal)}</dd>
          </div>
        </dl>
      )}
      {preview && (
        <p className="text-xs text-muted-foreground">
          {preview.productsTotal == null
            ? "Chưa có tổng tiền vì một số dòng chưa thể tính giá."
            : "Giá dự kiến chưa gồm phí giao hàng và voucher."}
        </p>
      )}
      {orderPricing && (
        <dl className="grid gap-2 rounded-lg bg-muted/50 p-3 text-sm tabular-nums">
          <div className="flex justify-between gap-3"><dt>Tiền hàng đã chốt</dt><dd>{formatVND(orderPricing.productsTotal)}</dd></div>
          {orderPricing.orderDiscountAmount > 0 && (
            <div className="flex justify-between gap-3"><dt>Giảm giá đơn</dt><dd className="text-success">−{formatVND(orderPricing.orderDiscountAmount)}</dd></div>
          )}
          {orderPricing.voucherDiscountAmount > 0 && (
            <div className="flex justify-between gap-3"><dt>Voucher</dt><dd className="text-success">−{formatVND(orderPricing.voucherDiscountAmount)}</dd></div>
          )}
          <div className="flex justify-between gap-3"><dt>Phí vận chuyển</dt><dd>{formatVND(orderPricing.shippingFee)}</dd></div>
          <div className="flex justify-between gap-3 border-t pt-2 font-semibold">
            <dt>Tổng thanh toán đã chốt</dt><dd className="text-base font-bold text-primary">{formatVND(orderPricing.total)}</dd>
          </div>
        </dl>
      )}
    </Section>
  )
}
