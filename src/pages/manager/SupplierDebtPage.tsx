import { formatVnDateTime } from "@/lib/vnTime";
import { useCallback, useEffect, useMemo, useState } from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { DataPagination } from "@/components/common/DataPagination"
import { EmptyState } from "@/components/common/EmptyState"
import { Card, CardContent } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { ListItemCardSkeleton, LinesSkeleton, TableRowsSkeleton } from "@/components/ui/skeleton-patterns"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { PageHeader } from "@/components/common/PageHeader"
import { getApiErrorMessage } from "@/lib/apiError"
import { formatVND } from "@/lib/format"
import { stockInService } from "@/services/stockInService"
import { supplierApiService } from "@/services/supplierApiService"
import { supplierPaymentService } from "@/services/supplierPaymentService"
import { TREND_TONE_CLASS } from "@/lib/statusStyles"
import type { ApiStockInNote, ApiSupplier, ApiSupplierPayment, ApiSupplierPaymentDetail } from "@/types"
import { LIST_PAGE_SIZE } from "@/lib/pagination"
import { fetchAllPages } from "@/services/pageParams"

const FETCH_SIZE = 200
const MAX_PAGES = 10

interface DebtRow {
  supplier: ApiSupplier
  total: number
  paid: number
  outstanding: number
  lastReceiptAt: string | null
  openNotes: ApiStockInNote[]
}

// Debt per supplier is derived from COMPLETED stock-in notes (`debtAmount` / `paidAmount` on each note):
// the backend has no supplier-debt summary endpoint. Payments go through
// `POST /api/suppliers/{id}/payments`, which allocates the amount across those notes.
export default function SupplierDebtPage() {
  const [rows, setRows] = useState<DebtRow[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [truncated, setTruncated] = useState(false)

  const [payTarget, setPayTarget] = useState<DebtRow | null>(null)
  const [allocations, setAllocations] = useState<Record<string, string>>({})
  const [payError, setPayError] = useState<string | null>(null)
  const [isPaying, setIsPaying] = useState(false)

  const [historyTarget, setHistoryTarget] = useState<ApiSupplier | null>(null)
  const [payments, setPayments] = useState<ApiSupplierPayment[]>([])
  const [historyPage, setHistoryPage] = useState(0)
  const [historyPages, setHistoryPages] = useState(0)
  const [historyLoading, setHistoryLoading] = useState(false)
  const [historyError, setHistoryError] = useState<string | null>(null)
  const [openPaymentId, setOpenPaymentId] = useState<string | null>(null)
  const [paymentDetail, setPaymentDetail] = useState<ApiSupplierPaymentDetail | null>(null)

  const load = useCallback(async () => {
    setIsLoading(true)
    setError(null)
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

      setRows(
        suppliers.map((supplier) => {
          const mine = notes.filter((n) => n.supplierId === supplier.supplierId)
          return {
            supplier,
            total: mine.reduce((s, n) => s + n.totalAmount, 0),
            paid: mine.reduce((s, n) => s + n.paidAmount, 0),
            outstanding: mine.reduce((s, n) => s + n.debtAmount, 0),
            lastReceiptAt: mine.reduce<string | null>((max, n) => (!max || n.receiptDate > max ? n.receiptDate : max), null),
            openNotes: mine.filter((n) => n.debtAmount > 0).sort((a, b) => a.receiptDate.localeCompare(b.receiptDate)),
          }
        }),
      )
    } catch (e) {
      setError(getApiErrorMessage(e, "Không tải được dữ liệu công nợ nhà cung cấp."))
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const totalOutstanding = useMemo(() => rows.reduce((s, r) => s + r.outstanding, 0), [rows])

  // ── Pay ──
  function openPay(row: DebtRow) {
    setPayTarget(row)
    setAllocations({})
    setPayError(null)
  }

  const allocationEntries = payTarget
    ? payTarget.openNotes.map((n) => ({ note: n, value: allocations[n.noteId] ?? "" }))
    : []
  const allocationTotal = allocationEntries.reduce((s, e) => s + (Number(e.value) || 0), 0)

  async function handlePay() {
    if (!payTarget) return
    const details: { stockInNoteId: string; amount: number }[] = []
    for (const { note, value } of allocationEntries) {
      if (value.trim() === "") continue
      const amount = Number(value)
      if (!Number.isFinite(amount) || amount < 0.01) return setPayError(`Phiếu ${note.code}: số tiền phải ≥ 0,01.`)
      if (Math.round(amount * 100) !== amount * 100) return setPayError(`Phiếu ${note.code}: tối đa 2 chữ số thập phân.`)
      if (amount > note.debtAmount) return setPayError(`Phiếu ${note.code}: vượt quá dư nợ còn lại (${formatVND(note.debtAmount)}).`)
      details.push({ stockInNoteId: note.noteId, amount })
    }
    if (details.length === 0) return setPayError("Nhập số tiền thanh toán cho ít nhất một phiếu nhập.")

    // The backend requires `amount` to equal the sum of the allocations exactly.
    const amount = Math.round(details.reduce((s, d) => s + d.amount, 0) * 100) / 100
    setIsPaying(true)
    setPayError(null)
    try {
      await supplierPaymentService.create(payTarget.supplier.supplierId, { amount, details })
      setPayTarget(null)
      await load()
    } catch (e) {
      setPayError(
        getApiErrorMessage(e, "Không tạo được phiếu thanh toán.", {
          400: "Dữ liệu thanh toán không hợp lệ (tổng phân bổ phải bằng số tiền, mỗi phiếu nhập chỉ xuất hiện một lần).",
          404: "Không tìm thấy nhà cung cấp hoặc phiếu nhập không thuộc nhà cung cấp này.",
          409: "Một khoản phân bổ lớn hơn dư nợ còn lại. Dữ liệu có thể đã thay đổi — vui lòng tải lại.",
        }),
      )
    } finally {
      setIsPaying(false)
    }
  }

  // ── History ──
  const loadHistory = useCallback(async (supplierId: string, page: number) => {
    setHistoryLoading(true)
    setHistoryError(null)
    try {
      const result = await supplierPaymentService.list(supplierId, { page, size: LIST_PAGE_SIZE })
      setPayments(result.content)
      setHistoryPages(result.totalPages)
    } catch (e) {
      setHistoryError(getApiErrorMessage(e, "Không tải được lịch sử thanh toán."))
    } finally {
      setHistoryLoading(false)
    }
  }, [])

  useEffect(() => {
    if (historyTarget) loadHistory(historyTarget.supplierId, historyPage)
  }, [historyTarget, historyPage, loadHistory])

  function openHistory(supplier: ApiSupplier) {
    setHistoryTarget(supplier)
    setHistoryPage(0)
    setPayments([])
    setOpenPaymentId(null)
    setPaymentDetail(null)
  }

  async function togglePayment(paymentId: string) {
    if (!historyTarget) return
    if (openPaymentId === paymentId) {
      setOpenPaymentId(null)
      return
    }
    setOpenPaymentId(paymentId)
    setPaymentDetail(null)
    try {
      setPaymentDetail(await supplierPaymentService.get(historyTarget.supplierId, paymentId))
    } catch (e) {
      setHistoryError(getApiErrorMessage(e, "Không tải được chi tiết phiếu thanh toán.", { 404: "Không tìm thấy phiếu thanh toán." }))
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Công nợ nhà cung cấp"
        description={`Số dư công nợ theo nhà cung cấp, dựa trên các phiếu nhập hoàn tất và phiếu thanh toán. Tổng công nợ: ${formatVND(totalOutstanding)}`}
      />
      {error && <p className="text-sm text-destructive">{error}</p>}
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
                      <Button variant="ghost" size="sm" onClick={() => openHistory(row.supplier)}>
                        Lịch sử
                      </Button>
                      <Button size="sm" disabled={row.outstanding <= 0} onClick={() => openPay(row)}>
                        Thanh toán
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!payTarget} onOpenChange={(open) => !open && setPayTarget(null)}>
        <DialogContent className="flex max-h-[90vh] flex-col sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>Thanh toán công nợ — {payTarget?.supplier.supplierName}</DialogTitle>
            <DialogDescription>
              Nhập số tiền trả cho từng phiếu nhập còn nợ. Tổng thanh toán là tổng các khoản đã nhập.
            </DialogDescription>
          </DialogHeader>
          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto pr-1">
            {payError && <p className="text-sm text-destructive">{payError}</p>}
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="min-w-[120px]">Phiếu nhập</TableHead>
                    <TableHead className="min-w-[110px]">Ngày</TableHead>
                    <TableHead className="min-w-[140px] text-right">Dư nợ</TableHead>
                    <TableHead className="min-w-[180px]">Thanh toán</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {allocationEntries.map(({ note, value }) => (
                    <TableRow key={note.noteId}>
                      <TableCell className="font-medium">{note.code}</TableCell>
                      <TableCell className="text-muted-foreground">{formatVnDateTime(note.receiptDate)}</TableCell>
                      <TableCell className="text-right">
                        {formatVND(note.debtAmount)}{" "}
                        {note.paymentStatus === "PARTIAL" && <Badge variant="outline">Một phần</Badge>}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Input
                            aria-label="Số tiền phân bổ"
                            type="number"
                            min={0}
                            step="0.01"
                            max={note.debtAmount}
                            value={value}
                            onChange={(e) => setAllocations((a) => ({ ...a, [note.noteId]: e.target.value }))}
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setAllocations((a) => ({ ...a, [note.noteId]: String(note.debtAmount) }))}
                          >
                            Hết
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <div className="flex justify-between text-sm font-medium">
              <span>Tổng thanh toán</span>
              <span>{formatVND(allocationTotal)}</span>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" disabled={isPaying} onClick={() => setPayTarget(null)}>
              Đóng
            </Button>
            <Button disabled={isPaying} onClick={handlePay}>
              Xác nhận thanh toán
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Sheet open={!!historyTarget} onOpenChange={(open) => !open && setHistoryTarget(null)}>
        <SheetContent className="w-full gap-0 sm:max-w-[520px]">
          <SheetHeader>
            <SheetTitle>Lịch sử thanh toán</SheetTitle>
            <SheetDescription>{historyTarget?.supplierName}</SheetDescription>
          </SheetHeader>
          <div className="flex flex-col gap-3 overflow-y-auto px-4 pb-4">
            {historyError && <p className="text-sm text-destructive">{historyError}</p>}
            {historyLoading && <ListItemCardSkeleton items={3} />}
            {!historyLoading && payments.length === 0 && !historyError && (
              <EmptyState compact title="Chưa có phiếu thanh toán nào" />
            )}
            {payments.map((p) => (
              <div key={p.id} className="rounded-lg border p-3 text-sm">
                <button
                  type="button"
                  aria-expanded={openPaymentId === p.id}
                  className="flex w-full items-center justify-between rounded-sm text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  onClick={() => togglePayment(p.id)}
                >
                  <div>
                    <p className="font-medium">{p.code}</p>
                    <p className="text-xs text-muted-foreground">{formatVnDateTime(p.createdAt)}</p>
                  </div>
                  <span className="font-medium">{formatVND(p.amount)}</span>
                </button>
                {openPaymentId === p.id && (
                  <div className="mt-2 flex flex-col gap-1 border-t pt-2">
                    {!paymentDetail ? (
                      <LinesSkeleton lines={2} className="h-3.5 w-full" />
                    ) : (
                      paymentDetail.details.map((d) => (
                        <div key={d.id} className="flex justify-between text-muted-foreground">
                          <span>{d.stockInNoteCode}</span>
                          <span>{formatVND(d.amount)}</span>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            ))}
            <DataPagination
              page={historyPage + 1}
              totalPages={historyPages}
              onPageChange={(p) => setHistoryPage(p - 1)}
            />
          </div>
        </SheetContent>
      </Sheet>
    </div>
  )
}
