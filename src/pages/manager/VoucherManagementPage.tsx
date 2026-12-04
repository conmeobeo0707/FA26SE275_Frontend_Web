import { useEffect, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, History, Package, Plus, Search, TicketPercent, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { StatCard } from "@/components/common/StatCard";
import { StatCardSkeleton } from "@/components/ui/skeleton-patterns";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getApiErrorMessage } from "@/lib/apiError";
import { formatDateTime, formatVND } from "@/lib/format";
import { STATUS_TONE_CLASS } from "@/lib/statusStyles";
import { managerVoucherService } from "@/services/managerVoucherService";
import type {
  ApiVoucher,
  CreateVoucherRequest,
  UpdateVoucherRequest,
  VoucherDisplayStatus,
  VoucherDiscountType,
} from "@/types";

const PAGE_SIZE = 20;
const USAGE_PAGE_SIZE = 20;
const DISPLAY_STATUSES: VoucherDisplayStatus[] = [
  "UPCOMING",
  "RUNNING",
  "EXPIRED",
  "OUT_OF_STOCK",
  "DISABLED",
];

const DISPLAY_STATUS_LABEL: Record<VoucherDisplayStatus, string> = {
  UPCOMING: "Sắp diễn ra",
  RUNNING: "Đang áp dụng",
  EXPIRED: "Đã hết hạn",
  OUT_OF_STOCK: "Hết lượt",
  DISABLED: "Đã tắt",
};

const DISPLAY_STATUS_TONE: Record<VoucherDisplayStatus, keyof typeof STATUS_TONE_CLASS> = {
  UPCOMING: "warning",
  RUNNING: "success",
  EXPIRED: "neutral",
  OUT_OF_STOCK: "danger",
  DISABLED: "neutral",
};

interface VoucherForm {
  code: string;
  name: string;
  description: string;
  discountType: VoucherDiscountType;
  discountValue: string;
  maxDiscountAmount: string;
  minOrderValue: string;
  totalQuantity: string;
  maxUsagePerCustomer: string;
  startDate: string;
  endDate: string;
}

const EMPTY_FORM: VoucherForm = {
  code: "",
  name: "",
  description: "",
  discountType: "PERCENT",
  discountValue: "",
  maxDiscountAmount: "",
  minOrderValue: "",
  totalQuantity: "",
  maxUsagePerCustomer: "1",
  startDate: "",
  endDate: "",
};

function toVoucherForm(voucher: ApiVoucher): VoucherForm {
  return {
    code: voucher.code,
    name: voucher.name,
    description: voucher.description ?? "",
    discountType: voucher.discountType,
    discountValue: String(voucher.discountValue),
    maxDiscountAmount: voucher.maxDiscountAmount == null ? "" : String(voucher.maxDiscountAmount),
    minOrderValue: voucher.minOrderValue == null ? "" : String(voucher.minOrderValue),
    totalQuantity: String(voucher.totalQuantity),
    maxUsagePerCustomer: String(voucher.maxUsagePerCustomer),
    startDate: voucher.startDate.slice(0, 16),
    endDate: voucher.endDate.slice(0, 16),
  };
}

function formatDiscount(voucher: ApiVoucher): string {
  return voucher.discountType === "PERCENT"
    ? `${voucher.discountValue.toLocaleString("vi-VN")}%`
    : formatVND(voucher.discountValue);
}

function optionalNumber(value: string): number | undefined {
  return value.trim() === "" ? undefined : Number(value);
}

export default function VoucherManagementPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [keyword, setKeyword] = useState("");
  const [statusFilter, setStatusFilter] = useState<VoucherDisplayStatus | "ALL">("ALL");
  const [page, setPage] = useState(0);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ApiVoucher | null>(null);
  const [form, setForm] = useState<VoucherForm>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [statusTarget, setStatusTarget] = useState<ApiVoucher | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [usageTarget, setUsageTarget] = useState<ApiVoucher | null>(null);
  const [usagePage, setUsagePage] = useState(0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setKeyword(search.trim());
      setPage(0);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  const voucherQuery = useQuery({
    queryKey: ["manager-vouchers", page, keyword, statusFilter],
    queryFn: () =>
      managerVoucherService.list({
        page,
        size: PAGE_SIZE,
        keyword: keyword || undefined,
        status: statusFilter === "ALL" ? undefined : statusFilter,
      }),
  });

  const runningVoucherQuery = useQuery({
    queryKey: ["manager-vouchers-running-count"],
    queryFn: () =>
      managerVoucherService.list({
        page: 0,
        size: 1,
        status: "RUNNING",
      }),
  });

  const usageQuery = useQuery({
    queryKey: ["manager-voucher-usages", usageTarget?.id, usagePage],
    queryFn: () => managerVoucherService.getUsages(usageTarget!.id, usagePage, USAGE_PAGE_SIZE),
    enabled: Boolean(usageTarget),
  });

  const vouchers = voucherQuery.data?.content ?? [];
  const usedOnPage = vouchers.reduce((total, voucher) => total + voucher.usedQuantity, 0);
  const remainingOnPage = vouchers.reduce((total, voucher) => total + voucher.remainingQuantity, 0);
  const voucherCountOnPage = vouchers.length;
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

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setDialogOpen(true);
  }

  function openEdit(voucher: ApiVoucher) {
    setEditing(voucher);
    setForm(toVoucherForm(voucher));
    setFormError(null);
    setDialogOpen(true);
  }

  function updateForm<K extends keyof VoucherForm>(key: K, value: VoucherForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function buildPayload(): CreateVoucherRequest {
    const discountValue = Number(form.discountValue);
    const totalQuantity = Number(form.totalQuantity);
    const maxUsagePerCustomer = Number(form.maxUsagePerCustomer);
    const maxDiscountAmount = optionalNumber(form.maxDiscountAmount);
    const minOrderValue = optionalNumber(form.minOrderValue);

    if (!form.name.trim()) throw new Error("Vui lòng nhập tên voucher.");
    if (!editing && form.code.trim() && !/^[A-Za-z0-9_-]{1,50}$/.test(form.code.trim())) {
      throw new Error("Mã voucher chỉ được gồm chữ không dấu, số, dấu gạch dưới hoặc gạch ngang (tối đa 50 ký tự).");
    }
    if (!Number.isFinite(discountValue) || discountValue <= 0) {
      throw new Error("Giá trị giảm phải lớn hơn 0.");
    }
    if (!Number.isInteger(totalQuantity) || totalQuantity < 1) {
      throw new Error("Tổng số lượt phải là số nguyên từ 1 trở lên.");
    }
    if (!Number.isInteger(maxUsagePerCustomer) || maxUsagePerCustomer < 1) {
      throw new Error("Số lượt tối đa mỗi khách phải là số nguyên từ 1 trở lên.");
    }
    if (maxDiscountAmount !== undefined && (!Number.isFinite(maxDiscountAmount) || maxDiscountAmount <= 0)) {
      throw new Error("Mức giảm tối đa phải lớn hơn 0.");
    }
    if (minOrderValue !== undefined && (!Number.isFinite(minOrderValue) || minOrderValue < 0)) {
      throw new Error("Giá trị đơn tối thiểu không được âm.");
    }
    if (!form.startDate || !form.endDate || form.startDate >= form.endDate) {
      throw new Error("Thời gian kết thúc phải sau thời gian bắt đầu.");
    }
    if (editing?.usedQuantity && totalQuantity < editing.totalQuantity) {
      throw new Error("Voucher đã được sử dụng nên chỉ có thể tăng tổng số lượt.");
    }

    return {
      ...(editing ? {} : { code: form.code.trim().toUpperCase() || undefined }),
      name: form.name.trim(),
      description: form.description.trim() || undefined,
      discountType: form.discountType,
      discountValue,
      maxDiscountAmount:
        form.discountType === "PERCENT" ? maxDiscountAmount : undefined,
      minOrderValue,
      totalQuantity,
      maxUsagePerCustomer,
      startDate: form.startDate,
      endDate: form.endDate,
    };
  }

  async function saveVoucher(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    let payload: CreateVoucherRequest;
    try {
      payload = buildPayload();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Vui lòng kiểm tra lại thông tin voucher.");
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      if (editing) {
        const updatePayload = { ...payload };
        delete updatePayload.code;
        const request: UpdateVoucherRequest = updatePayload;
        await managerVoucherService.update(editing.id, request);
      } else {
        await managerVoucherService.create(payload);
      }
      setDialogOpen(false);
      setPage(0);
      await queryClient.invalidateQueries({ queryKey: ["manager-vouchers"] });
    } catch (error) {
      setFormError(getApiErrorMessage(error, "Không thể lưu voucher. Vui lòng kiểm tra thông tin và thử lại."));
    } finally {
      setSaving(false);
    }
  }

  async function confirmStatusChange() {
    if (!statusTarget || updatingStatus) return;
    setUpdatingStatus(true);
    setStatusError(null);
    try {
      await managerVoucherService.updateStatus(
        statusTarget.id,
        statusTarget.status === "ACTIVE" ? "INACTIVE" : "ACTIVE",
      );
      setStatusTarget(null);
      await queryClient.invalidateQueries({ queryKey: ["manager-vouchers"] });
    } catch (error) {
      setStatusError(getApiErrorMessage(error, "Không thể cập nhật trạng thái voucher."));
    } finally {
      setUpdatingStatus(false);
    }
  }

  function openUsages(voucher: ApiVoucher) {
    setUsageTarget(voucher);
    setUsagePage(0);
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
        <Button onClick={openCreate}>
          <Plus aria-hidden="true" />
          Tạo voucher
        </Button>
      </div>

      <div className="flex flex-col gap-3">
        {runningVoucherQuery.error && (
          <div role="alert" className="flex flex-wrap items-center gap-3 text-sm text-destructive">
            <p>{getApiErrorMessage(runningVoucherQuery.error, "Không tải được số voucher đang chạy.")}</p>
            <Button variant="outline" size="sm" onClick={() => void runningVoucherQuery.refetch()}>
              Thử lại
            </Button>
          </div>
        )}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {voucherQuery.isPending || runningVoucherQuery.isPending ? (
            Array.from({ length: 4 }).map((_, index) => (
              <StatCardSkeleton key={index} />
            ))
          ) : (
            <>
              <StatCard
                label="Voucher theo bộ lọc"
                value={voucherQuery.data?.totalElements.toLocaleString("vi-VN") ?? "—"}
                icon={TicketPercent}
                description="Tổng số voucher khớp tìm kiếm và trạng thái."
              />
              <StatCard
                label="Đang chạy"
                value={runningVoucherQuery.error
                  ? "—"
                  : (runningVoucherQuery.data?.totalElements ?? 0).toLocaleString("vi-VN")}
                icon={CheckCircle2}
                description="Tổng số voucher đang trong thời gian áp dụng."
              />
              <StatCard
                label="Lượt đã sử dụng"
                value={voucherQuery.data ? usedOnPage.toLocaleString("vi-VN") : "—"}
                icon={Users}
                description={voucherQuery.data
                  ? `Cộng trên ${voucherCountOnPage} voucher ở trang hiện tại.`
                  : "Chưa có dữ liệu danh sách."}
              />
              <StatCard
                label="Lượt còn lại"
                value={voucherQuery.data ? remainingOnPage.toLocaleString("vi-VN") : "—"}
                icon={Package}
                description={voucherQuery.data
                  ? `Cộng trên ${voucherCountOnPage} voucher ở trang hiện tại.`
                  : "Chưa có dữ liệu danh sách."}
              />
            </>
          )}
        </div>
      </div>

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
            {DISPLAY_STATUSES.map((status) => (
              <SelectItem key={status} value={status}>
                {DISPLAY_STATUS_LABEL[status]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {statusError && !statusTarget && (
        <p role="alert" className="text-sm text-destructive">{statusError}</p>
      )}

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mã voucher</TableHead>
                  <TableHead>Tên</TableHead>
                  <TableHead>Ưu đãi</TableHead>
                  <TableHead>Lượt sử dụng</TableHead>
                  <TableHead>Thời gian áp dụng</TableHead>
                  <TableHead>Trạng thái</TableHead>
                  <TableHead className="text-right">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {voucherQuery.isPending || shouldClampPage ? (
                  <TableRow>
                    <TableCell colSpan={7} className="py-12 text-center text-muted-foreground">
                      Đang tải danh sách voucher…
                    </TableCell>
                  </TableRow>
                ) : voucherQuery.error ? (
                  <TableRow>
                    <TableCell colSpan={7} className="py-12 text-center">
                      <div className="flex flex-col items-center gap-3">
                        <p role="alert" className="text-sm text-destructive">
                          {getApiErrorMessage(voucherQuery.error, "Không tải được danh sách voucher.")}
                        </p>
                        <Button variant="outline" size="sm" onClick={() => void voucherQuery.refetch()}>
                          Thử lại
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : vouchers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="py-12 text-center">
                      <div className="flex flex-col items-center gap-2 text-muted-foreground">
                        <TicketPercent aria-hidden="true" className="size-8" />
                        <p>Chưa có voucher phù hợp.</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  vouchers.map((voucher) => (
                    <TableRow key={voucher.id}>
                      <TableCell className="whitespace-nowrap font-mono font-semibold">
                        {voucher.code}
                      </TableCell>
                      <TableCell className="min-w-40">
                        <p className="font-medium">{voucher.name}</p>
                        {voucher.description && (
                          <p className="line-clamp-2 text-xs text-muted-foreground">
                            {voucher.description}
                          </p>
                        )}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <p className="font-medium">{formatDiscount(voucher)}</p>
                        {voucher.maxDiscountAmount != null && (
                          <p className="text-xs text-muted-foreground">
                            Tối đa {formatVND(voucher.maxDiscountAmount)}
                          </p>
                        )}
                      </TableCell>
                      <TableCell className="whitespace-nowrap tabular-nums">
                        {voucher.usedQuantity.toLocaleString("vi-VN")} /{" "}
                        {voucher.totalQuantity.toLocaleString("vi-VN")}
                        <p className="text-xs text-muted-foreground">
                          Còn {voucher.remainingQuantity.toLocaleString("vi-VN")}
                        </p>
                      </TableCell>
                      <TableCell className="min-w-44 whitespace-nowrap text-sm">
                        <p>{formatDateTime(voucher.startDate)}</p>
                        <p className="text-muted-foreground">{formatDateTime(voucher.endDate)}</p>
                      </TableCell>
                      <TableCell>
                        <Badge className={STATUS_TONE_CLASS[DISPLAY_STATUS_TONE[voucher.displayStatus]]}>
                          {DISPLAY_STATUS_LABEL[voucher.displayStatus]}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-label={`Xem lịch sử sử dụng ${voucher.code}`}
                            onClick={() => openUsages(voucher)}
                          >
                            <History aria-hidden="true" className="size-4 sm:mr-1" />
                            <span className="sr-only sm:not-sr-only">Lịch sử</span>
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => openEdit(voucher)}>
                            Sửa
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={voucher.displayStatus === "EXPIRED"}
                            title={voucher.displayStatus === "EXPIRED" ? "Voucher đã hết hạn" : undefined}
                            onClick={() => {
                              setStatusError(null);
                              setStatusTarget(voucher);
                            }}
                          >
                            {voucher.status === "ACTIVE" ? "Tắt" : "Bật"}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {!voucherQuery.isPending && !voucherQuery.error && !shouldClampPage && totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-end gap-3">
          <span className="text-sm text-muted-foreground">Trang {page + 1} / {totalPages}</span>
          <Button
            variant="outline"
            size="sm"
            disabled={page === 0 || voucherQuery.isFetching}
            onClick={() => setPage((current) => current - 1)}
          >
            Trước
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={page + 1 >= totalPages || voucherQuery.isFetching}
            onClick={() => setPage((current) => current + 1)}
          >
            Sau
          </Button>
        </div>
      )}

      <Dialog
        open={dialogOpen}
        onOpenChange={(open) => {
          if (!saving) setDialogOpen(open);
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{editing ? "Cập nhật voucher" : "Tạo voucher mới"}</DialogTitle>
            <DialogDescription>
              {editing
                ? "Cập nhật thông tin và thời gian áp dụng voucher."
                : "Mã voucher có thể để trống để hệ thống tự tạo."}
            </DialogDescription>
          </DialogHeader>
          {editing?.usedQuantity ? (
            <p className="rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground">
              Voucher đã có người sử dụng: chỉ sửa tên, mô tả, thời gian áp dụng và tăng tổng số lượt.
            </p>
          ) : null}
          <form id="voucher-form" className="grid items-start gap-4 sm:grid-cols-2" onSubmit={(event) => void saveVoucher(event)}>
            {!editing && (
              <div className="grid gap-2">
                <Label htmlFor="voucher-code">Mã voucher (không bắt buộc)</Label>
                <Input
                  id="voucher-code"
                  autoComplete="off"
                  maxLength={50}
                  placeholder="VD: BAKERY20"
                  value={form.code}
                  onChange={(event) => updateForm("code", event.target.value)}
                />
                <p className="text-xs text-muted-foreground">Chỉ dùng chữ, số, dấu gạch dưới hoặc gạch ngang.</p>
              </div>
            )}
            {editing && (
              <div className="grid gap-2">
                <Label htmlFor="voucher-code-readonly">Mã voucher</Label>
                <Input id="voucher-code-readonly" value={form.code} readOnly />
              </div>
            )}
            <div className="grid gap-2">
              <Label htmlFor="voucher-name">Tên voucher <span aria-hidden="true">*</span></Label>
              <Input
                id="voucher-name"
                required
                maxLength={150}
                value={form.name}
                onChange={(event) => updateForm("name", event.target.value)}
              />
            </div>
            <div className="grid gap-2 sm:col-span-2">
              <Label htmlFor="voucher-description">Mô tả</Label>
              <Textarea
                id="voucher-description"
                maxLength={500}
                value={form.description}
                onChange={(event) => updateForm("description", event.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="voucher-discount-type">Loại ưu đãi <span aria-hidden="true">*</span></Label>
              <Select
                value={form.discountType}
                disabled={Boolean(editing?.usedQuantity)}
                onValueChange={(value) => updateForm("discountType", value as VoucherDiscountType)}
              >
                <SelectTrigger id="voucher-discount-type" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PERCENT">Phần trăm</SelectItem>
                  <SelectItem value="FIXED_AMOUNT">Số tiền cố định</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="voucher-discount-value">
                {form.discountType === "PERCENT" ? "Phần trăm giảm (%)" : "Số tiền giảm (₫)"}{" "}
                <span aria-hidden="true">*</span>
              </Label>
              <Input
                id="voucher-discount-value"
                required
                type="number"
                min="0.01"
                step="any"
                disabled={Boolean(editing?.usedQuantity)}
                value={form.discountValue}
                onChange={(event) => updateForm("discountValue", event.target.value)}
              />
            </div>
            {form.discountType === "PERCENT" && (
              <div className="grid gap-2">
                <Label htmlFor="voucher-max-discount">Mức giảm tối đa (₫)</Label>
                <Input
                  id="voucher-max-discount"
                  type="number"
                  min="0.01"
                  step="any"
                  disabled={Boolean(editing?.usedQuantity)}
                  value={form.maxDiscountAmount}
                  onChange={(event) => updateForm("maxDiscountAmount", event.target.value)}
                />
              </div>
            )}
            <div className="grid gap-2">
              <Label htmlFor="voucher-min-order">Giá trị đơn tối thiểu (₫)</Label>
              <Input
                id="voucher-min-order"
                type="number"
                min="0"
                step="any"
                disabled={Boolean(editing?.usedQuantity)}
                value={form.minOrderValue}
                onChange={(event) => updateForm("minOrderValue", event.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="voucher-total-quantity">Tổng số lượt <span aria-hidden="true">*</span></Label>
              <Input
                id="voucher-total-quantity"
                required
                type="number"
                min={editing?.usedQuantity ? editing.totalQuantity : 1}
                step="1"
                value={form.totalQuantity}
                onChange={(event) => updateForm("totalQuantity", event.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="voucher-max-per-customer">
                Lượt tối đa mỗi khách <span aria-hidden="true">*</span>
              </Label>
              <Input
                id="voucher-max-per-customer"
                required
                type="number"
                min="1"
                step="1"
                disabled={Boolean(editing?.usedQuantity)}
                value={form.maxUsagePerCustomer}
                onChange={(event) => updateForm("maxUsagePerCustomer", event.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="voucher-start-date">Bắt đầu <span aria-hidden="true">*</span></Label>
              <Input
                id="voucher-start-date"
                required
                type="datetime-local"
                step="60"
                value={form.startDate}
                onChange={(event) => updateForm("startDate", event.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="voucher-end-date">Kết thúc <span aria-hidden="true">*</span></Label>
              <Input
                id="voucher-end-date"
                required
                type="datetime-local"
                step="60"
                value={form.endDate}
                onChange={(event) => updateForm("endDate", event.target.value)}
              />
            </div>
          </form>
          {formError && <p role="alert" className="text-sm text-destructive">{formError}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" disabled={saving} onClick={() => setDialogOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" form="voucher-form" disabled={saving}>
              {saving ? "Đang lưu…" : editing ? "Lưu thay đổi" : "Tạo voucher"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(usageTarget)} onOpenChange={(open) => !open && setUsageTarget(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle>Lịch sử sử dụng voucher</DialogTitle>
            <DialogDescription>
              {usageTarget ? `${usageTarget.code} · ${usageTarget.name}` : ""}
            </DialogDescription>
          </DialogHeader>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Khách hàng</TableHead>
                  <TableHead>Đơn hàng</TableHead>
                  <TableHead>Số tiền giảm</TableHead>
                  <TableHead>Trạng thái</TableHead>
                  <TableHead>Đã sử dụng</TableHead>
                  <TableHead>Hoàn lượt</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {usageQuery.isPending ? (
                  <TableRow><TableCell colSpan={6} className="py-10 text-center text-muted-foreground">Đang tải lịch sử…</TableCell></TableRow>
                ) : usageQuery.error ? (
                  <TableRow>
                    <TableCell colSpan={6} className="py-10 text-center">
                      <div className="flex flex-col items-center gap-3">
                        <p role="alert" className="text-sm text-destructive">
                          {getApiErrorMessage(usageQuery.error, "Không tải được lịch sử sử dụng.")}
                        </p>
                        <Button variant="outline" size="sm" onClick={() => void usageQuery.refetch()}>Thử lại</Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : usageQuery.data?.content.length ? (
                  usageQuery.data.content.map((usage) => (
                    <TableRow key={usage.id}>
                      <TableCell>{usage.customerName}</TableCell>
                      <TableCell className="font-mono text-xs">{usage.orderCode}</TableCell>
                      <TableCell className="whitespace-nowrap font-medium">{formatVND(usage.discountAmount)}</TableCell>
                      <TableCell>
                        <Badge className={STATUS_TONE_CLASS[usage.status === "USED" ? "success" : "neutral"]}>
                          {usage.status === "USED" ? "Đã dùng" : "Đã hoàn"}
                        </Badge>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">{formatDateTime(usage.usedAt)}</TableCell>
                      <TableCell className="whitespace-nowrap">
                        {usage.refundedAt ? formatDateTime(usage.refundedAt) : "—"}
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow><TableCell colSpan={6} className="py-10 text-center text-muted-foreground">Voucher chưa có lượt sử dụng.</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </div>
          {!usageQuery.isPending && !usageQuery.error && (usageQuery.data?.totalPages ?? 0) > 1 && (
            <div className="flex items-center justify-end gap-3">
              <span className="text-sm text-muted-foreground">
                Trang {usagePage + 1} / {usageQuery.data?.totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={usagePage === 0 || usageQuery.isFetching}
                onClick={() => setUsagePage((current) => current - 1)}
              >
                Trước
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={usagePage + 1 >= (usageQuery.data?.totalPages ?? 0) || usageQuery.isFetching}
                onClick={() => setUsagePage((current) => current + 1)}
              >
                Sau
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={Boolean(statusTarget)}
        onOpenChange={(open) => {
          if (!open && !updatingStatus) {
            setStatusTarget(null);
            setStatusError(null);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {statusTarget?.status === "ACTIVE" ? "Tắt voucher?" : "Bật voucher?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {statusTarget?.status === "ACTIVE"
                ? `Voucher ${statusTarget?.code} sẽ không thể áp dụng cho đơn hàng mới.`
                : `Voucher ${statusTarget?.code} sẽ được bật lại; thời gian áp dụng và số lượt còn lại vẫn được giữ nguyên.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {statusError && <p role="alert" className="text-sm text-destructive">{statusError}</p>}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={updatingStatus}>Hủy</AlertDialogCancel>
            <Button disabled={updatingStatus} onClick={() => void confirmStatusChange()}>
              {updatingStatus ? "Đang cập nhật…" : statusTarget?.status === "ACTIVE" ? "Tắt voucher" : "Bật voucher"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
