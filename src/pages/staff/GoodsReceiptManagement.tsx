import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PlusCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/common/PageHeader";
import { ROUTES } from "@/config/routes";
import { staffService } from "@/services/staffService";
import type { GoodsReceipt } from "@/types";

export default function GoodsReceiptManagement() {
  const [receipts, setReceipts] = useState<GoodsReceipt[]>([]);

  useEffect(() => {
    staffService.listGoodsReceipts().then(setReceipts);
  }, []);

  async function handleCancel(id: string) {
    await staffService.cancelGoodsReceipt(id);
    setReceipts((current) => current.map((receipt) => (receipt.id === id ? { ...receipt, status: "cancelled" } : receipt)));
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Goods Receipt Management"
        description="Create and manage goods receipt notes from suppliers."
        actions={
          <Button>
            <PlusCircle className="h-4 w-4" />
            New receipt
          </Button>
        }
      />
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Code</TableHead>
                <TableHead>Supplier</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Payment</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {receipts.map((receipt) => (
                <TableRow key={receipt.id}>
                  <TableCell className="font-medium">{receipt.code}</TableCell>
                  <TableCell className="text-muted-foreground">{receipt.supplierName}</TableCell>
                  <TableCell>{receipt.totalAmount.toLocaleString()} ₫</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="capitalize">
                      {receipt.paymentStatus}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={receipt.status === "confirmed" ? "default" : receipt.status === "cancelled" ? "destructive" : "secondary"} className="capitalize">
                      {receipt.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="sm" asChild>
                      <Link to={ROUTES.STAFF.goodsReceiptDetails(receipt.id)}>View</Link>
                    </Button>
                    {receipt.status !== "cancelled" && (
                      <Button variant="ghost" size="sm" onClick={() => handleCancel(receipt.id)}>
                        Cancel
                      </Button>
                    )}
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
