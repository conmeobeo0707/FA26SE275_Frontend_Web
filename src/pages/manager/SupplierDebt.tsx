import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/common/PageHeader";
import { supplierApiService } from "@/services/supplierApiService";
import type { ApiSupplier } from "@/types";

interface SupplierBalance {
  supplierId: string;
  supplierName: string;
  totalAmount: number;
  totalPaid: number;
  outstanding: number;
  latestReceipt: string | null;
}

export default function SupplierDebt() {
  const [balances, setBalances] = useState<SupplierBalance[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function loadBalances() {
      setLoading(true); setError(null);
      try {
        const supplierPage = await supplierApiService.list({ page: 0, size: 100, sort: "supplierName,asc" });
        const result = await Promise.all(supplierPage.content.map(async (supplier: ApiSupplier) => {
          const completedNotes = await supplierApiService.stockInHistoryAll(supplier.supplierId, { status: "COMPLETED", sort: "createdAt,desc" });
          return {
            supplierId: supplier.supplierId,
            supplierName: supplier.supplierName,
            totalAmount: completedNotes.reduce((sum, stockInNote) => sum + stockInNote.totalAmount, 0),
            totalPaid: completedNotes.reduce((sum, stockInNote) => sum + stockInNote.paidAmount, 0),
            outstanding: completedNotes.reduce((sum, stockInNote) => sum + stockInNote.debtAmount, 0),
            latestReceipt: completedNotes[0]?.receiptDate ?? null,
          } satisfies SupplierBalance;
        }));
        if (active) setBalances(result);
      } catch {
        if (active) setError("Không thể tải công nợ nhà cung cấp.");
      } finally { if (active) setLoading(false); }
    }
    void loadBalances();
    return () => { active = false; };
  }, []);

  return <div className="flex flex-col gap-6">
    <PageHeader title="Công nợ nhà cung cấp" description="Tổng hợp từ các phiếu nhập đã hoàn tất và khoản thanh toán được phân bổ." />
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    <Card><CardContent className="p-0"><Table>
      <TableHeader><TableRow><TableHead>Nhà cung cấp</TableHead><TableHead>Tổng phiếu nhập</TableHead><TableHead>Đã thanh toán</TableHead><TableHead>Còn nợ</TableHead><TableHead>Phiếu nhập gần nhất</TableHead></TableRow></TableHeader>
      <TableBody>{loading ? <TableRow><TableCell colSpan={5} className="py-12 text-center text-muted-foreground">Đang tải công nợ…</TableCell></TableRow> : balances.length === 0 ? <TableRow><TableCell colSpan={5} className="py-12 text-center text-muted-foreground">Chưa có dữ liệu công nợ</TableCell></TableRow> : balances.map((balance) => <TableRow key={balance.supplierId}>
        <TableCell className="font-medium">{balance.supplierName}</TableCell><TableCell>{balance.totalAmount.toLocaleString("vi-VN")} ₫</TableCell><TableCell className="text-emerald-600">{balance.totalPaid.toLocaleString("vi-VN")} ₫</TableCell><TableCell className="font-medium text-red-600">{balance.outstanding.toLocaleString("vi-VN")} ₫</TableCell><TableCell className="text-muted-foreground">{balance.latestReceipt ? new Date(balance.latestReceipt).toLocaleDateString("vi-VN") : "—"}</TableCell>
      </TableRow>)}</TableBody>
    </Table></CardContent></Card>
  </div>;
}
