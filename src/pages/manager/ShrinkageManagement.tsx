import { useEffect, useState } from "react";
import { PlusCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/common/PageHeader";
import { managerService } from "@/services/managerService";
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
        title="Shrinkage Management"
        description="Write-off notes for expired or damaged goods, and the weekly/monthly waste report."
        actions={
          <Button>
            <PlusCircle className="h-4 w-4" />
            New write-off
          </Button>
        }
      />

      <p className="rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-700">
        Dữ liệu mẫu — chưa có API hao hụt từ backend. Trang này sẽ được nối khi phần kho (stock-out DISPOSAL / kiểm kê) được tích hợp.
      </p>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Waste report</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Total written off this period: <span className="font-semibold text-foreground">{totalWasted} units</span>
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product</TableHead>
                <TableHead>Quantity</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Note</TableHead>
                <TableHead>Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {notes.map((note) => (
                <TableRow key={note.id}>
                  <TableCell className="font-medium">{note.productName}</TableCell>
                  <TableCell>{note.quantity}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="capitalize">
                      {note.reason}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{note.note ?? "—"}</TableCell>
                  <TableCell className="text-muted-foreground">{new Date(note.createdAt).toLocaleDateString()}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
