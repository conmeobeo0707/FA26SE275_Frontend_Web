import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { DataPagination } from "@/components/common/DataPagination";
import { PageHeader } from "@/components/common/PageHeader";
import { CreateDisposalDialog } from "@/components/damagedGoods/CreateDisposalDialog";
import { DisposalActionDialog } from "@/components/damagedGoods/DisposalActionDialog";
import { DisposalDetailSheet } from "@/components/damagedGoods/DisposalDetailSheet";
import { DisposalTable } from "@/components/damagedGoods/DisposalTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/useAuth";
import { useDisposalDetail } from "@/hooks/useDisposalDetail";
import { useDisposalForm } from "@/hooks/useDisposalForm";
import { useUrlPage, useUrlState } from "@/hooks/useUrlState";
import { LIST_PAGE_SIZE } from "@/lib/pagination";
import { STOCK_OUT_STATUS_LABEL } from "@/lib/stockNoteStatus";
import { productApiService } from "@/services/productApiService";
import { stockOutService } from "@/services/stockOutService";
import type { ApiNoteStatus, ApiProduct, ApiStockOutNote } from "@/types";
import { DamagedGoodsSummaryCards } from "./DamagedGoodsSummaryCards";

const STATUS_TAB_VALUES = ["ALL", "PENDING", "COMPLETED", "CANCELLED"] as const satisfies readonly (ApiNoteStatus | "ALL")[];

/** Stock-out (disposal) notes. Staff create and complete them; Manager approves and sees the waste summary. */
export default function DamagedGoodsPage() {
  const { user } = useAuth();
  const [notes, setNotes] = useState<ApiStockOutNote[]>([]);
  const [products, setProducts] = useState<ApiProduct[]>([]);
  const [status, setStatus] = useUrlState<(typeof STATUS_TAB_VALUES)[number]>("status", "ALL", STATUS_TAB_VALUES);
  const [page, setPage] = useUrlPage();
  const [keyword, setKeyword] = useState("");
  const latestNotesRequest = useRef(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  /** Bumped after a successful action so the summary cards reload. */
  const [summaryKey, setSummaryKey] = useState(0);
  const selectableProducts = products.filter((product) => !product.combo && product.stockQuantity > 0);
  const productById = useMemo(
    () => new Map(products.map((product) => [product.productId, product])),
    [products],
  );

  const loadNotes = useCallback(async () => {
    const requestId = ++latestNotesRequest.current;
    setLoading(true);
    setError(null);
    try {
      const result = await stockOutService.list({
        keyword: keyword.trim() || undefined,
        type: "DISPOSAL",
        status: status === "ALL" ? undefined : status,
        page,
        size: LIST_PAGE_SIZE,
        sort: "createdAt,desc",
      });
      if (requestId !== latestNotesRequest.current) return;
      setNotes(result.content);
      setTotalPages(result.totalPages);
    } catch {
      if (requestId === latestNotesRequest.current) setError("Không thể tải danh sách phiếu xuất hủy.");
    } finally {
      if (requestId === latestNotesRequest.current) setLoading(false);
    }
  }, [page, status, keyword]);

  useEffect(() => {
    void loadNotes();
  }, [loadNotes]);
  useEffect(() => {
    productApiService
      .listAll({ sort: "name,asc" })
      .then(setProducts)
      .catch(() => setError("Không thể tải sản phẩm."));
  }, []);

  const form = useDisposalForm({ productById, onCreated: loadNotes });
  const disposal = useDisposalDetail({
    onChanged: () => {
      setSummaryKey((key) => key + 1);
      return loadNotes();
    },
    onError: setError,
  });

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Phiếu xuất hủy"
        description="Hàng hết hạn, hư hỏng hoặc thất thoát."
        actions={user?.role === "STAFF" && (
          <Button disabled={!selectableProducts.length} onClick={form.open}>Tạo phiếu xuất hủy</Button>
        )}
      />
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {user?.role === "MANAGER" && <DamagedGoodsSummaryCards refreshKey={summaryKey} />}
      <Tabs
        value={status}
        onValueChange={(value) => {
          setStatus(value as typeof status);
          setPage(0);
        }}
      >
        <TabsList className="h-auto flex-wrap">
          {STATUS_TAB_VALUES.map((value) => (
            <TabsTrigger key={value} value={value}>
              {value === "ALL" ? "Tất cả" : STOCK_OUT_STATUS_LABEL[value]}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      <Input aria-label="Tìm theo mã phiếu" placeholder="Tìm theo mã phiếu..." maxLength={100}
        value={keyword} onChange={(event) => { setKeyword(event.target.value); setPage(0); }}
        className="sm:max-w-sm" />
      <DisposalTable notes={notes} isLoading={loading} onView={disposal.open} />
      <DataPagination
        page={page + 1}
        totalPages={totalPages}
        onPageChange={(p) => setPage(p - 1)}
      />
      <DisposalDetailSheet disposal={disposal} productById={productById} />
      <CreateDisposalDialog form={form} selectableProducts={selectableProducts} productById={productById} />
      <DisposalActionDialog disposal={disposal} />
    </div>
  );
}
