import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/common/PageHeader";
import { managerService } from "@/services/managerService";
import type { SupplierDebt as SupplierDebtRow } from "@/types";

export default function SupplierDebt() {
  const [debts, setDebts] = useState<SupplierDebtRow[]>([]);

  useEffect(() => {
    managerService.listSupplierDebts().then(setDebts);
  }, []);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Supplier Debt" description="Outstanding balances by supplier, based on goods receipts and payments." />
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Supplier</TableHead>
                <TableHead>Total debt</TableHead>
                <TableHead>Paid</TableHead>
                <TableHead>Outstanding</TableHead>
                <TableHead>Last receipt</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {debts.map((debt) => (
                <TableRow key={debt.supplierId}>
                  <TableCell className="font-medium">{debt.supplierName}</TableCell>
                  <TableCell>{debt.totalDebt.toLocaleString()} ₫</TableCell>
                  <TableCell className="text-emerald-600">{debt.totalPaid.toLocaleString()} ₫</TableCell>
                  <TableCell className="text-red-600 font-medium">{debt.totalOutstanding.toLocaleString()} ₫</TableCell>
                  <TableCell className="text-muted-foreground">
                    {debt.lastGoodsReceiptAt ? new Date(debt.lastGoodsReceiptAt).toLocaleDateString() : "—"}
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
