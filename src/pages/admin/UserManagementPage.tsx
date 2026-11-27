import { useEffect, useRef, useState } from "react"
import { AlertTriangle, BadgeCheck, Check, Copy, Search, UserX } from "lucide-react"
import { toast } from "sonner"
import { adminCustomerService } from "@/services/adminCustomerService"
import { AccountStatus, SkillLevel, type AdminCustomerResponse } from "@/types"
import { formatDate, formatDateTime } from "@/lib/format"
import { STATUS_TONE_CLASS } from "@/lib/statusStyles"
import { cn } from "@/lib/utils"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { DataPagination } from "@/components/common/DataPagination"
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

/** Initials for the avatar fallback, e.g. "Nguyễn Văn A" → "NA". */
function initialsOf(fullName: string): string {
  const parts = fullName.trim().split(/\s+/)
  if (parts.length === 0) return "?"
  const first = parts[0][0] ?? ""
  const last = parts.length > 1 ? parts[parts.length - 1][0] ?? "" : ""
  return (first + last).toUpperCase()
}

async function copyToClipboard(value: string, label: string) {
  try {
    await navigator.clipboard.writeText(value)
    toast.success(`Đã sao chép ${label}`)
  } catch {
    toast.error(`Không thể sao chép ${label}`)
  }
}

const PAGE_SIZE = 10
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

  const [deactivateTarget, setDeactivateTarget] = useState<AdminCustomerResponse | null>(null)
  const [detailTarget, setDetailTarget] = useState<AdminCustomerResponse | null>(null)

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  async function loadCustomers() {
    setIsLoading(true)
    setIsError(false)
    try {
      const result = await adminCustomerService.list({
        status: statusFilter === "all" ? undefined : statusFilter,
        search: search.trim() || undefined,
        page: page - 1,
        size: PAGE_SIZE,
      })
      setCustomers(result.content)
      setTotalPages(Math.max(1, result.totalPages))
    } catch {
      setIsError(true)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(loadCustomers, SEARCH_DEBOUNCE_MS)
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, statusFilter, page])

  function openEditDialog(customer: AdminCustomerResponse) {
    setEditingCustomer(customer)
    setForm({
      fullName: customer.fullName,
      phone: customer.phone ?? "",
      address: customer.address ?? "",
      dateOfBirth: customer.dateOfBirth ?? "",
      gender: customer.gender ?? "",
    })
    setActionError(null)
    setDialogOpen(true)
  }

  async function handleSaveCustomer() {
    if (!editingCustomer) return
    setIsSaving(true)
    setActionError(null)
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
      setActionError("Không thể lưu tài khoản. Vui lòng thử lại.")
    } finally {
      setIsSaving(false)
    }
  }

  async function handleConfirmToggleStatus() {
    if (!deactivateTarget) return
    setActionError(null)
    try {
      await adminCustomerService.setStatus(deactivateTarget.customerId, {
        status: deactivateTarget.status === AccountStatus.Active ? AccountStatus.Inactive : AccountStatus.Active,
      })
      setDeactivateTarget(null)
      await loadCustomers()
    } catch {
      setActionError("Không thể cập nhật trạng thái tài khoản. Vui lòng thử lại.")
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {actionError && <p className="text-sm text-destructive">{actionError}</p>}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Quản lý khách hàng</h1>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Tìm theo tên hoặc email..."
            className="pl-9"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
          />
        </div>
        <Select
          value={statusFilter}
          onValueChange={(value) => {
            setStatusFilter(value as StatusFilter)
            setPage(1)
          }}
        >
          <SelectTrigger className="w-full sm:w-48">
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
          {isLoading ? (
            <TableRowsSkeleton
              columns={["text", "text", "icon-text", "text", "text", "badge", "text", "actions"]}
            />
          ) : isError ? (
            <div className="flex flex-col items-center gap-2 py-16 text-center">
              <AlertTriangle className="size-8 text-destructive" />
              <p className="text-sm text-muted-foreground">Không thể tải dữ liệu tài khoản.</p>
            </div>
          ) : customers.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-16 text-center">
              <UserX className="size-8 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">Không tìm thấy tài khoản nào phù hợp</p>
            </div>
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
                {customers.map((customer) => (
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
                    <TableCell className="text-muted-foreground">{formatDateTime(customer.createdAt)}</TableCell>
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
                <Input
                  id="customer-dob"
                  type="date"
                  value={form.dateOfBirth}
                  onChange={(e) => setForm((f) => ({ ...f, dateOfBirth: e.target.value }))}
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

      <AlertDialog open={!!deactivateTarget} onOpenChange={(open) => !open && setDeactivateTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {deactivateTarget?.status === AccountStatus.Active ? "Vô hiệu hóa tài khoản" : "Kích hoạt tài khoản"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              Bạn có chắc muốn {deactivateTarget?.status === AccountStatus.Active ? "vô hiệu hóa" : "kích hoạt"} tài
              khoản {deactivateTarget?.fullName}?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmToggleStatus}>Xác nhận</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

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
                  <span>{formatDateTime(detailTarget.createdAt)}</span>
                </div>
                <div className="col-span-2 flex flex-col gap-1">
                  <span className="text-muted-foreground">Địa chỉ</span>
                  <span>{detailTarget.address || "—"}</span>
                </div>
                <div className="col-span-2 flex flex-col gap-1">
                  <span className="text-muted-foreground">Cập nhật lúc</span>
                  <span>{formatDateTime(detailTarget.updatedAt)}</span>
                </div>
              </div>

              <Separator />

              <div className="flex flex-col gap-2 text-sm">
                <CopyableId label="Customer ID" value={detailTarget.customerId} />
                <CopyableId label="User ID" value={detailTarget.userId} />
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  )
}

function CopyableId({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false)

  return (
    <div className="flex items-center justify-between rounded-md border bg-muted/40 px-3 py-2">
      <div className="flex flex-col overflow-hidden">
        <span className="text-xs text-muted-foreground">{label}</span>
        <span className="truncate font-mono text-xs" title={value}>
          {value}
        </span>
      </div>
      <Button
        variant="ghost"
        size="icon"
        className="size-7 shrink-0"
        onClick={async () => {
          await copyToClipboard(value, label)
          setCopied(true)
          setTimeout(() => setCopied(false), 1500)
        }}
      >
        {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
      </Button>
    </div>
  )
}
