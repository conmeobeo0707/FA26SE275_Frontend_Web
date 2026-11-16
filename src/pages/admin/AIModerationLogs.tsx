import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/common/PageHeader";
import { mockAdminDashboard } from "@/mockdata/dashboard";

export default function AIModerationLogs() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Nhật ký kiểm duyệt AI"
        description="Xem lại các quyết định kiểm duyệt tự động và ghi đè khi cần thiết."
      />
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mục</TableHead>
                <TableHead>Hành động AI</TableHead>
                <TableHead>Độ tin cậy</TableHead>
                <TableHead className="text-right">Ghi đè</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {mockAdminDashboard.aiModerationOverview.map((entry) => (
                <TableRow key={entry.id}>
                  <TableCell className="font-medium">{entry.item}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{entry.action}</Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{Math.round(entry.confidence * 100)}%</TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="sm">
                      Ghi đè
                    </Button>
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
