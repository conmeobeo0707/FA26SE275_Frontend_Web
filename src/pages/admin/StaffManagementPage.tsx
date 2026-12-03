import { useEffect, useRef, useState } from "react"
import { Check, Copy, Search, Users } from "lucide-react"
import { toast } from "sonner"
import { adminAccountService } from "@/services/adminAccountService"
import { AccountStatus, StaffRole, type StaffAccount } from "@/types"
import { getApiErrorCode } from "@/lib/apiError"
import { formatDate, formatDateTimeUtc } from "@/lib/format"
import { STATUS_TONE_CLASS } from "@/lib/statusStyles"
import { cn } from "@/lib/utils"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { DataPagination } from "@/components/common/DataPagination"
import { PageHeader } from "@/components/common/PageHeader"
import { Card, CardContent } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { ConfirmationDialog } from "@/components/common/ConfirmationDialog"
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

// ─── INTERFACES ───
// Backend only manages STAFF/MANAGER/BAKER_STAFF accounts here (not ADMIN or
// CUSTOMER) — see UserManagementPage.tsx for the customer-account equivalent.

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

const ROLE_LABELS: Record<StaffRole, string> = {
  [StaffRole.Staff]: "Nhân viên",
  [StaffRole.Manager]: "Quản lý",
  [StaffRole.BakerStaff]: "Nhân viên làm bánh",
}

const ROLE_BADGE_CLASS: Record<StaffRole, string> = {
  [StaffRole.Staff]: STATUS_TONE_CLASS.info,
  [StaffRole.Manager]: STATUS_TONE_CLASS.active,
  [StaffRole.BakerStaff]: STATUS_TONE_CLASS.progress,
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

type StatusFilter = AccountStatus | "all"

const PAGE_SIZE = 10
const SEARCH_DEBOUNCE_MS = 300

interface StaffFormState {
  fullName: string
  email: string
  phone: string
  role: StaffRole
  active: boolean
}

/** Errors shown inside the create/edit dialog: per-field for known BE codes, `general` otherwise. */
interface StaffFormErrors {
  email?: string
  role?: string
  general?: string
}

const EMPTY_FORM: StaffFormState = {
  fullName: "",
  email: "",
  phone: "",
  role: StaffRole.Staff,
  active: true,
}

export default function StaffManagementPage() {
  const [staff, setStaff] = useState<StaffAccount[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all")
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingStaff, setEditingStaff] = useState<StaffAccount | null>(null)
  const [form, setForm] = useState<StaffFormState>(EMPTY_FORM)
  const [isSaving, setIsSaving] = useState(false)
  const [formErrors, setFormErrors] = useState<StaffFormErrors>({})

  const [deactivateTarget, setDeactivateTarget] = useState<StaffAccount | null>(null)
  const [detailTarget, setDetailTarget] = useState<StaffAccount | null>(null)

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  async function loadStaff() {
    setIsLoading(true)
    setError(null)
    try {
      const result = await adminAccountService.list({
        status: statusFilter === "all" ? undefined : statusFilter,
        search: search.trim() || undefined,
        page: page - 1,
        size: PAGE_SIZE,
      })
      setStaff(result.content)
      setTotalPages(Math.max(1, result.totalPages))
    } catch {
      setError("Không thể tải danh sách nhân viên. Vui lòng thử lại.")
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(loadStaff, SEARCH_DEBOUNCE_MS)
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, statusFilter, page])

  function openCreateDialog() {
    setEditingStaff(null)
    setForm(EMPTY_FORM)
    setFormErrors({})
    setDialogOpen(true)
  }

  function openEditDialog(member: StaffAccount) {
    setEditingStaff(member)
    setForm({
      fullName: member.fullName,
      email: member.email,
      phone: member.phone ?? "",
      role: member.role,
      active: member.status === "ACTIVE",
    })
    setFormErrors({})
    setDialogOpen(true)
  }

  async function handleSaveStaff() {
    setIsSaving(true)
    setFormErrors({})
    // Optional fields are omitted rather than sent as "" (BE contract).
    const fullName = form.fullName.trim()
    const email = form.email.trim()
    const phone = form.phone.trim() || undefined
    try {
      if (editingStaff) {
        await adminAccountService.update(editingStaff.id, { fullName, role: form.role, phone })
      } else {
        await adminAccountService.create({ fullName, email, role: form.role, phone })
        // BE sends the email async and doesn't report delivery — don't claim it was received.
        toast.success(`Đã tạo tài khoản, email hướng dẫn đã được gửi tới ${email}`)
      }
      setDialogOpen(false)
      await loadStaff()
    } catch (err) {
      switch (getApiErrorCode(err)) {
        case "EMAIL_ALREADY_EXISTS":
          setFormErrors({ email: "Email đã được sử dụng" })
          break
        case "INVALID_STAFF_ROLE":
          setFormErrors({ role: "Vị trí không hợp lệ" })
          break
        default:
          setFormErrors({ general: "Không thể lưu nhân viên. Vui lòng thử lại." })
      }
    } finally {
      setIsSaving(false)
    }
  }

  async function handleConfirmToggleStatus() {
    if (!deactivateTarget) return
    setError(null)
    try {
      await adminAccountService.setStatus(deactivateTarget.id, {
        status: deactivateTarget.status === "ACTIVE" ? AccountStatus.Inactive : AccountStatus.Active,
      })
      setDeactivateTarget(null)
      await loadStaff()
    } catch {
      setError("Không thể cập nhật trạng thái tài khoản. Vui lòng thử lại.")
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {error && <p className="text-sm text-destructive">{error}</p>}
      <PageHeader
        title="Quản lý nhân viên"
        actions={<Button onClick={openCreateDialog}>Thêm nhân viên</Button>}
      />

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="Tìm nhân viên"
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
          {isLoading ? (
            <TableRowsSkeleton
              columns={["text", "text", "text", "text", "badge", "text", "actions"]}
            />
          ) : staff.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-16 text-center">
              <Users className="size-8 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">Chưa có nhân viên nào</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Họ tên</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>SĐT</TableHead>
                  <TableHead>Vị trí</TableHead>
                  <TableHead>Trạng thái</TableHead>
                  <TableHead>Ngày tạo</TableHead>
                  <TableHead className="text-right">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {staff.map((member) => (
                  <TableRow key={member.id}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-1.5">
                        <Avatar size="sm">
                          <AvatarImage src={member.avatarUrl} alt={member.fullName} />
                          <AvatarFallback>{initialsOf(member.fullName)}</AvatarFallback>
                        </Avatar>
                        <span>{member.fullName}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{member.email}</TableCell>
                    <TableCell>{member.phone || "—"}</TableCell>
                    <TableCell className="text-muted-foreground">{ROLE_LABELS[member.role]}</TableCell>
                    <TableCell>
                      <Badge className={STATUS_BADGE_CLASS[member.status]}>
                        {STATUS_LABELS[member.status]}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{formatDateTimeUtc(member.createdAt)}</TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm">
                            Thao tác
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => setDetailTarget(member)}>
                            Xem chi tiết
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => openEditDialog(member)}>Sửa</DropdownMenuItem>
                          <DropdownMenuItem
                            variant={member.status === AccountStatus.Active ? "destructive" : "default"}
                            onClick={() => setDeactivateTarget(member)}
                          >
                            {member.status === AccountStatus.Active ? "Vô hiệu hóa" : "Kích hoạt"}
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

      {!isLoading && staff.length > 0 && (
        <DataPagination page={page} totalPages={totalPages} onPageChange={setPage} />
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingStaff ? "Sửa nhân viên" : "Thêm nhân viên"}</DialogTitle>
            <DialogDescription>
              {editingStaff ? "Cập nhật thông tin nhân viên." : "Nhập thông tin để tạo nhân viên mới."}
            </DialogDescription>
            {!editingStaff && (
              <p className="text-sm text-muted-foreground">
                Nhân viên sẽ nhận email hướng dẫn tự đặt mật khẩu.
              </p>
            )}
          </DialogHeader>
          <div className="flex flex-col gap-4">
            {formErrors.general && <p className="text-sm text-destructive">{formErrors.general}</p>}
            <div className="grid gap-2">
              <Label htmlFor="staff-fullname">Họ tên*</Label>
              <Input
                id="staff-fullname"
                value={form.fullName}
                onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="staff-email">Email*</Label>
              <Input
                id="staff-email"
                type="email"
                value={form.email}
                disabled={!!editingStaff}
                aria-invalid={!!formErrors.email}
                onChange={(e) => {
                  setForm((f) => ({ ...f, email: e.target.value }))
                  setFormErrors((errs) => ({ ...errs, email: undefined }))
                }}
              />
              {formErrors.email && <p className="text-sm text-destructive">{formErrors.email}</p>}
            </div>
            <div className="grid gap-2">
              <Label htmlFor="staff-phone">SĐT</Label>
              <Input
                id="staff-phone"
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="staff-position">Vị trí*</Label>
              <Select
                value={form.role}
                onValueChange={(value) => {
                  setForm((f) => ({ ...f, role: value as StaffRole }))
                  setFormErrors((errs) => ({ ...errs, role: undefined }))
                }}
              >
                <SelectTrigger id="staff-position" className="w-full" aria-invalid={!!formErrors.role}><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.values(StaffRole).map((role) => (
                    <SelectItem key={role} value={role}>{ROLE_LABELS[role]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {formErrors.role && <p className="text-sm text-destructive">{formErrors.role}</p>}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Hủy
            </Button>
            <Button onClick={handleSaveStaff} disabled={isSaving}>{isSaving ? "Đang lưu…" : "Lưu"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmationDialog
        open={!!deactivateTarget}
        onOpenChange={(open) => !open && setDeactivateTarget(null)}
        title={deactivateTarget?.status === "ACTIVE" ? "Vô hiệu hóa nhân viên" : "Kích hoạt nhân viên"}
        description={`Bạn có chắc muốn ${deactivateTarget?.status === "ACTIVE" ? "vô hiệu hóa" : "kích hoạt"} nhân viên ${deactivateTarget?.fullName ?? ""}?`}
        confirmLabel="Xác nhận"
        cancelLabel="Hủy"
        error={error}
        onConfirm={() => void handleConfirmToggleStatus()}
      />

      <Sheet open={!!detailTarget} onOpenChange={(open) => !open && setDetailTarget(null)}>
        <SheetContent className="w-full gap-0 overflow-y-auto sm:max-w-md">
          <SheetHeader>
            <SheetTitle>Chi tiết nhân viên</SheetTitle>
            <SheetDescription>Thông tin đầy đủ của tài khoản nhân viên.</SheetDescription>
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
                  <Badge className={cn("w-fit", ROLE_BADGE_CLASS[detailTarget.role])}>
                    {ROLE_LABELS[detailTarget.role]}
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
                <div className="flex flex-col gap-1">
                  <span className="text-muted-foreground">Cập nhật lúc</span>
                  <span>{formatDateTimeUtc(detailTarget.updatedAt)}</span>
                </div>
                <div className="col-span-2 flex flex-col gap-1">
                  <span className="text-muted-foreground">Địa chỉ</span>
                  <span>{detailTarget.address || "—"}</span>
                </div>
              </div>

              <Separator />

              <CopyableId label="Account ID" value={detailTarget.id} />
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
        aria-label={copied ? `Đã sao chép ${label}` : `Sao chép ${label}`}
        title={`Sao chép ${label}`}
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
