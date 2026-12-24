import type { ReactNode } from "react"
import { useQuery } from "@tanstack/react-query"
import { Link } from "react-router-dom"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { formatDate, formatVND } from "@/lib/format"
import { daysUntilExpiry, LOT_STATUS_CLASS, LOT_STATUS_LABEL, lotViewStatus } from "@/lib/lotStatus"
import { cn } from "@/lib/utils"
import { stockInService } from "@/services/stockInService"
import type { ApiProduct, ApiStockLot } from "@/types"

interface LotDetailSheetProps {
  /** `null` closes the sheet. */
  lot: ApiStockLot | null
  productName: string
  product?: ApiProduct
  /** The purchase receipts page of the current role, for the "Xem phiếu nhập" link. */
  purchaseReceiptsPath: string
  onClose: () => void
}

/** Read-only details of one stock lot. */
export function LotDetailSheet({ lot, productName, product, purchaseReceiptsPath, onClose }: LotDetailSheetProps) {
  return (
    <Sheet open={!!lot} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="overflow-y-auto sm:max-w-lg">
        {lot && (
          <LotDetails lot={lot} productName={productName} product={product} purchaseReceiptsPath={purchaseReceiptsPath} />
        )}
      </SheetContent>
    </Sheet>
  )
}

function LotDetails({ lot, productName, product, purchaseReceiptsPath }: Omit<LotDetailSheetProps, "lot" | "onClose"> & { lot: ApiStockLot }) {
  const status = lotViewStatus(lot)
  const unit = product?.units.find((item) => item.base)?.unitName ?? ""
  const days = daysUntilExpiry(lot)
  // The lot only stores the receipt id; its code comes from the receipt itself.
  const stockIn = useQuery({
    queryKey: ["stock-in", lot.stockInNoteId],
    queryFn: () => stockInService.get(lot.stockInNoteId),
    staleTime: 5 * 60_000,
  })

  return (
    <>
      <SheetHeader className="pr-12">
        <div className="flex flex-wrap items-center gap-2">
          <SheetTitle className="text-xl">{lot.lotCode}</SheetTitle>
          <Badge className={LOT_STATUS_CLASS[status]}>{LOT_STATUS_LABEL[status]}</Badge>
        </div>
        <SheetDescription>{productName}</SheetDescription>
      </SheetHeader>

      <div className="flex flex-col gap-6 px-4 pb-4">
        <div className="rounded-lg border bg-muted/30 p-4">
          <p className="text-xs font-medium text-muted-foreground">Còn lại</p>
          <p className="mt-1 text-3xl font-semibold tabular-nums">
            {lot.currentQuantity}
            {unit && <span className="ml-1.5 text-base font-normal text-muted-foreground">{unit}</span>}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">trên {lot.initialQuantity} {unit} nhập ban đầu</p>
        </div>

        <section className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold">Thông tin lô</h3>
          <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
            <Field label="Sản phẩm">{productName}</Field>
            <Field label="SKU">{product?.sku ?? "—"}</Field>
            <Field label="Giá vốn/đơn vị">{formatVND(lot.unitCost)}</Field>
            <Field label="Giá trị còn lại">{formatVND(lot.unitCost * lot.currentQuantity)}</Field>
            <Field label="Hạn sử dụng">
              {lot.expiryDate ? (
                <>
                  {formatDate(lot.expiryDate)}
                  {days !== null && (
                    <span className={cn("block text-xs font-normal", days < 0 ? "text-destructive" : days <= 30 ? "text-warning" : "text-muted-foreground")}>
                      {days < 0 ? `Quá hạn ${-days} ngày` : days === 0 ? "Hết hạn hôm nay" : `Còn ${days} ngày`}
                    </span>
                  )}
                </>
              ) : "Không có hạn"}
            </Field>
            <Field label="Ngày tạo lô">{formatDate(lot.createdAt) || "—"}</Field>
          </dl>
        </section>

        <section className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold">Nguồn nhập</h3>
          {stockIn.isPending ? (
            <div className="grid gap-3 sm:grid-cols-2" aria-hidden="true">
              <Skeleton className="h-10" />
              <Skeleton className="h-10" />
            </div>
          ) : stockIn.isError ? (
            <p className="text-sm text-muted-foreground">Không thể tải thông tin phiếu nhập.</p>
          ) : (
            <>
              <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
                <Field label="Phiếu nhập">{stockIn.data.note.code}</Field>
                <Field label="Ngày nhập">{formatDate(stockIn.data.note.receiptDate) || "—"}</Field>
              </dl>
              <Button asChild variant="outline" size="sm" className="self-start">
                <Link to={`${purchaseReceiptsPath}?q=${encodeURIComponent(stockIn.data.note.code)}`}>Xem phiếu nhập</Link>
              </Button>
            </>
          )}
        </section>
      </div>
    </>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-4 border-b border-dashed pb-2 sm:flex-col sm:justify-start sm:gap-0.5 sm:border-0 sm:pb-0">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium sm:text-left">{children}</dd>
    </div>
  )
}
