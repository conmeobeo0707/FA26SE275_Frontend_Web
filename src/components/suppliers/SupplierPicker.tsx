import { useEffect, useId, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Check, ChevronsUpDown } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { getApiErrorMessage } from "@/lib/apiError";
import { supplierApiService } from "@/services/supplierApiService";
import type { ApiSupplier } from "@/types";
import { LIST_PAGE_SIZE } from "@/lib/pagination";

interface SupplierPickerProps {
  id: string;
  value: string;
  selectedName?: string;
  disabled?: boolean;
  onSelect: (supplier: ApiSupplier) => void;
}

export function SupplierPicker({ id, value, selectedName, disabled, onSelect }: SupplierPickerProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [keyword, setKeyword] = useState("");
  const [page, setPage] = useState(0);
  const panelTitle = useId();
  const isDebouncing = search.trim() !== keyword;

  useEffect(() => {
    if (!open || !isDebouncing) return;
    const timer = window.setTimeout(() => {
      setKeyword(search.trim());
      setPage(0);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [open, search, isDebouncing]);

  const suppliers = useQuery({
    queryKey: ["supplier-picker", keyword, page],
    queryFn: () => supplierApiService.list({
      keyword: keyword || undefined,
      page,
      size: LIST_PAGE_SIZE,
      sort: "supplierName,asc",
    }),
    enabled: open,
  });
  const totalPages = suppliers.data?.totalPages ?? 0;
  const isLoading = isDebouncing || suppliers.isPending;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button id={id} type="button" variant="outline" disabled={disabled} className="w-full justify-between font-normal">
          <span className="min-w-0 truncate">
            {selectedName ?? (value ? "Nhà cung cấp đã chọn" : "Chọn nhà cung cấp")}
          </span>
          <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-(--radix-popover-trigger-width) space-y-2 p-2" aria-labelledby={panelTitle}>
        <h3 id={panelTitle} className="sr-only">Chọn nhà cung cấp</h3>
        <Input
          aria-label="Tìm theo tên nhà cung cấp"
          placeholder="Tìm theo tên nhà cung cấp…"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        {isLoading ? (
          <p role="status" className="px-2 py-3 text-sm text-muted-foreground">Đang tìm nhà cung cấp…</p>
        ) : suppliers.isError ? (
          <div className="space-y-2 px-2 py-3">
            <p role="alert" className="text-sm text-destructive">
              {getApiErrorMessage(suppliers.error, "Không thể tải nhà cung cấp. Vui lòng thử lại.")}
            </p>
            <Button type="button" variant="outline" size="sm" onClick={() => void suppliers.refetch()}>Thử lại</Button>
          </div>
        ) : suppliers.data?.content.length === 0 ? (
          <p className="px-2 py-3 text-sm text-muted-foreground">Không tìm thấy nhà cung cấp.</p>
        ) : (
          <ul className="max-h-56 space-y-1 overflow-y-auto" aria-label="Kết quả tìm kiếm">
            {suppliers.data?.content.map((supplier) => (
              <li key={supplier.supplierId}>
                <Button
                  type="button"
                  variant="ghost"
                  className="h-auto w-full justify-between whitespace-normal text-left font-normal"
                  aria-pressed={supplier.supplierId === value}
                  onClick={() => {
                    onSelect(supplier);
                    setOpen(false);
                  }}
                >
                  <span className="min-w-0 break-words">
                    {supplier.supplierName}
                    {supplier.phoneNumber && <span className="block text-xs text-muted-foreground">{supplier.phoneNumber}</span>}
                  </span>
                  {supplier.supplierId === value && <Check className="size-4 shrink-0" aria-hidden="true" />}
                </Button>
              </li>
            ))}
          </ul>
        )}
        {!isLoading && !suppliers.isError && (totalPages > 1 || page > 0) && (
          <div className="flex items-center justify-between gap-2 border-t pt-2">
            <Button type="button" variant="outline" size="sm" disabled={page === 0} onClick={() => setPage(page - 1)}>
              Trước
            </Button>
            <span className="text-xs text-muted-foreground" aria-live="polite">
              Trang {page + 1} / {Math.max(totalPages, 1)}
            </span>
            <Button type="button" variant="outline" size="sm" disabled={page + 1 >= totalPages} onClick={() => setPage(page + 1)}>
              Sau
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
