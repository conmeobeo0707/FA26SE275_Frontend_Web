import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/common/PageHeader";
import { staffService } from "@/services/staffService";
import type { GoodsReceipt } from "@/types";

export default function GoodsReceiptDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [receipt, setReceipt] = useState<GoodsReceipt | null>(null);

  useEffect(() => {
    if (!id) return;
    staffService.getGoodsReceipt(id).then((result) => setReceipt(result ?? null));
  }, [id]);

  if (!receipt) return null;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={`Goods Receipt ${receipt.code}`} description={`From ${receipt.supplierName}`} />
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">Items</CardTitle>
          <Badge className="capitalize">{receipt.status}</Badge>
        </CardHeader>
        <CardContent className="space-y-3">
          {receipt.items.map((item) => (
            <div key={item.productId} className="flex items-center justify-between rounded-lg border p-3">
              <div>
                <p className="text-sm font-medium">{item.productName}</p>
                <p className="text-xs text-muted-foreground">Qty {item.quantity}</p>
              </div>
              <p className="text-sm font-medium">{(item.quantity * item.unitPrice).toLocaleString()} ₫</p>
            </div>
          ))}
          <div className="flex items-center justify-between border-t pt-3 text-sm font-semibold">
            <span>Total</span>
            <span>{receipt.totalAmount.toLocaleString()} ₫</span>
          </div>
          <button className="text-sm text-muted-foreground underline" onClick={() => navigate(-1)}>
            Back to goods receipts
          </button>
        </CardContent>
      </Card>
    </div>
  );
}
