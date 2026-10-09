import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/common/PageHeader";
import { managerService } from "@/services/managerService";
import type { CashFlow, Payment } from "@/types";

export default function PaymentManagement() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [cashFlow, setCashFlow] = useState<CashFlow[]>([]);

  useEffect(() => {
    managerService.listPayments().then(setPayments);
    managerService.getCashFlow().then(setCashFlow);
  }, []);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Payment Management" description="Payments received and the monthly cash flow report." />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Monthly cash flow</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Month</TableHead>
                <TableHead>Income</TableHead>
                <TableHead>Expense</TableHead>
                <TableHead>Net</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {cashFlow.map((row) => (
                <TableRow key={row.month}>
                  <TableCell className="font-medium">{row.month}</TableCell>
                  <TableCell className="text-emerald-600">{row.income.toLocaleString()} ₫</TableCell>
                  <TableCell className="text-red-600">{row.expense.toLocaleString()} ₫</TableCell>
                  <TableCell className="font-medium">{row.net.toLocaleString()} ₫</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Method</TableHead>
                <TableHead>Paid at</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {payments.map((payment) => (
                <TableRow key={payment.id}>
                  <TableCell className="font-medium">{payment.orderId}</TableCell>
                  <TableCell>{payment.amount.toLocaleString()} ₫</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="capitalize">
                      {payment.method.replace("_", " ")}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{new Date(payment.paidAt).toLocaleString()}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
