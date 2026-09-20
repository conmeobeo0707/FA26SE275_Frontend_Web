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
        title="AI Moderation Logs"
        description="Review automated moderation decisions and override them when needed."
      />
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Item</TableHead>
                <TableHead>AI Action</TableHead>
                <TableHead>Confidence</TableHead>
                <TableHead className="text-right">Override</TableHead>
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
                      Override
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
