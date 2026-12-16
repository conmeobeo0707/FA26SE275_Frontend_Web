import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { TableRowsSkeleton } from "@/components/ui/skeleton-patterns";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDateTime } from "@/lib/format";
import { STATUS_TONE_CLASS } from "@/lib/statusStyles";
import { STOCKTAKE_STATUS_LABEL, STOCKTAKE_STATUS_TONE } from "@/lib/stockNoteStatus";
import type { ApiStocktakeNote } from "@/types";

interface StocktakeTableProps {
  notes: ApiStocktakeNote[];
  isLoading: boolean;
  emptyMessage: string;
  /** Name of the assigned staff member. */
  staffName: (userId: string) => string;
  onView: (note: ApiStocktakeNote) => void;
}

export function StocktakeTable({ notes, isLoading, emptyMessage, staffName, onView }: StocktakeTableProps) {
  return (
    <Card>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Mã phiếu</TableHead>
              <TableHead>Ngày tạo</TableHead>
              <TableHead>Nhân viên phụ trách</TableHead>
              <TableHead>Trạng thái</TableHead>
              <TableHead className="text-right">Chi tiết</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={5} className="p-0">
                  <TableRowsSkeleton columns={["text", "text", "text", "badge", "actions"]} />
                </TableCell>
              </TableRow>
            ) : notes.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="py-12 text-center text-muted-foreground"
                >
                  {emptyMessage}
                </TableCell>
              </TableRow>
            ) : (
              notes.map((stocktakeNote) => (
                <TableRow key={stocktakeNote.noteId}>
                  <TableCell className="font-medium">
                    {stocktakeNote.code}
                  </TableCell>
                  <TableCell>
                    {formatDateTime(stocktakeNote.stocktakeDate)}
                  </TableCell>
                  <TableCell>
                    {stocktakeNote.handleBy ? staffName(stocktakeNote.handleBy) : "—"}
                  </TableCell>
                  <TableCell>
                    <Badge className={STATUS_TONE_CLASS[STOCKTAKE_STATUS_TONE[stocktakeNote.status]]}>
                      {STOCKTAKE_STATUS_LABEL[stocktakeNote.status]}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onView(stocktakeNote)}
                    >
                      Xem
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
