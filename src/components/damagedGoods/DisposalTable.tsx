import { formatVnDateTime } from "@/lib/vnTime";
import { Badge } from "@/components/ui/badge";
import { TableEmptyRow } from "@/components/common/EmptyState";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { TableRowsSkeleton } from "@/components/ui/skeleton-patterns";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { disposalStatus } from "@/lib/disposal";
import { formatVND } from "@/lib/format";
import { STATUS_TONE_CLASS } from "@/lib/statusStyles";
import { NOTE_STATUS_TONE } from "@/lib/stockNoteStatus";
import type { ApiStockOutNote } from "@/types";

interface DisposalTableProps {
  notes: ApiStockOutNote[];
  isLoading: boolean;
  onView: (note: ApiStockOutNote) => void;
}

export function DisposalTable({ notes, isLoading, onView }: DisposalTableProps) {
  return (
    <Card>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Mã phiếu</TableHead>
              <TableHead className="text-right">Giá vốn</TableHead>
              <TableHead>Trạng thái</TableHead>
              <TableHead>Ngày tạo</TableHead>
              <TableHead className="text-right">Thao tác</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={5} className="p-0">
                  <TableRowsSkeleton columns={["text", "text", "badge", "text", "actions"]} />
                </TableCell>
              </TableRow>
            ) : notes.length === 0 ? (
              <TableEmptyRow colSpan={5} icon={Trash2} title="Chưa có phiếu xuất hủy" />
            ) : (
              notes.map((stockOutNote) => (
                <TableRow key={stockOutNote.noteId}>
                  <TableCell className="font-medium">
                    {stockOutNote.code}
                  </TableCell>
                  <TableCell>{formatVND(stockOutNote.totalCost)}{stockOutNote.status === "PENDING" && <span className="block text-xs text-muted-foreground">Dự kiến</span>}</TableCell>
                  <TableCell>
                    <Badge className={STATUS_TONE_CLASS[NOTE_STATUS_TONE[stockOutNote.status]]}>
                      {disposalStatus(stockOutNote)}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {formatVnDateTime(stockOutNote.createdAt)}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => onView(stockOutNote)}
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
