import { useMemo, useState } from "react"
import { ClipboardList } from "lucide-react"

import { SortableTableHead, type SortDir } from "@/components/common/SortableTableHead"
import { EmptyState } from "@/components/common/EmptyState"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { TableRowsSkeleton } from "@/components/ui/skeleton-patterns"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { formatDateTime } from "@/lib/format"
import { handlerName, REQUEST_QUOTE_STATUS_LABEL, REQUEST_QUOTE_STATUS_TONE } from "@/lib/requestQuoteStatus"
import { STATUS_TONE_CLASS } from "@/lib/statusStyles"
import type { ApiRequestQuoteStatus, ApiRequestQuoteSummary } from "@/types"

type TabValue = ApiRequestQuoteStatus | "all"

const EMPTY_MESSAGE: Record<TabValue, string> = {
  all: "Chưa có yêu cầu đặt sỉ nào",
  PENDING: "Không có yêu cầu nào đang chờ tiếp nhận",
  IN_PROGRESS: "Không có yêu cầu nào đang xử lý",
  ORDERED: "Chưa có yêu cầu nào được tạo đơn",
  REJECTED: "Chưa có yêu cầu nào bị từ chối",
  CANCELLED: "Chưa có yêu cầu nào bị khách hủy",
}

/** Header of the "Kết quả" column: named after what it holds on the tabs where that is known. */
const RESULT_HEADER: Partial<Record<TabValue, string>> = {
  REJECTED: "Lý do từ chối",
  ORDERED: "Ghi chú kết quả",
}

/**
 * Outcome text a list row carries: the reject reason, or the staff's result note (ORDERED, or IN_PROGRESS
 * after the linked order was cancelled and BE reopened the quote, keeping the old note).
 */
function resultText(r: ApiRequestQuoteSummary): string | null {
  if (r.status === "REJECTED") return r.rejectReason ?? null
  if (r.status === "ORDERED" || r.status === "IN_PROGRESS") return r.resultNote ?? null
  return null
}

type SortField = "itemCount" | "createdAt"

const SORT_ACCESSOR: Record<SortField, (r: ApiRequestQuoteSummary) => number> = {
  itemCount: (r) => r.itemCount,
  createdAt: (r) => new Date(r.createdAt).getTime(),
}

interface RequestQuoteTableProps {
  rows: ApiRequestQuoteSummary[]
  isLoading: boolean
  /** The status tab decides which columns are worth showing. */
  statusTab: TabValue
  currentUserId: string | undefined
  onView: (id: string) => void
}

/** One page of quotes. Sorting only reorders the rows on screen: the BE always returns newest first. */
export function RequestQuoteTable({ rows, isLoading, statusTab, currentUserId, onView }: RequestQuoteTableProps) {
  const [sortField, setSortField] = useState<SortField | null>(null)
  const [sortDir, setSortDir] = useState<SortDir>("asc")

  function handleSort(field: SortField) {
    if (sortField !== field) {
      setSortField(field)
      setSortDir("asc")
    } else {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"))
    }
  }

  const sortedRows = useMemo(() => {
    if (!sortField) return rows
    const accessor = SORT_ACCESSOR[sortField]
    const sorted = [...rows].sort((a, b) => accessor(a) - accessor(b))
    return sortDir === "asc" ? sorted : sorted.reverse()
  }, [rows, sortField, sortDir])

  // Hide columns that are always empty on the current tab: nobody handles a PENDING quote yet, and a
  // cancelled one has no outcome text.
  const showHandler = statusTab !== "PENDING"
  const showResult = statusTab !== "PENDING" && statusTab !== "CANCELLED"

  return (
    <Card>
      <CardContent className="p-0">
        {!isLoading && sortedRows.length === 0 ? (
          <EmptyState icon={ClipboardList} title={EMPTY_MESSAGE[statusTab]} />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Liên hệ</TableHead>
                <SortableTableHead label="Số dòng hàng" field="itemCount" sortField={sortField} sortDir={sortDir} onSort={handleSort} className="text-right" />
                <TableHead>Trạng thái</TableHead>
                {showHandler && <TableHead>Người xử lý</TableHead>}
                {showResult && <TableHead>{RESULT_HEADER[statusTab] ?? "Ghi chú"}</TableHead>}
                <SortableTableHead label="Ngày gửi" field="createdAt" sortField={sortField} sortDir={sortDir} onSort={handleSort} />
                <TableHead className="text-right"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={5 + (showHandler ? 1 : 0) + (showResult ? 1 : 0)} className="p-0">
                    <TableRowsSkeleton columns={["text", "text", "badge", ...(showHandler ? (["text"] as const) : []), ...(showResult ? (["text"] as const) : []), "text", "actions"]} />
                  </TableCell>
                </TableRow>
              ) : sortedRows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell>
                    <p className="font-medium">{r.contactName ?? r.contactPhone}</p>
                    {r.contactName && <p className="text-xs text-muted-foreground">{r.contactPhone}</p>}
                  </TableCell>
                  <TableCell className="text-right">{r.itemCount}</TableCell>
                  <TableCell>
                    <Badge className={STATUS_TONE_CLASS[REQUEST_QUOTE_STATUS_TONE[r.status]]}>{REQUEST_QUOTE_STATUS_LABEL[r.status]}</Badge>
                  </TableCell>
                  {showHandler && (
                    <TableCell>
                      {r.handledBy ? (
                        r.handledBy.id === currentUserId ? (
                          <span className="font-medium">Bạn</span>
                        ) : (
                          <span className="text-muted-foreground">{handlerName(r.handledBy)}</span>
                        )
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                  )}
                  {showResult && (
                    <TableCell className="max-w-64 text-muted-foreground">
                      <TruncatedText text={resultText(r)} />
                    </TableCell>
                  )}
                  <TableCell className="text-muted-foreground">{formatDateTime(r.createdAt)}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="sm" onClick={() => onView(r.id)}>
                      Xem
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  )
}

/** One line, cut with "…"; the full text is in the native tooltip. */
function TruncatedText({ text }: { text: string | null }) {
  if (!text) return <>—</>
  return (
    <p className="truncate" title={text}>
      {text}
    </p>
  )
}
