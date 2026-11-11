import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/common/PageHeader";
import { reportService } from "@/services/reportService";
import { mockAdminDashboard } from "@/mockdata/dashboard";

type Report = (typeof mockAdminDashboard.recentReports)[number];

export default function ReportsManagement() {
  const [reports, setReports] = useState<Report[]>([]);

  useEffect(() => {
    reportService.list().then(setReports);
  }, []);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Quản lý báo cáo" description="Xem lại các báo cáo về công thức, bình luận và cửa hàng." />
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Đối tượng</TableHead>
                <TableHead>Lý do</TableHead>
                <TableHead>Trạng thái</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {reports.map((report) => (
                <TableRow key={report.id}>
                  <TableCell className="font-medium">{report.subject}</TableCell>
                  <TableCell className="text-muted-foreground">{report.reason}</TableCell>
                  <TableCell>
                    <Badge variant={report.status === "pending" ? "secondary" : "outline"} className="capitalize">
                      {report.status}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
