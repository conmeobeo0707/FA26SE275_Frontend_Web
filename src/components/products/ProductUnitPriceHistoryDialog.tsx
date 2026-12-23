import { formatVnDateTime, parseVnDate } from "@/lib/vnTime";
import { useQuery } from "@tanstack/react-query"
import { EmptyState } from "@/components/common/EmptyState"
import { ErrorState } from "@/components/common/ErrorState"

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { TableRowsSkeleton } from "@/components/ui/skeleton-patterns"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { getApiErrorMessage } from "@/lib/apiError"
import { formatVND } from "@/lib/format"
import { productApiService } from "@/services/productApiService"

interface ProductUnitPriceHistoryDialogProps {
  productId: string
  /** The unit whose history is shown; `null` closes the dialog. */
  unit: { unitId: string; unitName: string } | null
  onOpenChange: (open: boolean) => void
}

/** Selling-price history of one product unit — `GET /api/products/{id}/units/{unitId}/price-history`. */
export function ProductUnitPriceHistoryDialog({ productId, unit, onOpenChange }: ProductUnitPriceHistoryDialogProps) {
  const historyQuery = useQuery({
    queryKey: ["product-unit-price-history", productId, unit?.unitId],
    queryFn: () => productApiService.priceHistory(productId, unit!.unitId),
    enabled: !!unit,
  })
  const rows = [...(historyQuery.data ?? [])].sort(
    (a, b) => parseVnDate(b.createdAt).getTime() - parseVnDate(a.createdAt).getTime(),
  )

  return (
    <Dialog open={!!unit} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Lịch sử giá · {unit?.unitName}</DialogTitle>
          <DialogDescription>Các lần thay đổi giá bán của đơn vị này, mới nhất ở trên.</DialogDescription>
        </DialogHeader>
        {historyQuery.isError ? (
          <ErrorState
            compact
            message={getApiErrorMessage(historyQuery.error, "Không tải được lịch sử giá.")}
            onRetry={() => void historyQuery.refetch()}
            isRetrying={historyQuery.isFetching}
          />
        ) : !historyQuery.isLoading && rows.length === 0 ? (
          <EmptyState compact title="Chưa có lịch sử thay đổi giá" />
        ) : (
          <div className="max-h-80 overflow-y-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Thời điểm</TableHead>
                  <TableHead className="text-right">Giá bán</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {historyQuery.isLoading ? (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={2} className="p-0">
                      <TableRowsSkeleton columns={["text", "text"]} rows={3} />
                    </TableCell>
                  </TableRow>
                ) : rows.map((row) => (
                  <TableRow key={row.unitHistoryId}>
                    <TableCell className="text-muted-foreground">{formatVnDateTime(row.createdAt)}</TableCell>
                    <TableCell className="text-right font-medium">{formatVND(row.sellingPrice)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
