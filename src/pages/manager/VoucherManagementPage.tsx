import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Search } from "lucide-react";

import { DataPagination } from "@/components/common/DataPagination";
import { PageHeader } from "@/components/common/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { VoucherDetailSheet } from "@/components/vouchers/VoucherDetailSheet";
import { VoucherFormDialog } from "@/components/vouchers/VoucherFormDialog";
import { VoucherStatusDialog } from "@/components/vouchers/VoucherStatusDialog";
import { VoucherTable } from "@/components/vouchers/VoucherTable";
import { useDebouncedEffect } from "@/hooks/useDebouncedEffect";
import { useUrlOptionalState, useUrlPage, useUrlState } from "@/hooks/useUrlState";
import { useVoucherStatusCounts, type VoucherCountKey } from "@/hooks/useVoucherStatusCounts";
import { formatNumber } from "@/lib/format";
import { LIST_PAGE_SIZE } from "@/lib/pagination";
import { VOUCHER_STATUS_LABEL } from "@/lib/voucher";
import { managerVoucherService } from "@/services/managerVoucherService";
import type { ApiVoucher } from "@/types";
import { VoucherSummaryCards } from "./VoucherSummaryCards";

const STATUS_TAB_VALUES = [
  "ALL",
  "RUNNING",
  "UPCOMING",
  "OUT_OF_STOCK",
  "EXPIRED",
  "DISABLED",
] as const satisfies readonly VoucherCountKey[];

export default function VoucherManagementPage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useUrlState<(typeof STATUS_TAB_VALUES)[number]>("status", "ALL", STATUS_TAB_VALUES);
  const [keyword, setKeyword] = useUrlState("q", "");
  const [page, setPage] = useUrlPage();
  const [search, setSearch] = useState(keyword);
  /** Voucher shown in the detail sheet; kept in the URL so the sheet survives reload and shared links. */
  const [selectedId, setSelectedId] = useUrlOptionalState("voucher");
  /** `key` changes on every open; `editing` is null when creating. */
  const [formDialog, setFormDialog] = useState<{ open: boolean; key: number; editing: ApiVoucher | null }>({
    open: false,
    key: 0,
    editing: null,
  });
  const [statusTarget, setStatusTarget] = useState<ApiVoucher | null>(null);
  const { counts } = useVoucherStatusCounts();

  useDebouncedEffect(() => {
    const next = search.trim();
    // Also runs on mount: don't reset the page from the URL when the keyword hasn't changed.
    if (next === keyword) return;
    setKeyword(next);
    setPage(0);
  }, [search], 250);

  const voucherQuery = useQuery({
    queryKey: ["manager-vouchers", page, keyword, statusFilter],
    queryFn: () =>
      managerVoucherService.list({
        page,
        size: LIST_PAGE_SIZE,
        keyword: keyword || undefined,
        status: statusFilter === "ALL" ? undefined : statusFilter,
      }),
  });

  const totalPages = voucherQuery.data?.totalPages ?? 0;
  const lastPage = Math.max(totalPages - 1, 0);
  const shouldClampPage =
    Boolean(voucherQuery.data) &&
    !voucherQuery.isFetching &&
    !voucherQuery.isError &&
    page > lastPage;

  useEffect(() => {
    if (shouldClampPage) setPage(lastPage);
  }, [lastPage, setPage, shouldClampPage]);

  /** Also reloads the summary cards, tab counts and open detail, which share the key prefix. */
  const reloadVouchers = () => queryClient.invalidateQueries({ queryKey: ["manager-vouchers"] });

  function openForm(editing: ApiVoucher | null) {
    setFormDialog((current) => ({ open: true, key: current.key + 1, editing }));
  }
  function setFormOpen(open: boolean) {
    setFormDialog((current) => ({ ...current, open }));
  }

  async function handleSaved() {
    const wasEditing = Boolean(formDialog.editing);
    setFormOpen(false);
    // A new voucher shows up first (BE sorts by newest); an edited one stays where it is.
    if (!wasEditing) setPage(0);
    await reloadVouchers();
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Quản lý voucher"
        description="Tạo mã khuyến mãi, theo dõi lượt sử dụng và thời hạn áp dụng."
        actions={
          <Button onClick={() => openForm(null)}>
            <Plus aria-hidden="true" />
            Tạo voucher
          </Button>
        }
      />

      <VoucherSummaryCards />

      <Tabs
        value={statusFilter}
        onValueChange={(value) => {
          setStatusFilter(value as typeof statusFilter);
          setPage(0);
        }}
      >
        <TabsList className="h-auto flex-wrap">
          {STATUS_TAB_VALUES.map((value) => (
            <TabsTrigger key={value} value={value}>
              {value === "ALL" ? "Tất cả" : VOUCHER_STATUS_LABEL[value]}
              {counts[value] !== undefined && (
                <span className="tabular-nums text-muted-foreground">{formatNumber(counts[value])}</span>
              )}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-md">
          <Search
            aria-hidden="true"
            className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            aria-label="Tìm voucher theo mã hoặc tên"
            className="pl-9"
            maxLength={150}
            placeholder="Tìm theo mã hoặc tên voucher..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <p className="text-xs text-muted-foreground">Sắp xếp: voucher mới tạo ở trên cùng</p>
      </div>

      <VoucherTable
        vouchers={voucherQuery.data?.content ?? []}
        isLoading={voucherQuery.isPending || shouldClampPage}
        error={voucherQuery.error}
        onRetry={() => void voucherQuery.refetch()}
        onView={(voucher) => setSelectedId(voucher.id)}
        onEdit={openForm}
        onToggleStatus={setStatusTarget}
      />

      {!voucherQuery.isPending && !voucherQuery.error && !shouldClampPage && totalPages > 1 && (
        <DataPagination page={page + 1} totalPages={totalPages} onPageChange={(p) => setPage(p - 1)} />
      )}

      <VoucherDetailSheet
        voucherId={selectedId}
        placeholder={voucherQuery.data?.content.find((voucher) => voucher.id === selectedId)}
        onClose={() => setSelectedId(null)}
        onEdit={openForm}
        onToggleStatus={setStatusTarget}
      />
      <VoucherFormDialog
        key={formDialog.key}
        open={formDialog.open}
        editing={formDialog.editing}
        onOpenChange={setFormOpen}
        onSaved={handleSaved}
      />
      <VoucherStatusDialog voucher={statusTarget} onClose={() => setStatusTarget(null)} onChanged={reloadVouchers} />
    </div>
  );
}
