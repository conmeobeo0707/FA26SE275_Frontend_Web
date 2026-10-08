import { useEffect, useState } from "react";
import { PlusCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/common/PageHeader";
import { useAuth } from "@/hooks/useAuth";
import { staffService } from "@/services/staffService";
import type { StocktakeSession } from "@/types";

export default function Stocktaking() {
  const { user } = useAuth();
  const [sessions, setSessions] = useState<StocktakeSession[]>([]);

  useEffect(() => {
    staffService.listStocktakeSessions().then(setSessions);
  }, []);

  async function handleCreate() {
    const session = await staffService.createStocktakeSession(user?.name ?? "Staff");
    setSessions((current) => [session, ...current]);
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Stocktaking"
        description="Create stocktake sessions and review stocktake history."
        actions={
          <Button onClick={handleCreate}>
            <PlusCircle className="h-4 w-4" />
            New session
          </Button>
        }
      />
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Code</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Started</TableHead>
                <TableHead>Discrepancies</TableHead>
                <TableHead>Created by</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sessions.map((session) => (
                <TableRow key={session.id}>
                  <TableCell className="font-medium">{session.code}</TableCell>
                  <TableCell>
                    <Badge variant={session.status === "completed" ? "default" : session.status === "cancelled" ? "destructive" : "secondary"} className="capitalize">
                      {session.status.replace("_", " ")}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{new Date(session.startedAt).toLocaleString()}</TableCell>
                  <TableCell>{session.discrepancyCount}</TableCell>
                  <TableCell className="text-muted-foreground">{session.createdBy}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
