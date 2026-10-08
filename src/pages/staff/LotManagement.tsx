import { useEffect, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/common/PageHeader";
import { staffService } from "@/services/staffService";
import type { Lot } from "@/types";

const EXPIRY_WARNING_DAYS = 14;

export default function LotManagement() {
  const [lots, setLots] = useState<Lot[]>([]);

  useEffect(() => {
    staffService.listLots().then(setLots);
  }, []);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Lot Management" description="View inventory by lot and get alerts for upcoming expiry dates." />
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product</TableHead>
                <TableHead>Lot number</TableHead>
                <TableHead>Quantity</TableHead>
                <TableHead>Received</TableHead>
                <TableHead>Expiry</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {lots.map((lot) => {
                const daysToExpiry = Math.ceil((new Date(lot.expiryDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
                const expiringSoon = daysToExpiry <= EXPIRY_WARNING_DAYS;
                return (
                  <TableRow key={lot.id}>
                    <TableCell className="font-medium">{lot.productName}</TableCell>
                    <TableCell className="text-muted-foreground">{lot.lotNumber}</TableCell>
                    <TableCell>{lot.quantity}</TableCell>
                    <TableCell className="text-muted-foreground">{new Date(lot.receivedAt).toLocaleDateString()}</TableCell>
                    <TableCell>
                      {expiringSoon ? (
                        <Badge variant="destructive" className="gap-1">
                          <AlertTriangle className="h-3 w-3" /> {new Date(lot.expiryDate).toLocaleDateString()}
                        </Badge>
                      ) : (
                        <span className="text-muted-foreground">{new Date(lot.expiryDate).toLocaleDateString()}</span>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
