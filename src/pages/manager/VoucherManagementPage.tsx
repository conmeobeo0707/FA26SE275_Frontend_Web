import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Search } from "lucide-react";

import { DataPagination } from "@/components/common/DataPagination";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { VoucherFormDialog } from "@/components/vouchers/VoucherFormDialog";
import { VoucherStatusDialog } from "@/components/vouchers/VoucherStatusDialog";
import { VoucherTable } from "@/components/vouchers/VoucherTable";
import { VoucherUsageDialog } from "@/components/vouchers/VoucherUsageDialog";
import { useDebouncedEffect } from "@/hooks/useDebouncedEffect";
import { LIST_PAGE_SIZE } from "@/lib/pagination";
import { VOUCHER_STATUS_LABEL, VOUCHER_STATUSES } from "@/lib/voucher";
import { managerVoucherService } from "@/services/managerVoucherService";
import type { ApiVoucher, VoucherDisplayStatus } from "@/types";
import { VoucherSummaryCards } from "./VoucherSummaryCards";

export default function VoucherManagementPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [keyword, setKeyword] = useState("");
  const [statusFilter, setStatusFilter] = useState<VoucherDisplayStatus | "ALL">("ALL");
  const [page, setPage] = useState(0);
  /** `key` changes on every open; `editing` is null when creating. */
  const [formDialog, setFormDialog] = useState<{ open: boolean; key: number; editing: ApiVoucher | null }>({
    open: false,
    key: 0,
    editing: null,
  });
  const [statusTarget, setStatusTarget] = useState<ApiVoucher | null>(null);
  const [usageTarget, setUsageTarget] = useState<ApiVoucher | null>(null);

  useDebouncedEffect(() => {
    setKeyword(search.trim());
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
  }, [lastPage, shouldClampPage]);

  /** Also reloads the summary cards, which share the key prefix. */
  const reloadVouchers = () => queryClient.invalidateQueries({ queryKey: ["manager-vouchers"] });

  function openForm(editing: ApiVoucher | null) {
    setFormDialog((current) => ({ open: true, key: current.key + 1, editing }));
  }
  function setFormOpen(open: boolean) {
    setFormDialog((current) => ({ ...current, open }));
  }

  async function handleSaved() {
    setFormOpen(false);
    setPage(0);
    await reloadVouchers();
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Quản lý voucher</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Tạo mã khuyến mãi, theo dõi lượt sử dụng và thời hạn áp dụng.
          </p>
        </div>
        <Button onClick={() => openForm(null)}>
          <Plus aria-hidden="true" />
          Tạo voucher
        </Button>
      </div>

      <VoucherSummaryCards />

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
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
        <Select
          value={statusFilter}
          onValueChange={(value) => {
            setStatusFilter(value as VoucherDisplayStatus | "ALL");
            setPage(0);
          }}
        >
          <SelectTrigger className="w-full sm:w-56" aria-label="Lọc trạng thái voucher">
            <SelectValue placeholder="Tất cả trạng thái" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Tất cả trạng thái</SelectItem>
            {VOUCHER_STATUSES.map((status) => (
              <SelectItem key={status} value={status}>
                {VOUCHER_STATUS_LABEL[status]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <VoucherTable
        vouchers={voucherQuery.data?.content ?? []}
        isLoading={voucherQuery.isPending || shouldClampPage}
        error={voucherQuery.error}
        onRetry={() => void voucherQuery.refetch()}
        onViewUsages={setUsageTarget}
        onEdit={openForm}
        onToggleStatus={setStatusTarget}
      />

      {!voucherQuery.isPending && !voucherQuery.error && !shouldClampPage && totalPages > 1 && (
        <DataPagination page={page + 1} totalPages={totalPages} onPageChange={(p) => setPage(p - 1)} />
      )}

      <VoucherFormDialog
        key={formDialog.key}
        open={formDialog.open}
        editing={formDialog.editing}
        onOpenChange={setFormOpen}
        onSaved={handleSaved}
      />
      <VoucherUsageDialog voucher={usageTarget} onClose={() => setUsageTarget(null)} />
      <VoucherStatusDialog voucher={statusTarget} onClose={() => setStatusTarget(null)} onChanged={reloadVouchers} />
    </div>
  );
}
