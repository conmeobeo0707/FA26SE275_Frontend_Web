import { useState } from "react"
import { BadgeCheck, UserX } from "lucide-react"
import { adminCustomerService } from "@/services/adminCustomerService"
import { CustomerLoyaltyPanel } from "@/components/customers/CustomerLoyaltyPanel"
import { AccountStatus, SkillLevel, type AdminCustomerResponse } from "@/types"
import { useDebouncedEffect } from "@/hooks/useDebouncedEffect"
import { formatDate, initialsOf, formatDateTimeUtc } from "@/lib/format"
import { STATUS_TONE_CLASS } from "@/lib/statusStyles"
import { cn } from "@/lib/utils"

import { ConfirmationDialog } from "@/components/common/ConfirmationDialog"
import { EmptyState } from "@/components/common/EmptyState"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { DataPagination } from "@/components/common/DataPagination"
import { CopyableId } from "@/components/common/CopyableId"
import { PageHeader } from "@/components/common/PageHeader"
import { ErrorState } from "@/components/common/ErrorState"
import { SearchInput } from "@/components/common/SearchInput"
import { DatePicker } from "@/components/common/DatePicker"
import { Card, CardContent } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { TableRowsSkeleton } from "@/components/ui/skeleton-patterns"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { LIST_PAGE_SIZE } from "@/lib/pagination"

// ─── NOTES ───
// Backend only manages CUSTOMER accounts here — STAFF/MANAGER/BAKER_STAFF accounts
// (which have their own create endpoint) live in StaffManagementPage.tsx instead.

const STATUS_LABELS: Record<AccountStatus, string> = {
  [AccountStatus.Active]: "Hoạt động",
  [AccountStatus.Blocked]: "Bị khóa",
  [AccountStatus.Inactive]: "Vô hiệu",
}

const STATUS_BADGE_CLASS: Record<AccountStatus, string> = {
  [AccountStatus.Active]: STATUS_TONE_CLASS.success,
  [AccountStatus.Blocked]: STATUS_TONE_CLASS.danger,
  [AccountStatus.Inactive]: STATUS_TONE_CLASS.warning,
}

const SKILL_LABELS: Record<SkillLevel, string> = {
  [SkillLevel.Beginner]: "Mới bắt đầu",
  [SkillLevel.Intermediate]: "Trung cấp",
  [SkillLevel.Advanced]: "Nâng cao",
}

const SKILL_BADGE_CLASS: Record<SkillLevel, string> = {
  [SkillLevel.Beginner]: STATUS_TONE_CLASS.info,
  [SkillLevel.Intermediate]: STATUS_TONE_CLASS.progress,
  [SkillLevel.Advanced]: STATUS_TONE_CLASS.success,
}

const SEARCH_DEBOUNCE_MS = 300

type StatusFilter = AccountStatus | "all"

interface CustomerFormState {
  fullName: string
  phone: string
  address: string
  dateOfBirth: string
  gender: string
}

const EMPTY_FORM: CustomerFormState = {
  fullName: "",
  phone: "",
  address: "",
  dateOfBirth: "",
  gender: "",
}

export default function UserManagementPage() {
  const [customers, setCustomers] = useState<AdminCustomerResponse[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isError, setIsError] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all")
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingCustomer, setEditingCustomer] = useState<AdminCustomerResponse | null>(null)
  const [form, setForm] = useState<CustomerFormState>(EMPTY_FORM)
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  const [deactivateTarget, setDeactivateTarget] = useState<AdminCustomerResponse | null>(null)
  const [isTogglingStatus, setIsTogglingStatus] = useState(false)
  const [detailTarget, setDetailTarget] = useState<AdminCustomerResponse | null>(null)

  async function loadCustomers() {
    setIsLoading(true)
    setIsError(false)
    try {
      const result = await adminCustomerService.list({
        status: statusFilter === "all" ? undefined : statusFilter,
        search: search.trim() || undefined,
        page: page - 1,
        size: LIST_PAGE_SIZE,
      })
      setCustomers(result.content)
      setTotalPages(Math.max(1, result.totalPages))
    } catch {
      setIsError(true)
    } finally {
      setIsLoading(false)
    }
  }

  useDebouncedEffect(() => void loadCustomers(), [search, statusFilter, page], SEARCH_DEBOUNCE_MS)

  function openEditDialog(customer: AdminCustomerResponse) {
    setEditingCustomer(customer)
    setForm({
      fullName: customer.fullName,
      phone: customer.phone ?? "",
      address: customer.address ?? "",
      dateOfBirth: customer.dateOfBirth ?? "",
      gender: customer.gender ?? "",
    })
    setSaveError(null)
    setDialogOpen(true)
  }

  async function handleSaveCustomer() {
    if (!editingCustomer || isSaving) return
    setIsSaving(true)
    setSaveError(null)
    try {
      await adminCustomerService.update(editingCustomer.customerId, {
        fullName: form.fullName,
        phone: form.phone || undefined,
        address: form.address || undefined,
        dateOfBirth: form.dateOfBirth || undefined,
        gender: form.gender || undefined,
      })
      setDialogOpen(false)
      await loadCustomers()
    } catch {
      setSaveError("Không thể lưu tài khoản. Vui lòng thử lại.")
    } finally {
      setIsSaving(false)
    }
  }

  async function handleConfirmToggleStatus() {
    if (!deactivateTarget || isTogglingStatus) return
    setActionError(null)
    setIsTogglingStatus(true)
    try {
      await adminCustomerService.setStatus(deactivateTarget.customerId, {
        status: deactivateTarget.status === AccountStatus.Active ? AccountStatus.Inactive : AccountStatus.Active,
      })
      setDeactivateTarget(null)
      await loadCustomers()
    } catch {
      setActionError("Không thể cập nhật trạng thái tài khoản. Vui lòng thử lại.")
    } finally {
      setIsTogglingStatus(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Quản lý khách hàng" />

      <div className="flex flex-col gap-3 sm:flex-row">
        <SearchInput
          className="flex-1"
          aria-label="Tìm khách hàng"
          placeholder="Tìm theo tên hoặc email..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value)
            setPage(1)
          }}
        />
        <Select
          value={statusFilter}
          onValueChange={(value) => {
            setStatusFilter(value as StatusFilter)
            setPage(1)
          }}
        >
          <SelectTrigger aria-label="Lọc theo trạng thái" className="w-full sm:w-48">
            <SelectValue placeholder="Tất cả trạng thái" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả trạng thái</SelectItem>
            <SelectItem value={AccountStatus.Active}>Đang hoạt động</SelectItem>
            <SelectItem value={AccountStatus.Blocked}>Bị khóa</SelectItem>
            <SelectItem value={AccountStatus.Inactive}>Vô hiệu hóa</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardContent className="p-0">
          {!isLoading && isError ? (
            <ErrorState message="Không thể tải dữ liệu tài khoản." onRetry={() => void loadCustomers()} />
          ) : !isLoading && customers.length === 0 ? (
            search.trim() || statusFilter !== "all" ? (
              <EmptyState
                icon={UserX}
                title="Không có tài khoản khớp bộ lọc"
                description="Thử xóa từ khóa hoặc đổi bộ lọc trạng thái."
              />
            ) : (
              <EmptyState icon={UserX} title="Chưa có tài khoản khách hàng nào" />
            )
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Họ tên</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Email xác thực</TableHead>
                  <TableHead>SĐT</TableHead>
                  <TableHead>Trình độ</TableHead>
                  <TableHead>Trạng thái</TableHead>
                  <TableHead>Ngày tạo</TableHead>
                  <TableHead className="text-right">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={8} className="p-0">
                      <TableRowsSkeleton columns={["text", "text", "icon-text", "text", "text", "badge", "text", "actions"]} />
                    </TableCell>
                  </TableRow>
                ) : customers.map((customer) => (
                  <TableRow key={customer.customerId}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-1.5">
                        <Avatar size="sm">
                          <AvatarImage src={customer.avatarUrl} alt={customer.fullName} />
                          <AvatarFallback>{initialsOf(customer.fullName)}</AvatarFallback>
                        </Avatar>
                        <span>{customer.fullName}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{customer.email}</TableCell>
                    <TableCell className="text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        {customer.emailVerified && <BadgeCheck className="size-3.5" />}
                        {customer.emailVerified ? "Đã xác thực" : "Chưa xác thực"}
                      </span>
                    </TableCell>
                    <TableCell>{customer.phone || "—"}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {customer.skillLevel ? SKILL_LABELS[customer.skillLevel] : "—"}
                    </TableCell>
                    <TableCell>
                      <Badge className={STATUS_BADGE_CLASS[customer.status]}>
                        {STATUS_LABELS[customer.status]}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{formatDateTimeUtc(customer.createdAt)}</TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm">
                            Thao tác
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => setDetailTarget(customer)}>
                            Xem chi tiết
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => openEditDialog(customer)}>Sửa</DropdownMenuItem>
                          <DropdownMenuItem
                            variant={customer.status === AccountStatus.Active ? "destructive" : "default"}
                            onClick={() => setDeactivateTarget(customer)}
                          >
                            {customer.status === AccountStatus.Active ? "Vô hiệu hóa" : "Kích hoạt"}
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {!isLoading && !isError && customers.length > 0 && (
        <DataPagination page={page} totalPages={totalPages} onPageChange={setPage} />
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Sửa tài khoản khách hàng</DialogTitle>
            <DialogDescription>Cập nhật thông tin hồ sơ khách hàng.</DialogDescription>
          </DialogHeader>
          {saveError && <ErrorState inline message={saveError} />}
          {editingCustomer && (
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-3">
                <Avatar size="lg">
                  <AvatarImage src={editingCustomer.avatarUrl} alt={editingCustomer.fullName} />
                  <AvatarFallback>{initialsOf(editingCustomer.fullName)}</AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-medium">{editingCustomer.email}</p>
                  <p className="text-sm text-muted-foreground">
                    {editingCustomer.skillLevel ? SKILL_LABELS[editingCustomer.skillLevel] : "Chưa chọn trình độ"} ·{" "}
                    Email {editingCustomer.emailVerified ? "đã xác thực" : "chưa xác thực"}
                  </p>
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="customer-fullname">Họ tên*</Label>
                <Input
                  id="customer-fullname"
                  value={form.fullName}
                  onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="customer-phone">SĐT</Label>
                <Input
                  id="customer-phone"
                  value={form.phone}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="customer-address">Địa chỉ</Label>
                <Input
                  id="customer-address"
                  value={form.address}
                  onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="customer-dob">Ngày sinh</Label>
                <DatePicker
                  id="customer-dob"
                  value={form.dateOfBirth}
                  onChange={(dateOfBirth) => setForm((f) => ({ ...f, dateOfBirth }))}
                  maxDate={new Date()}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="customer-gender">Giới tính</Label>
                <Input
                  id="customer-gender"
                  value={form.gender}
                  onChange={(e) => setForm((f) => ({ ...f, gender: e.target.value }))}
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Hủy
            </Button>
            <Button onClick={handleSaveCustomer} disabled={isSaving}>
              {isSaving ? "Đang lưu…" : "Lưu"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmationDialog
        open={!!deactivateTarget}
        onOpenChange={(open) => {
          if (!open) {
            setDeactivateTarget(null)
            setActionError(null)
          }
        }}
        title={deactivateTarget?.status === AccountStatus.Active ? "Vô hiệu hóa tài khoản" : "Kích hoạt tài khoản"}
        description={`Bạn có chắc muốn ${deactivateTarget?.status === AccountStatus.Active ? "vô hiệu hóa" : "kích hoạt"} tài khoản ${deactivateTarget?.fullName ?? ""}?`}
        confirmLabel="Xác nhận"
        cancelLabel="Hủy"
        isLoading={isTogglingStatus}
        error={actionError}
        onConfirm={() => void handleConfirmToggleStatus()}
      />

      <Sheet open={!!detailTarget} onOpenChange={(open) => !open && setDetailTarget(null)}>
        <SheetContent className="w-full gap-0 overflow-y-auto sm:max-w-md">
          <SheetHeader>
            <SheetTitle>Chi tiết khách hàng</SheetTitle>
            <SheetDescription>Thông tin đầy đủ của tài khoản khách hàng.</SheetDescription>
          </SheetHeader>
          {detailTarget && (
            <div className="flex flex-col gap-6 px-4 pb-4">
              <div className="flex items-center gap-4">
                <Avatar className="size-16">
                  <AvatarImage src={detailTarget.avatarUrl} alt={detailTarget.fullName} />
                  <AvatarFallback className="text-lg">{initialsOf(detailTarget.fullName)}</AvatarFallback>
                </Avatar>
                <div className="flex flex-col gap-1">
                  <p className="font-semibold">{detailTarget.fullName}</p>
                  <p className="text-sm text-muted-foreground">{detailTarget.email}</p>
                  <Badge
                    className={
                      detailTarget.emailVerified ? STATUS_TONE_CLASS.success : STATUS_TONE_CLASS.neutral
                    }
                  >
                    {detailTarget.emailVerified ? "Email đã xác thực" : "Email chưa xác thực"}
                  </Badge>
                </div>
              </div>

              <Separator />

              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="flex flex-col gap-1">
                  <span className="text-muted-foreground">Trạng thái</span>
                  <Badge className={cn("w-fit", STATUS_BADGE_CLASS[detailTarget.status])}>
                    {STATUS_LABELS[detailTarget.status]}
                  </Badge>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-muted-foreground">Trình độ</span>
                  {detailTarget.skillLevel ? (
                    <Badge className={cn("w-fit", SKILL_BADGE_CLASS[detailTarget.skillLevel])}>
                      {SKILL_LABELS[detailTarget.skillLevel]}
                    </Badge>
                  ) : (
                    <span>Chưa chọn</span>
                  )}
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-muted-foreground">SĐT</span>
                  <span>{detailTarget.phone || "—"}</span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-muted-foreground">Giới tính</span>
                  <span>{detailTarget.gender || "—"}</span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-muted-foreground">Ngày sinh</span>
                  <span>{detailTarget.dateOfBirth ? formatDate(detailTarget.dateOfBirth) : "—"}</span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-muted-foreground">Ngày tạo</span>
                  <span>{formatDateTimeUtc(detailTarget.createdAt)}</span>
                </div>
                <div className="col-span-2 flex flex-col gap-1">
                  <span className="text-muted-foreground">Địa chỉ</span>
                  <span>{detailTarget.address || "—"}</span>
                </div>
                <div className="col-span-2 flex flex-col gap-1">
                  <span className="text-muted-foreground">Cập nhật lúc</span>
                  <span>{formatDateTimeUtc(detailTarget.updatedAt)}</span>
                </div>
              </div>

              <Separator />

              <div className="flex flex-col gap-2 text-sm">
                <CopyableId label="Customer ID" value={detailTarget.customerId} />
                <CopyableId label="User ID" value={detailTarget.userId} />
              </div>

              <Separator />

              <CustomerLoyaltyPanel key={detailTarget.customerId} customerId={detailTarget.customerId} />
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  )
}
