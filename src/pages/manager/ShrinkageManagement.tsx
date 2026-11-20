import { useEffect, useState } from "react";
import { PlusCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/common/PageHeader";
import { managerService } from "@/services/managerService";
import { formatDate } from "@/lib/format";
import type { WriteOffNote } from "@/types";

// MOCK (intentionally kept): the backend has no write-off / shrinkage report endpoint. The closest
// real data is stock-out notes with type DISPOSAL (`GET /api/warehouse/stock-out?type=DISPOSAL`) and
// stocktake adjustments, but those belong to the warehouse (B3) integration, which is out of scope here.
// TODO(BE/B3): build this page from DISPOSAL stock-out notes + stocktake diffs.
export default function ShrinkageManagement() {
  const [notes, setNotes] = useState<WriteOffNote[]>([]);

  useEffect(() => {
    managerService.listWriteOffNotes().then(setNotes);
  }, []);

  const totalWasted = notes.reduce((sum, note) => sum + note.quantity, 0);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Quản lý hao hụt"
        description="Phiếu xuất hủy hàng hết hạn hoặc hư hỏng, và báo cáo hao hụt theo tuần/tháng."
        actions={
          <Button>
            <PlusCircle className="h-4 w-4" />
            Tạo phiếu xuất hủy
          </Button>
        }
      />

      <p className="rounded-md border border-warning/30 bg-warning/10 px-3 py-2 text-sm text-warning">
        Dữ liệu mẫu — chưa có API hao hụt từ backend. Trang này sẽ được nối khi phần kho (stock-out DISPOSAL / kiểm kê) được tích hợp.
      </p>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Báo cáo hao hụt</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Tổng đã xuất hủy trong kỳ: <span className="font-semibold text-foreground">{totalWasted} đơn vị</span>
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Sản phẩm</TableHead>
                <TableHead className="text-right">Số lượng</TableHead>
                <TableHead>Lý do</TableHead>
                <TableHead>Ghi chú</TableHead>
                <TableHead>Ngày</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {notes.map((note) => (
                <TableRow key={note.id}>
                  <TableCell className="font-medium">{note.productName}</TableCell>
                  <TableCell className="text-right">{note.quantity}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="capitalize">
                      {note.reason}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{note.note ?? "—"}</TableCell>
                  <TableCell className="text-muted-foreground">{formatDate(note.createdAt)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
