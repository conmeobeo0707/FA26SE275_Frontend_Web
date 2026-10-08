import { useEffect, useState } from "react";
import { PlusCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/common/PageHeader";
import { managerService } from "@/services/managerService";
import type { ExpenseVoucher } from "@/types";

export default function ExpenseVouchers() {
  const [vouchers, setVouchers] = useState<ExpenseVoucher[]>([]);

  useEffect(() => {
    managerService.listExpenseVouchers().then(setVouchers);
  }, []);

  async function handleCancel(id: string) {
    await managerService.cancelExpenseVoucher(id);
    setVouchers((current) => current.map((voucher) => (voucher.id === id ? { ...voucher, status: "cancelled" } : voucher)));
  }

  const byCategory = vouchers.reduce<Record<string, number>>((acc, voucher) => {
    if (voucher.status === "active") acc[voucher.category] = (acc[voucher.category] ?? 0) + voucher.amount;
    return acc;
  }, {});

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Expense Vouchers"
        description="Create and track expenses, grouped by category and month."
        actions={
          <Button>
            <PlusCircle className="h-4 w-4" />
            New voucher
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Object.entries(byCategory).map(([category, amount]) => (
          <Card key={category}>
            <CardContent className="p-4">
              <p className="text-xs font-medium capitalize text-muted-foreground">{category}</p>
              <p className="mt-1 text-lg font-semibold">{amount.toLocaleString()} ₫</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Code</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {vouchers.map((voucher) => (
                <TableRow key={voucher.id}>
                  <TableCell className="font-medium">{voucher.code}</TableCell>
                  <TableCell className="capitalize text-muted-foreground">{voucher.category}</TableCell>
                  <TableCell>{voucher.description}</TableCell>
                  <TableCell>{voucher.amount.toLocaleString()} ₫</TableCell>
                  <TableCell>
                    <Badge variant={voucher.status === "active" ? "default" : "outline"}>{voucher.status}</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    {voucher.status === "active" && (
                      <Button variant="ghost" size="sm" onClick={() => handleCancel(voucher.id)}>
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
