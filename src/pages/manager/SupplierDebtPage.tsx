import { formatVnDateTime } from "@/lib/vnTime"
import { useCallback, useEffect, useState } from "react"

import { PageHeader } from "@/components/common/PageHeader"
import { TableErrorRow } from "@/components/common/ErrorState"
import { SupplierDebtDetailSheet } from "@/components/suppliers/SupplierDebtDetailSheet"
import { SupplierPaymentDialog } from "@/components/suppliers/SupplierPaymentDialog"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { TableRowsSkeleton } from "@/components/ui/skeleton-patterns"
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { getApiErrorMessage } from "@/lib/apiError"
import { formatVND } from "@/lib/format"
import { TREND_TONE_CLASS } from "@/lib/statusStyles"
import type { SupplierDebtRow } from "@/lib/supplierDebt"
import { fetchAllPages } from "@/services/pageParams"
import { stockInService } from "@/services/stockInService"
import { supplierApiService } from "@/services/supplierApiService"
import type { ApiStockInNote, ApiSupplierDebtSummary } from "@/types"

const FETCH_SIZE = 200
const MAX_PAGES = 10

// Debt per supplier is derived from COMPLETED stock-in notes (`debtAmount` / `paidAmount` on each note):
// the backend has no supplier-debt summary endpoint. Payments go through
// `POST /api/suppliers/{id}/payments`, which allocates the amount across those notes.
export default function SupplierDebtPage() {
  const [rows, setRows] = useState<SupplierDebtRow[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [truncated, setTruncated] = useState(false)
  const [summary, setSummary] = useState<ApiSupplierDebtSummary | null>(null)

  /** Supplier shown in the detail sheet; the row is looked up again after each reload. */
  const [detailId, setDetailId] = useState<string | null>(null)
  /** `key` changes on every open so the payment form starts empty. */
  const [payDialog, setPayDialog] = useState<{ row: SupplierDebtRow | null; key: number }>({ row: null, key: 0 })

  const load = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    // The totals row comes from the BE (`GET /api/suppliers/debt-summary`). Loaded alongside the
    // table; if it fails only the totals row is hidden, the table still shows.
    const summaryRequest = supplierApiService.debtSummary().catch(() => null)
    try {
      // BE-FALLBACK(#4): no per-supplier debt endpoint, so suppliers and notes are summed here.
      const suppliers = await fetchAllPages((params) =>
        supplierApiService.list({ ...params, sort: "supplierName,asc" }),
      )
      const notes: ApiStockInNote[] = []
      let page = 0
      let last = false
      while (!last && page < MAX_PAGES) {
        const result = await stockInService.list({ status: "COMPLETED", page, size: FETCH_SIZE })
        notes.push(...result.content)
        last = result.last
        page += 1
      }
      setTruncated(!last)

      const nextRows: SupplierDebtRow[] = suppliers.map((supplier) => {
        const mine = notes.filter((n) => n.supplierId === supplier.supplierId)
        return {
          supplier,
          total: mine.reduce((s, n) => s + n.totalAmount, 0),
          paid: mine.reduce((s, n) => s + n.paidAmount, 0),
          outstanding: mine.reduce((s, n) => s + n.debtAmount, 0),
          lastReceiptAt: mine.reduce<string | null>((max, n) => (!max || n.receiptDate > max ? n.receiptDate : max), null),
          openNotes: mine.filter((n) => n.debtAmount > 0).sort((a, b) => a.receiptDate.localeCompare(b.receiptDate)),
        }
      })
      setRows(nextRows)
      setSummary(await summaryRequest)
    } catch (e) {
      setError(getApiErrorMessage(e, "Không tải được dữ liệu công nợ nhà cung cấp."))
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const detailRow = rows.find((r) => r.supplier.supplierId === detailId) ?? null

  function openPay(row: SupplierDebtRow) {
    setPayDialog((current) => ({ row, key: current.key + 1 }))
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Công nợ nhà cung cấp"
        description="Số dư công nợ theo nhà cung cấp, dựa trên các phiếu nhập hoàn tất và phiếu thanh toán."
      />
      {truncated && (
        <p className="text-sm text-warning">Chỉ hiển thị {MAX_PAGES * FETCH_SIZE} phiếu nhập gần nhất — số liệu có thể chưa đầy đủ.</p>
      )}
      <Card>
        <CardContent className="p-0">
          {(
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nhà cung cấp</TableHead>
                  <TableHead className="text-right">Tổng đã nhập</TableHead>
                  <TableHead className="text-right">Đã trả</TableHead>
                  <TableHead className="text-right">Còn nợ</TableHead>
                  <TableHead>Lần nhập gần nhất</TableHead>
                  <TableHead className="text-right">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={6} className="p-0">
                      <TableRowsSkeleton columns={["text", "text", "text", "text", "text", "actions"]} />
                    </TableCell>
                  </TableRow>
                ) : error ? (
                  <TableErrorRow colSpan={6} message={error} onRetry={() => void load()} isRetrying={isLoading} />
                ) : rows.map((row) => (
                  <TableRow key={row.supplier.supplierId}>
                    <TableCell className="font-medium">{row.supplier.supplierName}</TableCell>
                    <TableCell className="text-right">{formatVND(row.total)}</TableCell>
                    <TableCell className={`text-right ${TREND_TONE_CLASS.up}`}>{formatVND(row.paid)}</TableCell>
                    <TableCell className={`text-right ${row.outstanding > 0 ? "font-medium text-destructive" : "text-muted-foreground"}`}>
                      {formatVND(row.outstanding)}
                    </TableCell>
                    <TableCell className="text-muted-foreground">{row.lastReceiptAt ? formatVnDateTime(row.lastReceiptAt) : "—"}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" onClick={() => setDetailId(row.supplier.supplierId)}>
                        Xem
                      </Button>
                      <Button size="sm" disabled={row.outstanding <= 0} onClick={() => openPay(row)}>
                        Thanh toán
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
              {!isLoading && !error && summary && (
                <TableFooter>
                  <TableRow className="hover:bg-transparent">
                    <TableCell className="font-semibold">Tổng cộng: </TableCell>
                    <TableCell className="text-right font-semibold tabular-nums">{formatVND(summary.totalAmount)}</TableCell>
                    <TableCell className={`text-right font-semibold tabular-nums ${TREND_TONE_CLASS.up}`}>
                      {formatVND(summary.paidAmount)}
                    </TableCell>
                    <TableCell
                      className={`text-right font-semibold tabular-nums ${summary.debtAmount > 0 ? "text-destructive" : "text-muted-foreground"}`}
                    >
                      {formatVND(summary.debtAmount)}
                    </TableCell>
                    <TableCell colSpan={2} />
                  </TableRow>
                </TableFooter>
              )}
            </Table>
          )}
        </CardContent>
      </Card>

      <SupplierDebtDetailSheet row={detailRow} onClose={() => setDetailId(null)} onPay={openPay} />
      <SupplierPaymentDialog
        key={payDialog.key}
        row={payDialog.row}
        onOpenChange={(open) => !open && setPayDialog((current) => ({ ...current, row: null }))}
        onPaid={load}
      />
    </div>
  )
}
