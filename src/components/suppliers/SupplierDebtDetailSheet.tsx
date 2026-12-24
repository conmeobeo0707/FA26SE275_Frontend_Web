import { Fragment, useState, type ReactNode } from "react"
import { useQuery } from "@tanstack/react-query"
import { ChevronDown, ChevronRight, History, ReceiptText } from "lucide-react"

import { DataPagination } from "@/components/common/DataPagination"
import { TableEmptyRow } from "@/components/common/EmptyState"
import { TableErrorRow } from "@/components/common/ErrorState"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { LinesSkeleton, TableRowsSkeleton } from "@/components/ui/skeleton-patterns"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { getApiErrorMessage } from "@/lib/apiError"
import { formatDateTime, formatVND } from "@/lib/format"
import { LIST_PAGE_SIZE } from "@/lib/pagination"
import type { SupplierDebtRow } from "@/lib/supplierDebt"
import { cn } from "@/lib/utils"
import { supplierPaymentService } from "@/services/supplierPaymentService"

interface SupplierDebtDetailSheetProps {
  /** `null` closes the sheet. The page passes the fresh row after each reload. */
  row: SupplierDebtRow | null
  onClose: () => void
  onPay: (row: SupplierDebtRow) => void
}

/** One supplier: the debt figures from the table, its open stock-in notes and its payment history. */
export function SupplierDebtDetailSheet({ row, onClose, onPay }: SupplierDebtDetailSheetProps) {
  return (
    <Sheet open={!!row} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-3xl">
        {row && (
          <>
            <SheetHeader className="pr-12">
              <SheetTitle className="text-xl">{row.supplier.supplierName}</SheetTitle>
              <SheetDescription>
                {row.lastReceiptAt ? `Lần nhập gần nhất ${formatDateTime(row.lastReceiptAt)}` : "Chưa có phiếu nhập hoàn tất"}
              </SheetDescription>
            </SheetHeader>

            <div className="flex flex-col gap-6 px-4 pb-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <Figure label="Tổng đã nhập">{formatVND(row.total)}</Figure>
                <Figure label="Đã trả" className="text-success">{formatVND(row.paid)}</Figure>
                <Figure label="Còn nợ" className={row.outstanding > 0 ? "text-destructive" : "text-muted-foreground"}>
                  {formatVND(row.outstanding)}
                </Figure>
              </div>

              <Tabs defaultValue="open">
                <TabsList>
                  <TabsTrigger value="open">Phiếu còn nợ ({row.openNotes.length})</TabsTrigger>
                  <TabsTrigger value="history">Lịch sử thanh toán</TabsTrigger>
                </TabsList>
                <TabsContent value="open" className="mt-4">
                  <OpenNotesTable row={row} />
                </TabsContent>
                <TabsContent value="history" className="mt-4">
                  {/* Keyed by the paid total, so a new payment reloads the history from page 1. */}
                  <PaymentHistory key={`${row.supplier.supplierId}-${row.paid}`} supplierId={row.supplier.supplierId} />
                </TabsContent>
              </Tabs>
            </div>

            {row.outstanding > 0 && (
              <SheetFooter className="sticky bottom-0 flex-row justify-end border-t bg-background">
                <Button onClick={() => onPay(row)}>Thanh toán</Button>
              </SheetFooter>
            )}
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}

function Figure({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <div className="rounded-lg border bg-muted/30 p-3">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className={cn("mt-1 text-lg font-semibold tabular-nums", className)}>{children}</p>
    </div>
  )
}

function OpenNotesTable({ row }: { row: SupplierDebtRow }) {
  return (
    <div className="overflow-x-auto rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Phiếu nhập</TableHead>
            <TableHead>Ngày nhập</TableHead>
            <TableHead className="text-right">Tổng tiền</TableHead>
            <TableHead className="text-right">Đã trả</TableHead>
            <TableHead className="text-right">Còn nợ</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {row.openNotes.length === 0 ? (
            <TableEmptyRow colSpan={5} compact icon={ReceiptText} title="Không còn phiếu nhập nào đang nợ" />
          ) : (
            row.openNotes.map((note) => (
              <TableRow key={note.noteId}>
                <TableCell className="whitespace-nowrap">
                  <span className="font-semibold">{note.code}</span>
                </TableCell>
                <TableCell className="whitespace-nowrap tabular-nums text-muted-foreground">
                  {formatDateTime(note.receiptDate)}
                </TableCell>
                <TableCell className="whitespace-nowrap text-right tabular-nums">{formatVND(note.totalAmount)}</TableCell>
                <TableCell className="whitespace-nowrap text-right tabular-nums text-muted-foreground">
                  {formatVND(note.paidAmount)}
                </TableCell>
                <TableCell className="whitespace-nowrap text-right font-semibold tabular-nums text-destructive">
                  {formatVND(note.debtAmount)}
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  )
}

function PaymentHistory({ supplierId }: { supplierId: string }) {
  const [page, setPage] = useState(0)
  const [openId, setOpenId] = useState<string | null>(null)
  const historyQuery = useQuery({
    queryKey: ["supplier-payments", supplierId, page],
    queryFn: () => supplierPaymentService.list(supplierId, { page, size: LIST_PAGE_SIZE }),
  })
  const totalPages = historyQuery.data?.totalPages ?? 0
  const columnCount = 5

  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-x-auto rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-8">
                <span className="sr-only">Mở chi tiết</span>
              </TableHead>
              <TableHead>Mã phiếu TT</TableHead>
              <TableHead>Ngày</TableHead>
              <TableHead>Người tạo</TableHead>
              <TableHead className="text-right">Số tiền</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {historyQuery.isPending ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={columnCount} className="p-0">
                  <TableRowsSkeleton columns={["text", "text", "text", "text", "text"]} rows={3} />
                </TableCell>
              </TableRow>
            ) : historyQuery.error ? (
              <TableErrorRow
                colSpan={columnCount}
                compact
                message={getApiErrorMessage(historyQuery.error, "Không tải được lịch sử thanh toán.")}
                onRetry={() => void historyQuery.refetch()}
              />
            ) : historyQuery.data.content.length === 0 ? (
              <TableEmptyRow colSpan={columnCount} compact icon={History} title="Chưa có phiếu thanh toán nào" />
            ) : (
              historyQuery.data.content.map((payment) => {
                const isOpen = openId === payment.id
                return (
                  <Fragment key={payment.id}>
                    <TableRow className="cursor-pointer" onClick={() => setOpenId(isOpen ? null : payment.id)}>
                      <TableCell>
                        <button
                          type="button"
                          aria-expanded={isOpen}
                          aria-label={`${isOpen ? "Đóng" : "Mở"} chi tiết ${payment.code}`}
                          className="flex items-center text-muted-foreground"
                          onClick={(event) => {
                            event.stopPropagation()
                            setOpenId(isOpen ? null : payment.id)
                          }}
                        >
                          {isOpen ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
                        </button>
                      </TableCell>
                      <TableCell className="whitespace-nowrap font-semibold">{payment.code}</TableCell>
                      <TableCell className="whitespace-nowrap tabular-nums text-muted-foreground">
                        {formatDateTime(payment.createdAt)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">{payment.createdBy?.fullName ?? "—"}</TableCell>
                      <TableCell className="whitespace-nowrap text-right font-semibold tabular-nums">
                        {formatVND(payment.amount)}
                      </TableCell>
                    </TableRow>
                    {isOpen && (
                      <TableRow className="bg-muted/30 hover:bg-muted/30">
                        <TableCell />
                        <TableCell colSpan={columnCount - 1}>
                          <PaymentAllocations supplierId={supplierId} paymentId={payment.id} />
                        </TableCell>
                      </TableRow>
                    )}
                  </Fragment>
                )
              })
            )}
          </TableBody>
        </Table>
      </div>
      {!historyQuery.isPending && !historyQuery.error && totalPages > 1 && (
        <DataPagination
          page={page + 1}
          totalPages={totalPages}
          onPageChange={(p) => {
            setPage(p - 1)
            setOpenId(null)
          }}
        />
      )}
    </div>
  )
}

/** Which stock-in notes one payment went to (`GET /payments/{id}`), loaded when its row is opened. */
function PaymentAllocations({ supplierId, paymentId }: { supplierId: string; paymentId: string }) {
  const detailQuery = useQuery({
    queryKey: ["supplier-payment", supplierId, paymentId],
    queryFn: () => supplierPaymentService.get(supplierId, paymentId),
  })

  if (detailQuery.isPending) return <LinesSkeleton lines={2} className="h-3.5 w-full" />
  if (detailQuery.error) {
    return (
      <p className="text-sm text-destructive">
        {getApiErrorMessage(detailQuery.error, "Không tải được chi tiết phiếu thanh toán.", {
          404: "Không tìm thấy phiếu thanh toán.",
        })}
      </p>
    )
  }
  return (
    <div className="flex flex-col gap-1 text-sm">
      <p className="text-xs font-medium text-muted-foreground">Đã trả cho phiếu nhập</p>
      {detailQuery.data.details.map((d) => (
        <div key={d.id} className="flex justify-between gap-4">
          <span>{d.stockInNoteCode}</span>
          <span className="tabular-nums">{formatVND(d.amount)}</span>
        </div>
      ))}
    </div>
  )
}
